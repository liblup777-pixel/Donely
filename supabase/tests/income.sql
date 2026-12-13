begin;
insert into auth.users(id) values ('10101010-0000-0000-0000-000000000001'),('10101010-0000-0000-0000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000001';
insert into public.performer_income(day,cents) values(current_date,5300);
insert into public.performer_income(day,cents) values(current_date,6205)
 on conflict(owner_id,day) do update set cents=excluded.cents;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000002';
do $$begin
 if exists(select from public.performer_income) then raise exception 'income leaked'; end if;
 delete from public.performer_income;
end$$;
set local request.jwt.claim.sub='10101010-0000-0000-0000-000000000001';
do $$begin
 if (select sum(cents) from public.performer_income) is distinct from 6205 then raise exception 'wrong income'; end if;
end$$;
rollback;
