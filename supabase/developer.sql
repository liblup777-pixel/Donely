begin;
-- Provision by verified auth.users.id from the SQL console only.
create table if not exists public.developer_access (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.developer_access enable row level security;
revoke all on public.developer_access from public, anon, authenticated;

-- One row per settled USD invoice, including renewals. Only the trusted billing
-- integration writes here, using a stable provider invoice ID for retries.
create table if not exists public.subscription_receipts (
  invoice_id text primary key,
  user_id uuid not null references auth.users(id),
  plan text not null check(plan in ('basic','business','premium')),
  cents integer not null check(cents>0),
  paid_at timestamptz not null,
  expires_at timestamptz not null check(expires_at>paid_at),
  refunded_at timestamptz
);
alter table public.subscription_receipts enable row level security;
revoke all on public.subscription_receipts from public, anon, authenticated;
grant select,insert,update on public.subscription_receipts to service_role;
create index if not exists receipts_period on public.subscription_receipts(paid_at desc) where refunded_at is null;

create or replace function public.is_developer()
returns boolean language sql stable security definer set search_path='' as $$
  select exists(select from public.developer_access d join auth.users u on u.id=d.user_id
    where d.user_id=auth.uid() and u.email_confirmed_at is not null and u.deleted_at is null
      and (u.banned_until is null or u.banned_until<=now()));
$$;

create or replace function public.developer_stats(days integer, page_no integer default 0)
returns jsonb language plpgsql stable security definer set search_path='' set timezone='UTC' as $$
declare
  first_day date := current_date-days+1;
begin
  if not public.is_developer() then raise insufficient_privilege; end if;
  if days is null or days not in (7,30,90) or page_no is null or page_no not between 0 and 1000000
    then raise exception 'invalid_period'; end if;
  return (
    with accounts as (
      select id,created_at,email_confirmed_at,last_sign_in_at from auth.users
      where deleted_at is null and not is_anonymous
    ), settled as (
      select * from public.subscription_receipts where paid_at<=now() and refunded_at is null
    ), sales as (
      select * from settled where paid_at>=first_day
    ), signups as (
      select created_at::date as day,count(*) as total from accounts where created_at>=first_day group by 1
    ), daily_sales as (
      select paid_at::date as day,count(*) as payments,count(distinct user_id) as buyers,sum(cents) as cents
      from sales group by 1
    ), activity as (
      select day,count(*) filter(where event='post') as posted,
        count(*) filter(where event='message') as messages,
        count(*) filter(where event='review') as reviews,
        count(*) filter(where event='deal') as deals,
        count(*) filter(where event='report') as reports
      from (
        select created_at::date as day,'post' as event from public.listings where owner_id is not null and created_at>=first_day
        union all select created_at::date,'message' from public.messages where sender_id is not null and created_at>=first_day
        union all select created_at::date,'review' from public.reviews where created_at>=first_day
        union all select completed_at::date,'deal' from public.chat_deals where completed_at>=first_day
        union all select created_at::date,'report' from public.reports where created_at>=first_day
      ) events group by day
    ), series as (
      select first_day+i as day,coalesce(s.total,0) as registrations,coalesce(a.total,0) as visits,
        coalesce(v.posted,0) as posted,coalesce(v.messages,0) as messages,
        coalesce(v.deals,0) as deals,coalesce(v.reviews,0) as reviews,coalesce(v.reports,0) as reports,
        coalesce(d.payments,0) as payments,coalesce(d.buyers,0) as buyers,coalesce(d.cents,0) as cents
      from generate_series(0,days-1) i left join signups s on s.day=first_day+i
      left join public.daily_activity a on a.day=first_day+i and a.event='visit'
      left join daily_sales d on d.day=first_day+i
      left join activity v on v.day=first_day+i
    ), payments as (
      select u.email,s.plan,s.paid_at,s.expires_at,s.cents from
        (select * from sales order by paid_at desc,invoice_id limit 20 offset page_no*20) s
        join auth.users u on u.id=s.user_id
    )
    select jsonb_build_object(
      'asOf',now(),
      'users',(select count(*) from accounts),
      'confirmed',(select count(email_confirmed_at) from accounts),
      'newUsers',(select sum(registrations) from series),
      'logins',(select count(*) from accounts where last_sign_in_at>=first_day),
      'visits',(select sum(visits) from series),
      'series',(select jsonb_agg(series order by day) from series),
      'listings',(select count(*) from public.listings where owner_id is not null),
      'authors',(select count(distinct owner_id) from public.listings),
      'posted',(select sum(posted) from series),
      'messages',(select sum(messages) from series),
      'reviews',(select sum(reviews) from series),
      'deals',(select sum(deals) from series),
      'reports',(select sum(reports) from series),
      'activePaid',(select count(distinct user_id) from settled where expires_at>now()),
      'buyers',(select count(distinct user_id) from sales),
      'payments',(select sum(payments) from series),
      'cents',(select sum(cents) from series),
      'receipts',coalesce((select jsonb_agg(payments order by paid_at desc) from payments),'[]')
    )
  );
end $$;
revoke all on function public.is_developer(),public.developer_stats(integer,integer) from public,anon;
grant execute on function public.is_developer(),public.developer_stats(integer,integer) to authenticated;
commit;
