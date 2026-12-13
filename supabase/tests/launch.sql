-- All fixtures, including notifications, are rolled back.
begin;
insert into auth.users(id) values ('10101010-0000-0000-0000-000000000001'),('10101010-0000-0000-0000-000000000002'),('10101010-0000-0000-0000-000000000003');
insert into public.listings(id,owner_id,kind,deal,title,city) values('test-launch','10101010-0000-0000-0000-000000000002','estate','rent','test','test');
insert into storage.objects(bucket_id,name,owner_id) values ('chat-attachments','test-launch/10101010-0000-0000-0000-000000000001/test','10101010-0000-0000-0000-000000000001');
set local role authenticated;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000001';
insert into public.chats(id,owner_id,peer_id,name) values('test-launch',auth.uid(),'10101010-0000-0000-0000-000000000002','test');
insert into public.messages(chat_id,sender_id,text,attachment) values('test-launch',auth.uid(),'test',
 '{"path":"test-launch/10101010-0000-0000-0000-000000000001/test","name":"test.txt"}');
update public.messages set read=true where chat_id='test-launch';
do $$begin
 if exists(select from public.messages where chat_id='test-launch' and read) then raise exception 'false read'; end if;
 begin
  insert into public.messages(chat_id,sender_id,text,attachment) values('test-launch',auth.uid(),'test','{}');
  raise exception 'accepted missing file';
 exception when others then if sqlerrm<>'Invalid attachment' then raise; end if;
 end;
end$$;
do $$begin
 begin
  perform public.request_verification();
  raise exception 'missing profile accepted';
 exception when others then if sqlerrm<>'profile_required' then raise; end if;
 end;
end$$;
insert into public.profiles(slug,owner_id,role,name) values('test-launch',auth.uid(),'client','test')
 on conflict(slug) do update set name=excluded.name;
select public.request_verification();
do $$begin
 if not exists(select from public.profiles where slug='test-launch' and verification_requested) then raise exception 'request lost'; end if;
end$$;
insert into public.reports(listing_id,reporter_id,reason) values ('test-launch',auth.uid(),'test');
insert into public.favorites(listing_id) values('test-launch');
insert into public.reviews(listing_id,rating,body) values('test-launch',5,'ok');
update public.reviews set rating=4 where listing_id='test-launch';
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000003';
do $$begin
 if exists(select from storage.objects where bucket_id='chat-attachments' and name like 'test-launch/%') then raise exception 'leaked attachment'; end if;
 if exists(select from public.messages where chat_id='test-launch') then raise exception 'leaked message'; end if;
end$$;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000002';
update public.messages set read=true where chat_id='test-launch';
do $$begin
 if not exists(select from storage.objects where bucket_id='chat-attachments' and name like 'test-launch/%') then raise exception 'missing file'; end if;
 if not exists(select from public.messages where chat_id='test-launch' and read) then raise exception 'missing read'; end if;
 if exists(select from public.favorites where listing_id='test-launch') then raise exception 'leaked favorite'; end if;
 if not exists(select from public.reviews where listing_id='test-launch' and rating=4) then raise exception 'missing review'; end if;
 begin
  insert into public.reviews(listing_id,rating,body) values('test-launch',5,'ok');
  raise exception 'self review';
 exception when insufficient_privilege then null;
 end;
end$$;
rollback;
