begin;
insert into auth.users(id,email_confirmed_at,created_at) values
 ('10101010-0000-0000-0000-000000000001',now(),now()),('10101010-0000-0000-0000-000000000002',now(),now());
insert into public.developer_access values ('10101010-0000-0000-0000-000000000001');
set local role authenticated;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000002';
insert into public.profiles(slug,owner_id,role,name,phone) values('verify-test',auth.uid(),'client','Test owner','test-private');
insert into public.listings(id,owner_id,kind,deal,title,city) values('verify-test',auth.uid(),'estate','rent','verify-fixture','test');
select public.request_verification();
do $$begin
 if public.my_verification()->>'status' is distinct from 'pending' then raise exception 'request'; end if;
 begin perform public.verification_queue(); raise exception 'leak'; exception when insufficient_privilege then null; end;
 begin perform public.verification_case(gen_random_uuid()); raise exception 'leak'; exception when insufficient_privilege then null; end;
 begin perform public.review_verification(gen_random_uuid(),'approved',''); raise exception 'self verify'; exception when insufficient_privilege then null; end;
 begin update public.profiles set verified=true; raise exception 'bad grants'; exception when insufficient_privilege then null; end;
end$$;
do $$declare t uuid; admin text:='10101010-0000-0000-0000-000000000001'; applicant text:=auth.uid()::text; choice text;
begin
 foreach choice in array array['needs_info','rejected','approved'] loop
  perform set_config('request.jwt.claim.sub',admin,true);
  select (x->>'ticket')::uuid into strict t from jsonb_array_elements(public.verification_queue()) x where x->>'name'='Test owner';
  if public.verification_case(t)#>>'{profiles,0,phone}' is distinct from 'test-private' then raise exception 'profile'; end if;
  if choice='needs_info' then
   begin perform public.review_verification(t,choice,' '); raise exception 'empty note'; exception when others then if sqlerrm<>'invalid_decision' then raise; end if; end;
  end if;
  perform public.review_verification(t,choice,'details');
  begin perform public.review_verification(t,'approved',''); raise exception 'duplicate'; exception when others then if sqlerrm<>'stale_request' then raise; end if; end;
  perform set_config('request.jwt.claim.sub',applicant,true);
  if public.my_verification()->>'status' is distinct from choice then raise exception 'status'; end if;
  if choice<>'approved' then perform public.submit_verification('reply'); end if;
 end loop;
 if (select count(*) from public.notifications where kind='system')<>3 then raise exception 'notification'; end if;
 if public.verified_author('verify-test') is distinct from 'Test owner' then raise exception 'badge'; end if;
 if public.listing_cards('{"kinds":["estate"],"search":"verify-fixture"}')#>>'{rows,0,verified_author}' is distinct from 'Test owner' then raise exception 'card'; end if;
 update public.profiles set name='Changed' where owner_id=auth.uid();
 if public.verified_author('verify-test') is not null then raise exception 'stale badge'; end if;
end$$;
rollback;
