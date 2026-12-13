begin;
create index if not exists listing_feed_order on public.listings(created_at desc,id desc);
create index if not exists listing_feed_kind on public.listings(kind,created_at desc,id desc);
create index if not exists message_thread_order on public.messages(chat_id,created_at desc,id desc);
create index if not exists message_unread on public.messages(chat_id,sender_id) where not read;

-- The cursor is the final visible (timestamp,id), never an offset.
create or replace function public.feed_page(filters jsonb, cursor_at timestamptz default null, cursor_id text default null)
returns jsonb language sql stable security invoker set search_path='' as $$
  with page as (
    select l.id,l.created_at,l.owner_id,l.kind,l.deal,l.title,l.city,l.address,l.price,l.description,l.details,l.photos
    from public.listings l
    where (filters->'kinds') ? l.kind
      and (not filters ? 'deals' or (filters->'deals') ? l.deal)
      and (not filters ? 'owner' or l.owner_id=auth.uid())
      and (not filters ? 'locations' or (filters->'locations') ? l.city)
      and (not filters ? 'minimum' or coalesce(l.price,0)>=(filters->>'minimum')::numeric)
      and (not filters ? 'maximum' or coalesce(l.price,0)<=(filters->>'maximum')::numeric)
      and (not filters ? 'feature' or (l.details->'features') ? (filters->>'feature'))
      and (not filters ? 'search' or (filters->'cities') ? l.city
        or strpos(lower(concat_ws(' ',l.title,l.city,l.details->>'category',l.description)),lower(filters->>'search'))>0)
      and (cursor_at is null or (l.created_at,l.id)<(cursor_at,cursor_id))
    order by l.created_at desc,l.id desc limit 21
  )
  select jsonb_build_object('more',(select count(*)>20 from page),
    'rows',coalesce((select jsonb_agg(r order by created_at desc,id desc) from
      (select * from page order by created_at desc,id desc limit 20) r),'[]'));
$$;
grant execute on function public.feed_page(jsonb,timestamptz,text) to anon,authenticated;

create or replace function public.chat_overview()
returns jsonb language sql stable security invoker set search_path='' as $$
  select coalesce(jsonb_agg(row_data order by updated_at desc),'[]') from (
    select c.*,left(last_msg.text,160) as preview,last_msg.created_at as sent_at,
      (select count(*) from public.messages m where m.chat_id=c.id and not m.read
        and m.sender_id<>auth.uid()) as pending_count
    from public.chats c left join lateral (
      select m.text,m.created_at from public.messages m where m.chat_id=c.id
      order by m.created_at desc,m.id desc limit 1
    ) last_msg on true where auth.uid() in(c.owner_id,c.peer_id)
  ) row_data;
$$;
create or replace function public.chat_page(room text,anchor text default null,direction text default 'latest')
returns jsonb language sql stable security invoker set search_path='' as $$
  with pivot as (select created_at,id from public.messages where chat_id=room and id=anchor),
  batch as (
    (select m.* from public.messages m where m.chat_id=room and
      (direction='latest' or not exists(select from pivot)
       or (direction='older' and (m.created_at,m.id)<(select * from pivot))
       or (direction='around' and (m.created_at,m.id)<=(select * from pivot)))
      order by m.created_at desc,m.id desc
      limit case when direction='around' and exists(select from pivot) then 25 else 50 end)
    union all
    (select m.* from public.messages m where m.chat_id=room and direction in ('newer','around')
       and (m.created_at,m.id)>(select * from pivot)
      order by m.created_at,m.id limit case when direction='around' then 25 else 50 end)
  )
  select jsonb_build_object(
    'rows',coalesce((select jsonb_agg(b order by created_at,id) from batch b),'[]'),
    'older',exists(select from public.messages where chat_id=room and (created_at,id)<
      (select created_at,id from batch order by created_at,id limit 1)),
    'newer',exists(select from public.messages where chat_id=room and (created_at,id)>
      (select created_at,id from batch order by created_at desc,id desc limit 1)));
$$;
revoke all on function public.chat_page(text,text,text),public.chat_overview() from public,anon;
grant execute on function public.chat_page(text,text,text),public.chat_overview() to authenticated;

-- One timestamp per account, no IP, device identifier, or browsing history.
create table if not exists public.account_presence (
  account uuid primary key references auth.users(id) on delete cascade,
  seen_at timestamptz not null
);
alter table public.account_presence enable row level security;
revoke all on public.account_presence from public,anon,authenticated;
create index if not exists recent_presence on public.account_presence(seen_at);
create or replace function public.account_pulse()
returns void language sql security definer set search_path='' as $$
  insert into public.account_presence as p values(auth.uid(),now())
  on conflict(account) do update set seen_at=now() where p.seen_at<now()-interval '40 seconds';
$$;
create or replace function public.developer_health()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not public.is_developer() then raise insufficient_privilege; end if;
  return jsonb_build_object(
    'online',(select count(*) from public.account_presence where seen_at>now()-interval '2 minutes'),
    'connections',(select count(*) from pg_catalog.pg_stat_activity where backend_type='client backend'),
    'capacity',current_setting('max_connections')::integer,
    'active',(select count(*) from pg_catalog.pg_stat_activity where backend_type='client backend' and state='active' and pid<>pg_backend_pid()),
    'errors',(select count(*) from public.client_errors where created_at>now()-interval '1 hour'));
end $$;
revoke all on function public.account_pulse(),public.developer_health() from public,anon;
grant execute on function public.account_pulse(),public.developer_health() to authenticated;
commit;
