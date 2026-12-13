begin;
create extension if not exists pg_net;
create table if not exists public.push_devices (
 endpoint text primary key check(length(endpoint)<2000 and endpoint like 'https://%'),
 owner_id uuid not null default auth.uid() references auth.users on delete cascade
);
alter table public.push_devices enable row level security;
revoke all on public.push_devices from public,anon,authenticated;
grant select,insert,delete on public.push_devices to authenticated;
grant select,delete on public.push_devices to service_role;
drop policy if exists own_devices on public.push_devices;
create policy own_devices on public.push_devices to authenticated using (owner_id=auth.uid()) with check(owner_id=auth.uid());
create index if not exists push_owner on public.push_devices (owner_id);
create or replace function public.dispatch_donely_push() returns trigger language plpgsql security definer set search_path='' as $$
declare hook text; stamp text:=floor(extract(epoch from now()))::text;
begin
 if exists(select from public.push_devices where owner_id=new.owner_id) then
  select decrypted_secret into strict hook from vault.decrypted_secrets where name='donely_push';
  perform net.http_post(url:='https://fqesuunqpdwhwmiynrim.supabase.co/functions/v1/donely-push',
    headers:=jsonb_build_object('Content-Type','application/json','x-stamp',stamp,'x-donely',encode(extensions.hmac(new.owner_id::text||':'||stamp,hook,'sha256'),'hex')),
    body:=jsonb_build_object('owner',new.owner_id), timeout_milliseconds:=10000);
 end if;
 return new;
exception when others then
 raise warning 'Push dispatch unavailable';
 return new;
end $$;
revoke all on function public.dispatch_donely_push() from public,anon,authenticated;
create or replace trigger dispatch_push after insert on public.notifications for each row execute function public.dispatch_donely_push();
commit;
