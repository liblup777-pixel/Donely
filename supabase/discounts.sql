-- Apply after gift-plans.sql. At checkout launch insert the single billing_launch
-- row in a trusted migration. An empty table keeps every offer on hold.
begin;
create table if not exists public.billing_launch (
 singleton boolean primary key default true check(singleton),
 launched_at timestamptz not null default now()
);
create table if not exists public.plan_discounts (
 id uuid primary key default gen_random_uuid(),
 recipient uuid not null references auth.users(id) on delete cascade,
 plan text not null check(plan in ('basic','business','premium')),
 percent integer not null check(percent between 1 and 99),
 days integer not null check(days between 1 and 3650),
 issued_by uuid references auth.users(id) on delete set null,
 issued_at timestamptz not null default now(),
 revoked_at timestamptz,
 invoice_id text unique references public.subscription_receipts(invoice_id)
);
alter table public.billing_launch enable row level security;
alter table public.plan_discounts enable row level security;
revoke all on public.billing_launch,public.plan_discounts from public,anon,authenticated;
create unique index if not exists open_plan_discount on public.plan_discounts(recipient,plan)
 where revoked_at is null and invoice_id is null;

create or replace function public.discount_end(issued timestamptz,valid_days integer)
returns timestamptz language sql stable security definer set search_path='' set timezone='UTC' as $$
 select greatest(issued,launched_at)+make_interval(days=>valid_days) from public.billing_launch
$$;

create or replace function public.manage_discounts(target_email text default null,tier text default null,
 duration_days integer default null,discount_percent integer default null,cancel_id uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare account uuid;
begin
 if not public.is_developer() then raise insufficient_privilege; end if;
 if cancel_id is not null then
   update public.plan_discounts set revoked_at=now() where id=cancel_id and revoked_at is null and invoice_id is null;
   if not found then raise exception 'discount_changed'; end if;
 elsif num_nonnulls(target_email,tier,duration_days,discount_percent)>0 then
   if tier is null or tier not in ('basic','business','premium') or duration_days is null or duration_days not between 1 and 3650
      or discount_percent is null or discount_percent not between 1 and 99 then raise exception 'invalid_discount'; end if;
   select id into strict account from auth.users where lower(email)=lower(trim(target_email))
    and email_confirmed_at is not null and deleted_at is null and not is_anonymous
    and (banned_until is null or banned_until<=now()) for update;
   update public.plan_discounts set revoked_at=now() where recipient=account and plan=tier and revoked_at is null and invoice_id is null;
   insert into public.plan_discounts(recipient,plan,percent,days,issued_by)
   values(account,tier,discount_percent,duration_days,auth.uid());
 end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',g.id,'email',u.email,'plan',g.plan,'percent',g.percent,
  'days',g.days,'expires',public.discount_end(g.issued_at,g.days)) order by g.issued_at desc),'[]')
 from public.plan_discounts g join auth.users u on u.id=g.recipient where g.revoked_at is null and g.invoice_id is null
 and coalesce(public.discount_end(g.issued_at,g.days)>now(),true));
exception when no_data_found then raise exception 'account_missing';
end $$;

create or replace function public.my_plan()
returns jsonb language sql stable security definer set search_path='' as $$
 with access as (select public.plan_access(auth.uid()) as info),
 offers as (select plan,percent,days,public.discount_end(issued_at,days) as expires
   from public.plan_discounts where recipient=auth.uid() and revoked_at is null and invoice_id is null)
 select info || jsonb_build_object('discounts',coalesce((select jsonb_agg(to_jsonb(o) order by plan)
 from offers o where expires is null or expires>now()),'[]'),
 'refreshAt',least((info->>'refreshAt')::timestamptz,(select min(expires) from offers where expires>now()))) from access
$$;

-- Server-only quote for the future monthly checkout. Pass the quoted discount
-- id to redeem_discount in the same transaction that records the paid invoice.
create or replace function public.discount_quote(account uuid,tier text)
returns table(offer_id uuid,amount_cents integer) language sql stable security definer set search_path='' as $$
 select d.id,round((case tier when 'basic' then 99 when 'business' then 999 when 'premium' then 4999 end)
   *(100-d.percent)/100.0)::integer
 from public.plan_discounts d cross join public.billing_launch b where d.recipient=account and d.plan=tier
 and b.launched_at<=now() and d.issued_at<=now() and public.discount_end(d.issued_at,d.days)>now()
 and d.revoked_at is null and d.invoice_id is null
$$;
create or replace function public.redeem_discount(offer uuid,invoice text)
returns void language plpgsql security definer set search_path='' as $$
begin
 update public.plan_discounts d set invoice_id=invoice
 from public.subscription_receipts r cross join lateral public.discount_quote(r.user_id,r.plan) q
 where r.invoice_id=invoice and r.refunded_at is null and r.paid_at between d.issued_at and now()
 and r.paid_at>=(select launched_at from public.billing_launch)
 and r.cents=q.amount_cents and q.offer_id=offer and d.id=offer and d.invoice_id is null and d.revoked_at is null;
 if not found then raise exception 'invalid_redemption'; end if;
end $$;
revoke all on function public.discount_end(timestamptz,integer),public.manage_discounts(text,text,integer,integer,uuid),
 public.discount_quote(uuid,text),public.redeem_discount(uuid,text),public.my_plan() from public,anon,authenticated;
grant execute on function public.manage_discounts(text,text,integer,integer,uuid),public.my_plan() to authenticated;
grant execute on function public.discount_quote(uuid,text),public.redeem_discount(uuid,text) to service_role;
commit;
