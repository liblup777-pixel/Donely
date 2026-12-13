begin;
insert into auth.users(id) values ('10101010-0000-0000-0000-000000000001'),('10101010-0000-0000-0000-000000000002');
-- No delivery until after the fixture notice is created.
insert into public.notifications(id,owner_id,kind,title,body,from_name)
values('preview-fixture','10101010-0000-0000-0000-000000000001','message','Test','Preview','Sender');
set local role authenticated;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000001';
insert into public.push_devices(endpoint) values('https://example.invalid/test');
do $$begin
 if public.sync_push_device('https://example.invalid/test',repeat('A',87),repeat('B',22)) is distinct from false then raise exception 'default preview'; end if;
 begin perform public.push_delivery(auth.uid(),'preview-fixture');raise exception 'exposed';exception when insufficient_privilege then null;end;
end$$;
set local role service_role;
do $$begin
 if exists(select from public.push_delivery(auth.uid(),'preview-fixture') where body is not null or sender is not null)
 then raise exception 'hidden';end if;
end$$;
set local role authenticated;
select public.sync_push_device('https://example.invalid/test',repeat('A',87),repeat('B',22),true);
set local role service_role;
do $$begin
 if not exists(select from public.push_delivery(auth.uid(),'preview-fixture') where body='Preview' and sender='Sender') then raise exception 'preview';end if;
end$$;
set local role authenticated;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000002';
do $$begin
 if public.sync_push_device('https://example.invalid/test',repeat('A',87),repeat('B',22),false) is not null then raise exception 'cross-account';end if;
end$$;
rollback;
