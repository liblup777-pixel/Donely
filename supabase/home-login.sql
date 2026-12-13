begin;
create schema if not exists donely_private;
create table if not exists donely_private.install_tickets (
  digest text primary key,
  session_id uuid not null unique references auth.sessions(id) on delete cascade,
  expires_at timestamptz not null
);
revoke all on donely_private.install_tickets from public,anon,authenticated;

create or replace function public.prepare_install(ticket_hash text)
returns boolean language plpgsql security definer set search_path='' as $$
declare sid uuid := (auth.jwt()->>'session_id')::uuid;
begin
  if ticket_hash !~ '^[0-9a-f]{64}$' or not exists(
    select from auth.sessions s where s.id=sid and s.user_id=auth.uid()
    and s.oauth_client_id is null and (s.not_after is null or s.not_after>now())
  ) then return false; end if;
  delete from donely_private.install_tickets where expires_at<=now();
  insert into donely_private.install_tickets values(ticket_hash,sid,now()+interval '15 minutes')
    on conflict(session_id) do update set digest=excluded.digest,expires_at=excluded.expires_at;
  return true;
end $$;
revoke all on function public.prepare_install(text) from public,anon;
grant execute on function public.prepare_install(text) to authenticated;

create or replace function public.redeem_install(ticket_hash text)
returns table(owner uuid, address text) language sql security definer set search_path='' as $$
  with used as (
    delete from donely_private.install_tickets where digest=ticket_hash and expires_at>now() returning session_id
  )
  select u.id,u.email::text from used
    join auth.sessions s on s.id=used.session_id join auth.users u on u.id=s.user_id
    where u.email_confirmed_at is not null and u.deleted_at is null
      and (u.banned_until is null or u.banned_until<=now())
      and (s.not_after is null or s.not_after>now()) and s.oauth_client_id is null
      and not exists(select from auth.mfa_factors f where f.user_id=u.id and f.status='verified');
$$;
revoke all on function public.redeem_install(text) from public,anon,authenticated;
grant execute on function public.redeem_install(text) to service_role;
commit;
