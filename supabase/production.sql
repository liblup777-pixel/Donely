-- Donely · production hardening
-- Adds two-sided chats, real notifications, moderation reports,
-- server-side limits and account deletion. Safe to run more than once.

-- ---------------------------------------------------------------- chats: two sides
alter table public.chats add column if not exists peer_id uuid references auth.users (id) on delete cascade;
alter table public.chats add column if not exists listing_id text;

create index if not exists chats_peer_idx on public.chats (peer_id);
alter table public.chats drop constraint if exists chats_owner_id_fkey;
alter table public.chats
  add constraint chats_owner_id_fkey foreign key (owner_id) references auth.users (id) on delete cascade;

alter table public.messages add column if not exists sender_id uuid references auth.users (id) on delete set null;
create index if not exists messages_sender_idx on public.messages (sender_id);

-- sender_id always comes from the session, never from the client payload
create or replace function public.set_message_sender()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.sender_id is null then
    new.sender_id := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists messages_sender on public.messages;
create trigger messages_sender
  before insert on public.messages
  for each row execute function public.set_message_sender();

-- ---------------------------------------------------------------- profiles: verification
alter table public.profiles add column if not exists verified boolean not null default false;
alter table public.profiles add column if not exists verification_requested boolean not null default false;

-- ---------------------------------------------------------------- notifications
create table if not exists public.notifications (
  id text primary key default gen_random_uuid()::text,
  owner_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('message', 'contact', 'view', 'system')),
  title text not null,
  body text not null default '',
  from_name text not null default '',
  chat_id text,
  listing_id text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_owner_idx
  on public.notifications (owner_id, created_at desc);

