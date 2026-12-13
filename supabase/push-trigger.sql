begin;
create or replace function public.dispatch_donely_push() returns trigger language plpgsql security definer set search_path='' as $$
declare hook text; stamp text:=floor(extract(epoch from now()))::text;
begin
 if exists(select from public.push_devices where owner_id=new.owner_id) then
  select decrypted_secret into strict hook from vault.decrypted_secrets where name='donely_push';
  perform net.http_post(url:='https://fqesuunqpdwhwmiynrim.supabase.co/functions/v1/donely-push',
    headers:=jsonb_build_object('Content-Type','application/json','x-stamp',stamp,'x-donely',encode(extensions.hmac(new.owner_id::text||':'||new.id||':'||stamp,hook,'sha256'),'hex')),
    body:=jsonb_build_object('owner',new.owner_id,'notice',new.id), timeout_milliseconds:=10000);
 end if;
 return new;
exception when others then
 raise warning 'Push dispatch unavailable';
 return new;
end $$;
revoke all on function public.dispatch_donely_push() from public,anon,authenticated;
create or replace trigger dispatch_push after insert on public.notifications for each row execute function public.dispatch_donely_push();
commit;
