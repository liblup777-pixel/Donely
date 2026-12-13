begin;
insert into auth.users(id,email_confirmed_at,created_at) values
 ('10101010-0000-0000-0000-000000000001',now(),now()),('10101010-0000-0000-0000-000000000002',now(),now());
insert into public.developer_access values ('10101010-0000-0000-0000-000000000001');
set local role authenticated;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000002';
do $$begin
 if public.is_developer() then raise exception 'unauthorized'; end if;
 begin perform public.developer_stats(7); raise exception 'leak'; exception when insufficient_privilege then null; end;
 begin insert into public.developer_access values(auth.uid()); raise exception 'self-grant'; exception when insufficient_privilege then null; end;
 begin perform * from public.subscription_receipts; raise exception 'receipts'; exception when insufficient_privilege then null; end;
end$$;
reset role;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000001';
do $$declare before_stats jsonb:=public.developer_stats(7); after_stats jsonb;
begin
 insert into public.subscription_receipts values
 ('test-old',auth.uid(),'basic',99,now()-interval '10 days',now()-interval '5 days',null),
 ('test-first',auth.uid(),'basic',99,now()-interval '5 days',now()-interval '1 day',null),
 ('test-repeat',auth.uid(),'business',999,now(),now()+interval '30 days',null),
 ('test-refund',auth.uid(),'premium',4999,now(),now()+interval '30 days',now());
 after_stats:=public.developer_stats(7);
 if (after_stats->>'cents')::bigint-(before_stats->>'cents')::bigint<>1098
 or (after_stats->>'buyers')::int-(before_stats->>'buyers')::int<>1
 or (after_stats->>'payments')::int-(before_stats->>'payments')::int<>2
 or (after_stats->>'activePaid')::int-(before_stats->>'activePaid')::int<>1
 or (after_stats#>>'{series,6,cents}')::bigint-(before_stats#>>'{series,6,cents}')::bigint<>999
 or (after_stats#>>'{series,1,cents}')::bigint-(before_stats#>>'{series,1,cents}')::bigint<>99
 or (after_stats#>>'{series,6,buyers}')::int-(before_stats#>>'{series,6,buyers}')::int<>1
 or (after_stats#>>'{series,6,day}')::date<>current_date
 or jsonb_array_length(after_stats->'series')<>7 then raise exception 'wrong stats'; end if;
end$$;
rollback;
