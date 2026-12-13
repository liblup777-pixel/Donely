begin;
create table if not exists public.chat_deals (
  chat_id text primary key references public.chats(id) on delete cascade,
  requested_by uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  completed_at timestamptz
);
alter table public.chat_deals enable row level security;
revoke all on public.chat_deals from public, anon, authenticated;
grant select on public.chat_deals to authenticated;
drop policy if exists participant_read on public.chat_deals;
create policy participant_read on public.chat_deals for select to authenticated
  using(exists(select from public.chats c where c.id=chat_id and auth.uid() in(c.owner_id,c.peer_id)));

-- Serialize simultaneous confirmations. Only the other participant can complete the deal.
create or replace function public.confirm_chat_deal(room text, withdraw boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare
  actor uuid := auth.uid();
  category text;
begin
  select l.kind into category from public.chats c
    join public.listings l on l.id=c.listing_id and l.owner_id=c.peer_id
    where c.id=room and actor in (c.owner_id,c.peer_id) and c.owner_id<>c.peer_id
      and c.id='chat_'||least(c.owner_id,c.peer_id)::text||'_'||greatest(c.owner_id,c.peer_id)::text||'_'||l.id
      and exists(select from public.messages m where m.chat_id=c.id)
    for update of c;
  if not found then raise insufficient_privilege; end if;
  if withdraw then
    delete from public.chat_deals where chat_id=room and requested_by=actor and completed_at is null;
  else
    insert into public.chat_deals as d(chat_id,requested_by,kind) values(room,actor,category)
      on conflict(chat_id) do update set completed_at=now()
      where d.requested_by<>actor and d.completed_at is null;
  end if;
  update public.chats set updated_at=now() where id=room;
end $$;

create or replace function public.peer_portfolio(person uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if not exists(select from public.chats c where
    (c.owner_id=auth.uid() and c.peer_id=person) or (c.peer_id=auth.uid() and c.owner_id=person))
    then raise insufficient_privilege; end if;
  return jsonb_build_object(
    'listings',coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',title,
      'photo',photos[1],'kind',kind,'city',city,'price',price) order by created_at desc)
      from public.listings where owner_id=person),'[]'),
    'reviews',coalesce((select jsonb_agg(jsonb_build_object('title',l.title,'body',r.body,
      'rating',r.rating,'date',r.created_at::date) order by r.created_at desc)
      from public.reviews r join public.listings l on l.id=r.listing_id where l.owner_id=person),'[]'),
    'deals',coalesce((select jsonb_agg(jsonb_build_object('kind',d.kind,
      'month',to_char(d.completed_at,'YYYY-MM')) order by d.completed_at desc)
      from public.chat_deals d join public.chats c on c.id=d.chat_id
      where person in(c.owner_id,c.peer_id) and d.completed_at is not null),'[]')
  );
end $$;
revoke all on function public.confirm_chat_deal(text,boolean),public.peer_portfolio(uuid) from public,anon;
grant execute on function public.confirm_chat_deal(text,boolean),public.peer_portfolio(uuid) to authenticated;
commit;
