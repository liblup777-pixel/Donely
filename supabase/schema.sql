-- Donely · Supabase schema
-- Paste this whole file into: SQL Editor → New query → Run.
-- Safe to run more than once.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- listings
create table if not exists public.listings (
  id text primary key default gen_random_uuid()::text,
  kind text not null check (kind in ('estate', 'auto')),
  deal text not null,
  title text not null,
  city text not null,
  address text,
  price numeric,
  description text,
  photos text[] default '{}',
  details jsonb default '{}'::jsonb,
  contacts jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- chats
create table if not exists public.chats (
  id text primary key,
  initials text not null default '',
  name text not null,
  service text not null default '',
  city text not null default 'Лимассол',
  status text not null default 'open',
  subject text not null default '',
  tags text[] default '{}',
  unread integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id text primary key default gen_random_uuid()::text,
  chat_id text not null references public.chats(id) on delete cascade,
  "out" boolean not null default true,
  text text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists messages_chat_idx on public.messages (chat_id, created_at);
create index if not exists listings_kind_deal_idx on public.listings (kind, deal, created_at desc);

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  slug text primary key,
  role text not null check (role in ('performer', 'client')),
  name text not null,
  headline text not null default '',
  city text not null default 'limassol',
  about text not null default '',
  phone text not null default '',
  photos text[] default '{}',
  registered_at date not null default current_date,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- RLS (demo)
-- Open access with the public (publishable) key.
-- Swap for auth.uid()-based policies before real launch.
alter table public.listings enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
alter table public.profiles enable row level security;

drop policy if exists "demo listings" on public.listings;
create policy "demo listings" on public.listings for all using (true) with check (true);

drop policy if exists "demo chats" on public.chats;
create policy "demo chats" on public.chats for all using (true) with check (true);

drop policy if exists "demo messages" on public.messages;
create policy "demo messages" on public.messages for all using (true) with check (true);

drop policy if exists "demo profiles" on public.profiles;
create policy "demo profiles" on public.profiles for all using (true) with check (true);


-- ---------------------------------------------------------------- grants
-- Tables created from SQL don't get API roles automatically.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated;

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

drop policy if exists "photos read" on storage.objects;
create policy "photos read" on storage.objects
  for select using (bucket_id = 'photos');

drop policy if exists "photos upload" on storage.objects;
create policy "photos upload" on storage.objects
  for insert with check (bucket_id = 'photos');

-- ---------------------------------------------------------------- realtime
do $$
begin
  begin
    alter publication supabase_realtime add table public.messages;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.chats;
  exception when duplicate_object then null;
  end;
end $$;

-- ---------------------------------------------------------------- listing_events
create table if not exists public.listing_events (
  id text primary key default gen_random_uuid()::text,
  listing_id text not null references public.listings(id) on delete cascade,
  owner_id uuid,
  kind text not null check (kind in ('view', 'contact')),
  created_at timestamptz not null default now()
);
