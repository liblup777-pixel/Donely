begin;
create table if not exists public.performer_income (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null,
  cents bigint not null check (cents between 1 and 99999999999),
  primary key (owner_id, day)
);
alter table public.performer_income enable row level security;
revoke all on public.performer_income from public,anon,authenticated;
grant select,insert,update,delete on public.performer_income to authenticated;
drop policy if exists private_income on public.performer_income;
create policy private_income on public.performer_income to authenticated
 using (owner_id=auth.uid()) with check (owner_id=auth.uid());
commit;
