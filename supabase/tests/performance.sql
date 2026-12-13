-- All fixtures, including notifications, are rolled back.
begin;
insert into auth.users(id) values ('10101010-0000-0000-0000-000000000001'),('10101010-0000-0000-0000-000000000002'),('10101010-0000-0000-0000-000000000003');
insert into public.listings(id,owner_id,kind,deal,title,city) values('test-launch','10101010-0000-0000-0000-000000000002','estate','rent','test','test');
insert into public.profiles(slug,owner_id,role,name,phone) values
 ('test-chat-profile','10101010-0000-0000-0000-000000000002','performer','Seller','private');
set local role authenticated;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000001';
select public.send_listing_message('test-launch','first');
do $$declare room text; batch jsonb;
begin
 select id into strict room from public.chats where listing_id='test-launch';
 insert into public.messages(id,sender_id,chat_id,text)
 select 'bench-'||lpad(i::text,3,'0'),auth.uid(),room,'test' from generate_series(1,60) i;
 batch:=public.chat_page(room);
 if jsonb_array_length(batch->'rows')<>50 or not (batch->>'older')::boolean then raise exception 'thread limit'; end if;
 if jsonb_array_length(public.chat_overview())<>1 then raise exception 'overview'; end if;
 perform public.account_pulse(); perform public.account_pulse();
 begin perform public.developer_health(); raise exception 'exposed'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub','10101010-0000-0000-0000-000000000003',true);
 if public.chat_page(room)->'rows'<>'[]'::jsonb or public.chat_overview()<>'[]'::jsonb then raise exception 'leak'; end if;
end$$;
set local role anon;
do $$begin
 if jsonb_array_length(public.feed_page('{"kinds":["estate"],"search":"test","locations":["test"]}')->'rows')<1 then raise exception 'feed'; end if;
end$$;
reset role;
do $$begin
 if (select count(*) from public.account_presence where account='10101010-0000-0000-0000-000000000001')<>1 then raise exception 'duplicate'; end if;
end$$;
rollback;
