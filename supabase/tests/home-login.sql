-- Only synthetic fixtures. No email, tokens or user sessions leave this transaction.
begin;
insert into auth.users(id,email,email_confirmed_at)
values ('10101010-0000-0000-0000-000000000001','donely-install-test@example.invalid',now());
insert into auth.sessions(id,user_id,created_at,updated_at,aal)
values ('10101010-0000-0000-0000-000000000002','10101010-0000-0000-0000-000000000001',now(),now(),'aal1');
set local role authenticated;
set local request.jwt.claims='{"sub":"10101010-0000-0000-0000-000000000001","role":"authenticated","session_id":"10101010-0000-0000-0000-000000000002"}';
do $$begin
  if not public.prepare_install(repeat('a',64)) then raise exception 'missing ticket'; end if;
  if has_function_privilege('authenticated','public.redeem_install(text)','execute')
    or has_function_privilege('anon','public.prepare_install(text)','execute')
  then raise exception 'incorrect grants'; end if;
end$$;
set local role service_role;
do $$begin
  if not exists(select from public.redeem_install(repeat('a',64)) where owner='10101010-0000-0000-0000-000000000001') then raise exception 'identity mismatch'; end if;
  if exists(select from public.redeem_install(repeat('a',64))) then raise exception 'ticket reused'; end if;
end$$;
reset role;
select public.prepare_install(repeat('b',64));
update donely_private.install_tickets set expires_at=now()-interval '1 minute'
where session_id='10101010-0000-0000-0000-000000000002';
do $$begin
  if exists(select from public.redeem_install(repeat('b',64))) then raise exception 'expired ticket accepted'; end if;
end$$;
select public.prepare_install(repeat('c',64));
delete from auth.sessions where id='10101010-0000-0000-0000-000000000002';
do $$begin
  if exists(select from public.redeem_install(repeat('c',64))) then raise exception 'signed out session accepted'; end if;
end$$;
rollback;
