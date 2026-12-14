-- Apply after booking-schedule.sql. Reuse the standard notification push trigger.
begin;
create schema if not exists donely_private;
create table donely_private.booking_zones (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  zone text not null
);
create table donely_private.booking_reminders (
  booking_id uuid references public.service_bookings(id) on delete cascade,
  local_day date not null,
  primary key (booking_id,local_day)
);
revoke all on donely_private.booking_zones,donely_private.booking_reminders from public,anon,authenticated;
create function public.remember_booking_zone(zone_name text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not exists(select from pg_timezone_names where name=zone_name)
    then raise invalid_parameter_value; end if;
  insert into donely_private.booking_zones as z(owner_id,zone) values(auth.uid(),zone_name)
    on conflict(owner_id) do update set zone=excluded.zone where z.zone<>excluded.zone;
end $$;
revoke all on function public.remember_booking_zone(text) from public,anon;
grant execute on function public.remember_booking_zone(text) to authenticated;

alter table public.notifications drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in ('message','contact','view','system','booking'));
create index service_reminder_due on public.service_bookings(starts_at)
  where status='confirmed' and client_id is not null;

create function donely_private.send_booking_reminders(at_time timestamptz default now(), only_booking uuid default null)
returns integer language plpgsql security definer set search_path='' as $$
declare sent integer;
begin
  with upcoming as (
    select b.id,b.client_id,b.starts_at,b.performer_name,b.service_title,b.listing_id,
      coalesce(c.zone,p.zone,'Asia/Nicosia') as tz
    from public.service_bookings b
    left join donely_private.booking_zones c on c.owner_id=b.client_id
    left join donely_private.booking_zones p on p.owner_id=b.performer_id
    where b.client_id is not null and b.status='confirmed'
      and b.starts_at>at_time and b.starts_at<at_time+interval '26 hours'
      and (only_booking is null or b.id=only_booking)
    for update of b skip locked
  ), due as (
    select u.*, (starts_at at time zone tz)::date as local_day from upcoming u
    where (starts_at at time zone tz)::date=(at_time at time zone tz)::date
      and ((at_time at time zone tz)::time>=time '09:00' or starts_at<=at_time+interval '1 hour')
  ), claimed as (
    insert into donely_private.booking_reminders(booking_id,local_day)
      select id,local_day from due on conflict do nothing returning booking_id
  )
  insert into public.notifications(owner_id,kind,title,body,from_name,listing_id)
    select d.client_id,'booking','Сегодня у вас запись',
      'В '||to_char(d.starts_at at time zone d.tz,'HH24:MI')||' · '||
      left(coalesce(nullif(trim(d.performer_name),''),'Исполнитель'),42)||' · '||
      left(d.service_title,80)||' ('||d.tz||')',
      coalesce(nullif(trim(d.performer_name),''),'Donely'),d.listing_id
    from due d join claimed k on k.booking_id=d.id;
  get diagnostics sent=row_count;
  return sent;
end $$;
revoke all on function donely_private.send_booking_reminders(timestamptz,uuid) from public,anon,authenticated;

create function donely_private.check_late_booking() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform donely_private.send_booking_reminders(now(),new.id);
  return new;
end $$;
revoke all on function donely_private.check_late_booking() from public,anon,authenticated;
create trigger late_booking_reminder after insert or update of starts_at,status on public.service_bookings
  for each row when (new.status='confirmed' and new.client_id is not null)
  execute function donely_private.check_late_booking();
select cron.schedule('donely-booking-reminders','* * * * *','select donely_private.send_booking_reminders()');
commit;
