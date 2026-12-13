-- Donely · Этап 2: личные данные и правила доступа (RLS)
-- Можно запускать повторно.

-- Владелец записей
alter table public.listings add column if not exists owner_id uuid references auth.users (id) on delete cascade;
alter table public.chats    add column if not exists owner_id uuid references auth.users (id) on delete cascade;
alter table public.profiles add column if not exists owner_id uuid references auth.users (id) on delete cascade;

create index if not exists listings_owner_idx on public.listings (owner_id);
create index if not exists chats_owner_idx on public.chats (owner_id);

-- Чистим старые обезличенные демо-диалоги (каждый пользователь получит свои при входе)
delete from public.messages;
delete from public.chats;

-- ---------------------------------------------------------------- listings
drop policy if exists "demo listings" on public.listings;
drop policy if exists "listings read" on public.listings;
drop policy if exists "listings insert" on public.listings;
drop policy if exists "listings update" on public.listings;
drop policy if exists "listings delete" on public.listings;

create policy "listings read" on public.listings
  for select using (true);

create policy "listings insert" on public.listings
  for insert to authenticated with check (owner_id = auth.uid());

create policy "listings update" on public.listings
  for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "listings delete" on public.listings
  for delete to authenticated using (owner_id = auth.uid());

-- ---------------------------------------------------------------- chats
drop policy if exists "demo chats" on public.chats;
drop policy if exists "chats owner" on public.chats;

create policy "chats owner" on public.chats
  for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- ---------------------------------------------------------------- messages
drop policy if exists "demo messages" on public.messages;
drop policy if exists "messages owner" on public.messages;

create policy "messages owner" on public.messages
  for all to authenticated
  using (
    exists (
      select 1 from public.chats c
      where c.id = messages.chat_id and c.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.chats c
      where c.id = messages.chat_id and c.owner_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------- profiles
drop policy if exists "demo profiles" on public.profiles;
drop policy if exists "profiles owner" on public.profiles;

create policy "profiles owner" on public.profiles
  for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- ---------------------------------------------------------------- listing_events
create or replace function public.set_listing_event_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select l.owner_id into new.owner_id
  from public.listings l
  where l.id = new.listing_id;
  return new;
end;
$$;

drop trigger if exists listing_events_owner on public.listing_events;
create trigger listing_events_owner
  before insert on public.listing_events
  for each row execute function public.set_listing_event_owner();

alter table public.listing_events enable row level security;

drop policy if exists "events insert anyone" on public.listing_events;
drop policy if exists "events read owner" on public.listing_events;

create policy "events read owner" on public.listing_events
  for select to authenticated using (owner_id = auth.uid());

revoke insert on public.listing_events from anon, authenticated;

-- Пишем события только через функцию: она сама подставляет владельца
-- объявления и не даёт накрутить чужую статистику.
create or replace function public.track_listing_event(p_listing_id text, p_kind text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_kind not in ('view', 'contact') then
    return;
  end if;

  insert into public.listing_events (listing_id, kind)
  select l.id, p_kind
  from public.listings l
  where l.id = p_listing_id;
end;
$$;

revoke all on function public.track_listing_event(text, text) from public;
grant execute on function public.track_listing_event(text, text) to anon, authenticated;
grant select on public.listing_events to anon, authenticated;
