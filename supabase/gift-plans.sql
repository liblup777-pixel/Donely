-- Apply after production.sql and developer.sql.
begin;
create table if not exists public.plan_gifts (
 id uuid primary key default gen_random_uuid(),
 recipient uuid not null references auth.users(id) on delete cascade,
 plan text not null check(plan in ('basic','business','premium')),
 issued_by uuid references auth.users(id) on delete set null,
 starts_at timestamptz not null default now(),
 expires_at timestamptz not null check(expires_at>starts_at),
 revoked_at timestamptz
);
alter table public.plan_gifts enable row level security;
revoke all on public.plan_gifts from public,anon,authenticated;
create unique index if not exists current_gift on public.plan_gifts(recipient) where revoked_at is null;

create or replace function public.manage_gifts(target_email text default null, tier text default null, duration_days integer default null, cancel_id uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare account uuid;
begin
 if not public.is_developer() then raise insufficient_privilege; end if;
 if cancel_id is not null then
   update public.plan_gifts set revoked_at=now() where id=cancel_id and revoked_at is null and expires_at>now();
   if not found then raise exception 'gift_changed'; end if;
 elsif target_email is not null or tier is not null or duration_days is not null then
   if tier is null or tier not in ('basic','business','premium') or duration_days is null or duration_days not between 1 and 3650 then raise exception 'invalid_gift'; end if;
   select id into strict account from auth.users where lower(email)=lower(trim(target_email))
    and email_confirmed_at is not null and deleted_at is null and not is_anonymous
    and (banned_until is null or banned_until<=now()) for update;
   update public.plan_gifts set revoked_at=now() where recipient=account and revoked_at is null;
   insert into public.plan_gifts(recipient,plan,issued_by,expires_at)
   values(account,tier,auth.uid(),now()+make_interval(days=>duration_days));
 end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',g.id,'email',u.email,'plan',g.plan,'expires',g.expires_at) order by g.starts_at desc),'[]')
 from public.plan_gifts g join auth.users u on u.id=g.recipient where g.revoked_at is null and g.expires_at>now());
exception when no_data_found then raise exception 'account_missing';
end $$;

-- Temporary Business floor during free beta. Keep settled invoices independent.
create or replace function public.plan_access(account uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 with gift as (select plan,expires_at from public.plan_gifts where recipient=account and revoked_at is null and starts_at<=now() and expires_at>now()),
 active as (select * from gift union all select plan,expires_at from public.subscription_receipts where user_id=account and paid_at<=now() and expires_at>now() and refunded_at is null)
 select jsonb_build_object('plan',case when exists(select from active where plan='premium') then 'premium' else 'business' end,
 'gift',(select plan from gift),'expires',(select expires_at from gift),'refreshAt',(select min(expires_at) from active))
$$;
create or replace function public.my_plan()
returns jsonb language sql stable security definer set search_path='' as $$
 select public.plan_access(auth.uid())
$$;
revoke all on function public.plan_access(uuid),public.my_plan(),public.manage_gifts(text,text,integer,uuid) from public,anon,authenticated;
grant execute on function public.my_plan(),public.manage_gifts(text,text,integer,uuid) to authenticated;

create or replace function public.enforce_listing_limit()
returns trigger language plpgsql security definer set search_path='' as $$
declare premium boolean;
begin
 if new.owner_id is null then return new; end if;
 premium := public.plan_access(new.owner_id)->>'plan'='premium';
 if not premium and cardinality(new.photos)>30 and (tg_op='INSERT' or cardinality(new.photos)>coalesce(cardinality(old.photos),0)) then
   raise exception 'photo_limit';
 end if;
 if tg_op='UPDATE' then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text,0));
 if not premium and (select count(*) from public.listings where owner_id=new.owner_id)>=20 then raise exception 'listing_limit'; end if;
 if (select count(*) from public.listings where owner_id=new.owner_id and created_at>now()-interval '1 hour')>=5 then raise exception 'listing_rate_limit'; end if;
 return new;
end $$;
drop trigger if exists listing_photo_limits on public.listings;
create trigger listing_photo_limits before update of photos on public.listings for each row execute function public.enforce_listing_limit();
commit;
