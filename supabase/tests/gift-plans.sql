begin;
insert into auth.users(id,email,email_confirmed_at,created_at,is_anonymous) values
 ('10101010-0000-0000-0000-000000000001','gift-dev@example.invalid',now(),now(),false),
 ('10101010-0000-0000-0000-000000000002','gift-user@example.invalid',now(),now(),false);
insert into public.developer_access values ('10101010-0000-0000-0000-000000000001');
set local role authenticated;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000002';
do $$begin
 begin perform public.manage_gifts('gift-user@example.invalid','premium',30); raise exception 'self grant'; exception when insufficient_privilege then null; end;
 begin perform * from public.plan_gifts; raise exception 'leak'; exception when insufficient_privilege then null; end;
end$$;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000001';
do $$declare gifts jsonb; before_sales jsonb:=public.developer_stats(7);
begin
 gifts:=public.manage_gifts('gift-user@example.invalid','basic',30);
 perform public.manage_gifts(cancel_id=>(gifts->0->>'id')::uuid);
 perform public.manage_gifts('gift-user@example.invalid','business',7);
 perform public.manage_gifts('gift-user@example.invalid','premium',30);
 if public.developer_stats(7)->'cents' is distinct from before_sales->'cents' then raise exception 'sales'; end if;
end$$;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000002';
reset role;
do $$begin
 if public.my_plan()->>'plan' is distinct from 'premium' then raise exception 'premium'; end if;
 insert into public.listings(owner_id,kind,deal,title,city,photos,created_at)
 select auth.uid(),'estate','sale','test','test',array_fill('test'::text,array[31]),now()-interval '2 days' from generate_series(1,21);
 update public.plan_gifts set starts_at=now()-interval '2 days',expires_at=now()-interval '1 day' where recipient=auth.uid();
 if public.my_plan()->>'plan' is distinct from 'business' then raise exception 'expiry'; end if;
 begin
 insert into public.listings(owner_id,kind,deal,title,city) values(auth.uid(),'estate','sale','test','test');
 raise exception 'missing limit';
 exception when others then if sqlerrm<>'listing_limit' then raise; end if; end;
end$$;
rollback;
