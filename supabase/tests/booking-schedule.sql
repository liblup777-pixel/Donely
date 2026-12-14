begin;
reset role;
insert into auth.users(id) select ('b0020000-0000-0000-0000-00000000000'||i)::uuid from generate_series(1,3) i;
insert into public.listings(id,owner_id,kind,deal,title,city,price,details) values
 ('booking-fixture-2','b0020000-0000-0000-0000-000000000002','service','sell','Haircut','Test',35,'{"unit":"за услугу"}');
set local role authenticated;
set local request.jwt.claim.sub='b0020000-0000-0000-0000-000000000001';
do $$
declare
  slot timestamptz:=date_trunc('minute',now()+interval '2 days');
  a uuid; b uuid; c uuid;
  customer uuid:='b0020000-0000-0000-0000-000000000001';
  other uuid:='b0020000-0000-0000-0000-000000000003';
begin
  a:=public.request_service_booking('booking-fixture-2',slot,'Alice');
  if (public.my_service_bookings(false)->'items'->0->>'amount')::numeric is distinct from 35 then raise exception 'rate';end if;
  perform set_config('request.jwt.claim.sub','b0020000-0000-0000-0000-000000000002',true);
  perform public.change_service_booking(a,'confirmed');
  begin
    perform public.save_performer_booking(null,other,'Stranger',null,'Test',slot+interval '2 hours',60,10,'EUR',10);
    raise exception 'unauthorized link';
  exception when insufficient_privilege then null;end;
  begin
    perform public.save_performer_booking(null,null,'Visitor',null,'Test',slot+interval '30 minutes',60,10,'EUR',10);
    raise exception 'overlap';
  exception when unique_violation then null;end;
  b:=public.save_performer_booking(null,null,'Visitor',null,'Private',slot+interval '1 hour',90,250,'TRY',5);
  c:=public.save_performer_booking(null,customer,'Alice','booking-fixture-2','Haircut',slot+interval '150 minutes',30,20,'GBP',25);
  begin
    perform public.save_performer_booking(c,null,'Alice',null,'Haircut',slot+interval '140 minutes',30,20,'GBP',25);
    raise exception 'edit overlap';
  exception when unique_violation then null;end;
  perform public.save_performer_booking(c,null,'Alice',null,'Haircut',slot+interval '3 hours',45,30,'USD',28);
  if public.my_service_bookings(true)->>'confirmed'<>'3' then raise exception 'manual count';end if;
  perform set_config('request.jwt.claim.sub',customer::text,true);
  if exists(select from public.service_bookings where id=b) or public.my_service_bookings(false)->>'confirmed'<>'2'
    or not exists(select from public.service_bookings where id=c and currency='USD' and amount=30 and duration_minutes=45 and starts_at=slot+interval '3 hours')
    then raise exception 'client view';end if;
  begin
    perform public.save_performer_booking(c,null,'Alice',null,'Haircut',slot+interval '3 hours',30,1,'EUR',1);
    raise exception 'client modified fee';
  exception when insufficient_privilege then null;end;
  perform public.change_service_booking(c,'cancelled');
end $$;
rollback;
