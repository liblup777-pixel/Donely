-- All fixtures, including notifications, are rolled back.
begin;
insert into auth.users(id) values ('10101010-0000-0000-0000-000000000001'),('10101010-0000-0000-0000-000000000002'),('10101010-0000-0000-0000-000000000003');
insert into public.listings(id,owner_id,kind,deal,title,city) values('test-launch','10101010-0000-0000-0000-000000000002','estate','rent','test','test');
insert into public.profiles(slug,owner_id,role,name,phone) values
 ('test-chat-profile','10101010-0000-0000-0000-000000000002','performer','Seller','private');
set local role authenticated;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000001';
select public.send_listing_message('test-launch','first');
do $$begin
 if not exists(select from public.chat_peers() p where p.name='Seller' and not (to_jsonb(p) ? 'phone')) then raise exception 'seller'; end if;
end$$;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000003';
do $$begin
 if exists(select from public.chat_peers()) then raise exception 'unrelated peer'; end if;
end$$;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000002';
do $$begin
 if not exists(select from public.chat_peers() where peer_role='client' and name is null) then raise exception 'anonymous peer'; end if;
 if not exists(select from public.notifications n join public.messages m on n.message_id=m.id and m.chat_id=n.chat_id where n.owner_id=auth.uid() and m.text='first') then raise exception 'message link'; end if;
end$$;
rollback;
