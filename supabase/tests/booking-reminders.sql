begin;
insert into auth.users(id) values ('b0030000-0000-0000-0000-000000000001'),('b0030000-0000-0000-0000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub='b0030000-0000-0000-0000-000000000001';
select public.remember_booking_zone('Europe/Istanbul');
reset role;
do $$
declare
  customer uuid:='b0030000-0000-0000-0000-000000000001';
  provider uuid:='b0030000-0000-0000-0000-000000000002';
  morning timestamptz:=((now() at time zone 'Europe/Istanbul')::date+5+time '09:00') at time zone 'Europe/Istanbul';
  a uuid; b uuid; c uuid; d uuid; e uuid;
begin
  if has_function_privilege('authenticated','donely_private.send_booking_reminders(timestamptz,uuid)','execute')
    then raise exception 'permission';end if;
  insert into public.service_bookings(client_id,performer_id,client_name,performer_name,service_title,manual,starts_at,status)
    values(customer,provider,'Тест','Алина','Стрижка',true,morning+interval '5 hours','confirmed') returning id into a;
  if donely_private.send_booking_reminders(morning-interval '1 minute',a)<>0 then raise exception 'too early';end if;
  if donely_private.send_booking_reminders(morning,a)<>1 then raise exception 'missing';end if;
  if donely_private.send_booking_reminders(morning,a)<>0 then raise exception 'duplicate';end if;
  if not exists(select from public.notifications where owner_id=customer and kind='booking' and body like '%14:00%Алина%Стрижка%') then raise exception 'content';end if;
  insert into public.service_bookings(client_id,performer_id,client_name,performer_name,service_title,manual,starts_at,status)
    values(customer,provider,'Тест','Алина','Урок',true,morning-interval '1 hour','confirmed') returning id into b;
  if donely_private.send_booking_reminders(morning-interval '2 hours',b)<>1 then raise exception 'early';end if;
  insert into public.service_bookings(client_id,performer_id,client_name,performer_name,service_title,manual,starts_at,status)
    values(customer,provider,'Тест','Алина','Урок',true,morning+interval '2 hours','cancelled') returning id into c;
  if donely_private.send_booking_reminders(morning,c)<>0 then raise exception 'cancelled';end if;
  insert into public.service_bookings(client_id,performer_id,client_name,performer_name,service_title,manual,starts_at,status)
    values(customer,provider,'Тест','Алина','Урок',true,morning+interval '1 hour','pending') returning id into d;
  if donely_private.send_booking_reminders(morning,d)<>0 then raise exception 'pending';end if;
  insert into public.service_bookings(client_id,performer_id,client_name,performer_name,service_title,manual,starts_at,status)
    values(customer,provider,'Тест','Алина','Урок',true,morning-interval '8 hours 45 minutes','confirmed') returning id into e;
  if donely_private.send_booking_reminders(morning-interval '9 hours 10 minutes',e)<>0 then raise exception 'previous day';end if;
  if donely_private.send_booking_reminders(morning-interval '9 hours',e)<>1 then raise exception 'midnight';end if;
  update public.service_bookings set starts_at=morning+interval '1 day 4 hours' where id=a;
  if donely_private.send_booking_reminders(morning+interval '1 day',a)<>1 then raise exception 'moved';end if;
  if (select count(*) from public.notifications where owner_id=customer and kind='booking')<>4 then raise exception 'count';end if;
end $$;
rollback;