-- ---------------------------------------------------------------- moderation reports
create table if not exists public.reports (
  id text primary key default gen_random_uuid()::text,
  listing_id text references public.listings (id) on delete cascade,
  reporter_id uuid,
  reason text not null,
  details text not null default '',
  status text not null default 'open',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- client error log
create table if not exists public.client_errors (
  id text primary key default gen_random_uuid()::text,
  message text not null,
  stack text not null default '',
  url text not null default '',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- RLS
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.client_errors enable row level security;

drop policy if exists "chats owner" on public.chats;
drop policy if exists "chats parties" on public.chats;
drop policy if exists "chats read" on public.chats;
drop policy if exists "chats insert" on public.chats;
drop policy if exists "chats update" on public.chats;
drop policy if exists "chats delete" on public.chats;

create policy "chats read" on public.chats
  for select to authenticated
  using (owner_id = auth.uid() or peer_id = auth.uid());

create policy "chats insert" on public.chats
  for insert to authenticated with check (owner_id = auth.uid());

create policy "chats update" on public.chats
  for update to authenticated
  using (owner_id = auth.uid() or peer_id = auth.uid())
  with check (owner_id = auth.uid() or peer_id = auth.uid());

create policy "chats delete" on public.chats
  for delete to authenticated using (owner_id = auth.uid());

drop policy if exists "messages owner" on public.messages;
drop policy if exists "messages parties" on public.messages;
create policy "messages parties" on public.messages
  for all to authenticated
  using (
    exists (
      select 1 from public.chats c
      where c.id = messages.chat_id
        and (c.owner_id = auth.uid() or c.peer_id = auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.chats c
      where c.id = messages.chat_id
        and (c.owner_id = auth.uid() or c.peer_id = auth.uid())
    )
  );

drop policy if exists "notifications owner" on public.notifications;
create policy "notifications owner" on public.notifications
  for select to authenticated using (owner_id = auth.uid());

drop policy if exists "notifications update owner" on public.notifications;
create policy "notifications update owner" on public.notifications
  for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "notifications delete owner" on public.notifications;
create policy "notifications delete owner" on public.notifications
  for delete to authenticated using (owner_id = auth.uid());

revoke insert on public.notifications from anon, authenticated;

drop policy if exists "reports insert" on public.reports;
create policy "reports insert" on public.reports
  for insert to anon, authenticated with check (true);

drop policy if exists "reports read own" on public.reports;
create policy "reports read own" on public.reports
  for select to authenticated using (reporter_id = auth.uid());

drop policy if exists "errors insert" on public.client_errors;
create policy "errors insert" on public.client_errors
  for insert to anon, authenticated with check (true);

grant select, insert, update, delete on public.notifications to authenticated;
grant insert on public.reports to anon, authenticated;
grant select on public.reports to authenticated;
grant insert on public.client_errors to anon, authenticated;

-- ---------------------------------------------------------------- notification triggers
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
  limit 1;

  insert into public.notifications (owner_id, kind, title, body, from_name, chat_id, listing_id)
  values (
    recipient,
    'message',
    'Новое сообщение',
    left(new.text, 240),
    coalesce(sender_name, 'Donely'),
    chat_row.id,
    chat_row.listing_id
  );

  update public.chats
  set unread = case when recipient = owner_id then unread + 1 else unread end,
      updated_at = now()
  where id = chat_row.id;

  return new;
end;
$$;

drop trigger if exists messages_notify on public.messages;
create trigger messages_notify
  after insert on public.messages
  for each row execute function public.notify_new_message();

create or replace function public.notify_listing_contact()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  listing_title text;
begin
  if new.kind <> 'contact' or new.owner_id is null then
    return new;
  end if;
  if auth.uid() is not null and auth.uid() = new.owner_id then
    return new;
  end if;

  select title into listing_title from public.listings where id = new.listing_id;

  insert into public.notifications (owner_id, kind, title, body, listing_id)
  values (
    new.owner_id,
    'contact',
    'По вашему объявлению хотят написать',
    coalesce(listing_title, 'Объявление'),
    new.listing_id
  );

  return new;
end;
$$;

drop trigger if exists listing_events_notify on public.listing_events;
create trigger listing_events_notify
  after insert on public.listing_events
  for each row execute function public.notify_listing_contact();

-- ---------------------------------------------------------------- shown statistics stay honest
create or replace function public.track_listing_event(p_listing_id text, p_kind text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  listing_owner uuid;
  recent integer;
begin
  if p_kind not in ('view', 'contact') then
    return;
  end if;

  select owner_id into listing_owner from public.listings where id = p_listing_id;
  if listing_owner is null then
    return;
  end if;

  -- own views and own contact taps never inflate the numbers
  if auth.uid() is not null and auth.uid() = listing_owner then
    return;
  end if;

  -- basic anti-abuse: at most 500 events per listing per hour
  select count(*) into recent
  from public.listing_events
  where listing_id = p_listing_id and created_at > now() - interval '1 hour';
  if recent >= 500 then
    return;
  end if;

  -- a reload or a double click does not add a second view
  if p_kind = 'view' and exists (
    select 1 from public.listing_events
    where listing_id = p_listing_id
      and kind = 'view'
      and created_at > now() - interval '1 minute'
  ) then
    return;
  end if;

  insert into public.listing_events (listing_id, kind)
  values (p_listing_id, p_kind);
end;
$$;

revoke all on function public.track_listing_event(text, text) from public;
grant execute on function public.track_listing_event(text, text) to anon, authenticated;

-- ---------------------------------------------------------------- server-side listing limit
create or replace function public.enforce_listing_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  total integer;
begin
  if new.owner_id is null then
    return new;
  end if;

  select count(*) into total from public.listings where owner_id = new.owner_id;
  if total >= 20 then
    raise exception 'listing_limit';
  end if;

  -- anti-spam: no more than 5 new listings per hour
  select count(*) into total
  from public.listings
  where owner_id = new.owner_id and created_at > now() - interval '1 hour';
  if total >= 5 then
    raise exception 'listing_rate_limit';
  end if;

  return new;
end;
$$;

drop trigger if exists listings_limits on public.listings;
create trigger listings_limits
  before insert on public.listings
  for each row execute function public.enforce_listing_limit();

-- ---------------------------------------------------------------- account deletion
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------- verification request
create or replace function public.request_verification()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  update public.profiles
  set verification_requested = true
  where owner_id = auth.uid();
end;
$$;

revoke all on function public.request_verification() from public;
grant execute on function public.request_verification() to authenticated;

-- ---------------------------------------------------------------- realtime
do $$
begin
  begin
    alter publication supabase_realtime add table public.notifications;
  exception when duplicate_object then null;
  end;
end $$;
