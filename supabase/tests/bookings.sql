begin;
insert into auth.users(id) select ('b0010000-0000-0000-0000-00000000000'||i)::uuid from generate_series(1,3) i;
insert into public.listings(id,owner_id,kind,deal,title,city) values
 ('booking-fixture','b0010000-0000-0000-0000-000000000002','service','sell','Fixture','Test');
set local role authenticated;
set local request.jwt.claim.sub='b0010000-0000-0000-0000-000000000001';
do $$
declare
  slot timestamptz:=date_trunc('minute',now()+interval '1 day');
  a uuid; b uuid; report jsonb;
begin
  if has_table_privilege('authenticated','public.service_bookings','UPDATE') or
    has_function_privilege('anon','public.request_service_booking(text,timestamptz,text)','EXECUTE') then raise exception 'grant'; end if;
  begin perform public.request_service_booking('booking-fixture',slot-interval '2 days','Client'); raise exception 'past'; exception when invalid_parameter_value then null;end;
  a:=public.request_service_booking('booking-fixture',slot,'Client');
  begin perform public.request_service_booking('booking-fixture',slot,'Client');raise exception 'duplicate';exception when unique_violation then null;end;
  begin perform public.change_service_booking(a,'confirmed');raise exception 'self confirmation';exception when insufficient_privilege then null;end;
  if public.my_service_bookings(false)->>'pending'<>'1' or public.my_service_bookings(true)->>'pending'<>'0' then raise exception 'roles';end if;
  perform set_config('request.jwt.claim.sub','b0010000-0000-0000-0000-000000000003',true);
  if exists(select from public.service_bookings where id=a) then raise exception 'leak';end if;
  begin perform public.change_service_booking(a,'cancelled');raise exception 'outsider';exception when insufficient_privilege then null;end;
  b:=public.request_service_booking('booking-fixture',slot,'Other');
  perform set_config('request.jwt.claim.sub','b0010000-0000-0000-0000-000000000002',true);
  begin perform public.request_service_booking('booking-fixture',slot,'Self');raise exception 'self';exception when insufficient_privilege then null;end;
  perform public.change_service_booking(a,'confirmed');
  begin perform public.change_service_booking(b,'confirmed');raise exception 'conflict';exception when unique_violation then null;end;
  report:=public.my_service_bookings(true);
  if report->>'pending'<>'1' or report->>'confirmed'<>'1' or jsonb_array_length(report->'items')<>2 then raise exception 'counts';end if;
  perform public.change_service_booking(b,'declined');
  perform set_config('request.jwt.claim.sub','b0010000-0000-0000-0000-000000000001',true);
  if public.my_service_bookings(false)->'items'->0->>'status'<>'confirmed' then raise exception 'client status';end if;
  perform public.change_service_booking(a,'cancelled');
  if public.my_service_bookings(false)->>'confirmed'<>'0' or public.my_service_bookings(false,true)->>'archived'<>'1' then raise exception 'history';end if;
end $$;
rollback;
