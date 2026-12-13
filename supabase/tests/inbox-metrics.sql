-- All fixtures, including notifications, are rolled back.
begin;
insert into auth.users(id) values ('10101010-0000-0000-0000-000000000001'),('10101010-0000-0000-0000-000000000002'),('10101010-0000-0000-0000-000000000003');
insert into public.listings(id,owner_id,kind,deal,title,city) values('test-launch','10101010-0000-0000-0000-000000000002','estate','rent','test','test');
set local role authenticated;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000001';
select public.send_listing_message('test-launch','first');
select public.send_listing_message('test-launch','second');
select public.track_listing_event('test-launch','view');
select public.track_listing_event('test-launch','contact');
do $$begin
 if exists(select from public.chats where listing_id='test-launch' and peer_id=auth.uid()) then raise exception 'wrong recipient'; end if;
 if public.my_listing_metrics('UTC')->'totals'<>'[]'::jsonb then raise exception 'metrics leaked'; end if;
end$$;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000003';
do $$begin
 if exists(select from public.chats where listing_id='test-launch') then raise exception 'leaked room'; end if;
end$$;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000002';
do $$declare room text; stats jsonb;
begin
 select id into strict room from public.chats where listing_id='test-launch';
 if (select count(*) from public.messages where chat_id=room and not read)<>2 then raise exception 'lost messages'; end if;
 if (select count(*) from public.notifications where chat_id=room and kind='message')<>2 then raise exception 'lost notifications'; end if;
 insert into public.messages(chat_id,sender_id,text) values(room,auth.uid(),'reply');
 stats:=public.my_listing_metrics('Europe/Moscow');
 if (stats#>>'{days,0,views}')::int is distinct from 1 or (stats#>>'{totals,0,contacts}')::int is distinct from 1 then raise exception 'wrong counts'; end if;
 begin
  perform public.send_listing_message('test-launch','own');
  raise exception 'self chat';
 exception when others then if sqlerrm<>'own_listing' then raise; end if;
 end;
end$$;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000001';
do $$begin
 if not exists(select from public.messages where text='reply' and sender_id<>auth.uid()) then raise exception 'reply lost'; end if;
end$$;
rollback;
