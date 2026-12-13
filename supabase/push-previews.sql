begin;
alter table public.push_devices add column if not exists p256dh text;
alter table public.push_devices add column if not exists auth_secret text;
alter table public.push_devices add column if not exists previews boolean not null default false;
-- Existing subscriptions are upgraded in place when their own browser reopens.
-- Only the developer requested previews for an already enrolled device.
update public.push_devices set previews=true where p256dh is null and owner_id in (select user_id from public.developer_access);
revoke select on public.push_devices from authenticated;
grant select(endpoint,previews,owner_id) on public.push_devices to authenticated;
create or replace function public.sync_push_device(device text,dh text,secret text,show_preview boolean default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare enabled boolean;
begin
  if auth.uid() is null or dh is null or secret is null or dh !~ '^[A-Za-z0-9_-]{87}$' or secret !~ '^[A-Za-z0-9_-]{22}$'
    then raise exception 'invalid_subscription'; end if;
  update public.push_devices set p256dh=dh,auth_secret=secret,previews=coalesce(show_preview,previews)
  where endpoint=device and owner_id=auth.uid() returning previews into enabled;
  return enabled;
end $$;
revoke all on function public.sync_push_device(text,text,text,boolean) from public,anon;
grant execute on function public.sync_push_device(text,text,text,boolean) to authenticated;

-- Only the signed push worker can read this limited projection for a matching recipient.
create or replace function public.push_delivery(recipient uuid,notice text)
returns table(endpoint text,dh text,secret text,kind text,title text,sender text,body text)
language sql stable security definer set search_path='' as $$
 select d.endpoint,d.p256dh,d.auth_secret,n.kind,n.title,
   case when n.kind='message' and coalesce(trim(n.from_name),'') in ('','Donely') and m.sender_id is not null
     then 'Пользователь '||upper(left(m.sender_id::text,5)) else n.from_name end,
   left(n.body,160)
 from public.push_devices d left join public.notifications n
   on d.previews and n.id=notice and n.owner_id=d.owner_id and not n.read
 left join public.messages m on m.id=n.message_id and m.chat_id=n.chat_id and n.kind='message'
 where d.owner_id=recipient;
$$;
revoke all on function public.push_delivery(uuid,text) from public,anon,authenticated;
grant execute on function public.push_delivery(uuid,text) to service_role;
commit;
