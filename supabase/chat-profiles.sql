begin;
-- Only peers who have written to the viewer or own the associated listing.
create or replace function public.chat_peers()
returns table(peer uuid, peer_role text, name text, avatar text, headline text,
              city text, about text, verified boolean, joined date)
language sql stable security definer set search_path = '' as $$
  with peers as (
    select distinct other.id, other.kind
    from public.chats c
    cross join lateral (select
      case when c.owner_id = auth.uid() then c.peer_id else c.owner_id end,
      case when c.owner_id = auth.uid() then 'performer' else 'client' end
    ) other(id,kind)
    where auth.uid() in (c.owner_id,c.peer_id) and other.id <> auth.uid()
      and (exists(select from public.messages m where m.chat_id=c.id and m.sender_id=other.id)
        or exists(select from public.listings l where l.id=c.listing_id and l.owner_id=other.id))
  )
  select u.id, peers.kind, p.name, p.photos[1], p.headline, p.city, p.about, p.verified, u.created_at::date
  from peers join auth.users u on u.id=peers.id
  left join lateral (
    select * from public.profiles f where f.owner_id=u.id
    order by (trim(f.name)<>'') desc, (f.role=peers.kind) desc, f.updated_at desc
    limit 1
  ) p on true;
$$;
revoke all on function public.chat_peers() from public, anon;
grant execute on function public.chat_peers() to authenticated;

alter table public.notifications add column if not exists message_id text;
create or replace function public.notify_new_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  chat_row public.chats;
  recipient uuid;
  sender_name text;
begin
  select * into chat_row from public.chats where id = new.chat_id;
  if chat_row.id is null then
    return new;
  end if;

  recipient := case
    when new.sender_id = chat_row.owner_id then chat_row.peer_id
    else chat_row.owner_id
  end;

  if recipient is null or recipient = new.sender_id then
    return new;
  end if;

  select coalesce(nullif(name, ''), 'Donely') into sender_name
  from public.profiles
  where owner_id = new.sender_id and name <> ''
  order by (role = case when new.sender_id = chat_row.owner_id then 'client' else 'performer' end) desc, updated_at desc
  limit 1;

  insert into public.notifications (owner_id, kind, title, body, from_name, chat_id, listing_id, message_id)
  values (
    recipient,
    'message',
    'Новое сообщение',
    left(new.text, 240),
    coalesce(sender_name, 'Donely'),
    chat_row.id,
    chat_row.listing_id,
    new.id
  );

  update public.chats
  set unread = case when recipient = owner_id then unread + 1 else unread end,
      updated_at = now()
  where id = chat_row.id;

  return new;
end;
$$;

commit;
