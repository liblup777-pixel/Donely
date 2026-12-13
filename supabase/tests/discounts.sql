begin;
insert into auth.users(id,email,email_confirmed_at,created_at,is_anonymous) values
 ('10101010-0000-0000-0000-000000000001','gift-dev@example.invalid',now(),now(),false),
 ('10101010-0000-0000-0000-000000000002','gift-user@example.invalid',now(),now(),false);
insert into public.developer_access values ('10101010-0000-0000-0000-000000000001');
set local role authenticated;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000002';
do $$begin
 begin perform public.manage_discounts(); raise exception 'leak'; exception when insufficient_privilege then null; end;
 begin perform public.discount_quote(auth.uid(),'premium'); raise exception 'quote'; exception when insufficient_privilege then null; end;
 begin perform public.redeem_discount(null,null); raise exception 'redeem'; exception when insufficient_privilege then null; end;
end$$;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000001';
do $$declare address text:='gift-user@example.invalid'; offer uuid;
begin
 perform public.manage_gifts(address,'business',10);
 begin perform public.manage_discounts(address,'premium',10,100); raise exception 'allowed 100'; exception when others then if sqlerrm<>'invalid_discount' then raise; end if; end;
 perform public.manage_discounts(address,'premium',30,20);
 perform public.manage_discounts(address,'premium',30,50);
 perform public.manage_discounts(address,'business',15,15);
 select (x->>'id')::uuid into offer from jsonb_array_elements(public.manage_discounts()) x where x->>'email'=address and x->>'plan'='business';
 perform public.manage_discounts(cancel_id=>offer);
 if jsonb_array_length(public.my_plan()->'discounts')<>0 then raise exception 'leak'; end if;
end$$;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000002';
do $$declare access jsonb:=public.my_plan();
begin
 if access->>'gift' is distinct from 'business' or jsonb_array_length(access->'discounts')<>1
 or access#>>'{discounts,0,percent}' is distinct from '50' or access#>>'{discounts,0,expires}' is not null then raise exception 'wrong plan'; end if;
end$$;
reset role;
do $$declare offer uuid;
begin
 if exists(select from public.discount_quote(auth.uid(),'premium')) then raise exception 'early'; end if;
 update public.plan_discounts set issued_at=now()-interval '100 days' where recipient=auth.uid();
 insert into public.billing_launch default values;
 select offer_id into strict offer from public.discount_quote(auth.uid(),'premium') where amount_cents=2500;
 if (public.my_plan()#>>'{discounts,0,expires}')::timestamptz is distinct from now()+interval '30 days' then raise exception 'expiry'; end if;
 insert into public.subscription_receipts values ('discount-test',auth.uid(),'premium',2500,now(),now()+interval '30 days',null);
 perform public.redeem_discount(offer,'discount-test');
 begin perform public.redeem_discount(offer,'discount-test'); raise exception 'double'; exception when others then if sqlerrm<>'invalid_redemption' then raise; end if; end;
 if jsonb_array_length(public.my_plan()->'discounts')<>0 then raise exception 'used'; end if;
end$$;
rollback;
