-- All fixtures, including notifications, are rolled back.
begin;
insert into auth.users(id) values ('10101010-0000-0000-0000-000000000001'),('10101010-0000-0000-0000-000000000002'),('10101010-0000-0000-0000-000000000003');
insert into public.listings(id,owner_id,kind,deal,title,city) values('test-launch','10101010-0000-0000-0000-000000000002','estate','rent','test','test');
insert into public.profiles(slug,owner_id,role,name,phone) values
 ('test-chat-profile','10101010-0000-0000-0000-000000000002','performer','Seller','private');
set local role authenticated;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000001';
select public.send_listing_message('test-launch','first');
do $$declare room text; seller uuid:='10101010-0000-0000-0000-000000000002';
begin
 select id into strict room from public.chats where listing_id='test-launch';
 perform public.confirm_chat_deal(room);
 perform public.confirm_chat_deal(room);
 if public.peer_portfolio(seller)->'deals'<>'[]'::jsonb then raise exception 'unilateral'; end if;
 perform public.confirm_chat_deal(room,true);
 if exists(select from public.chat_deals where chat_id=room) then raise exception 'withdraw'; end if;
 perform public.confirm_chat_deal(room);
 perform set_config('request.jwt.claim.sub','10101010-0000-0000-0000-000000000003',true);
 begin perform public.confirm_chat_deal(room); raise exception 'outsider'; exception when insufficient_privilege then null; end;
 begin perform public.peer_portfolio(seller); raise exception 'leak'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',seller::text,true);
 perform public.confirm_chat_deal(room);
 perform public.confirm_chat_deal(room);
 if jsonb_array_length(public.peer_portfolio('10101010-0000-0000-0000-000000000001')->'deals')<>1 then raise exception 'duplicate'; end if;
end$$;
rollback;
