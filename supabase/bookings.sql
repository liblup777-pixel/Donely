begin;
create table public.service_bookings (
  id uuid primary key default gen_random_uuid(),
  listing_id text references public.listings(id) on delete set null,
  performer_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references auth.users(id) on delete cascade,
  service_title text not null,
  performer_name text not null,
  client_name text not null check (length(client_name) between 1 and 60),
  starts_at timestamptz not null,
  status text not null default 'pending' check(status in ('pending','confirmed','declined','cancelled')),
  created_at timestamptz not null default now(),
  check (performer_id <> client_id)
);
create index booking_inbox on public.service_bookings(performer_id, starts_at);
create index booking_outbox on public.service_bookings(client_id, starts_at);
create unique index booking_duplicate on public.service_bookings(client_id, listing_id, starts_at)
  where status in ('pending','confirmed');
create unique index booking_slot on public.service_bookings(performer_id, starts_at)
  where status='confirmed';
alter table public.service_bookings enable row level security;
revoke all on public.service_bookings from public,anon,authenticated;
grant select on public.service_bookings to authenticated;
create policy participants on public.service_bookings for select to authenticated
  using ((select auth.uid()) in (performer_id,client_id));

create function public.request_service_booking(service_id text, requested_at timestamptz, customer_name text)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  actor uuid := auth.uid();
  item public.listings%rowtype;
  booking uuid;
begin
  select * into item from public.listings where id=service_id and kind='service' for share;
  if actor is null or item.owner_id is null or item.owner_id=actor then raise insufficient_privilege; end if;
  if requested_at is null or not isfinite(requested_at) or requested_at<=now()
    or requested_at<>date_trunc('minute',requested_at)
    or coalesce(length(trim(customer_name)),0) not between 1 and 60 then raise invalid_parameter_value; end if;
  if exists(select from public.service_bookings where performer_id=item.owner_id and starts_at=requested_at and status='confirmed')
    then raise exception 'slot_taken'; end if;
  insert into public.service_bookings(listing_id, performer_id, client_id, service_title, performer_name, client_name, starts_at)
    values(item.id,item.owner_id,actor,item.title,
      coalesce((select nullif(trim(p.name),'') from public.profiles p where p.owner_id=item.owner_id and role='performer'
        order by updated_at desc limit 1),''), trim(customer_name), requested_at)
    returning id into booking;
  return booking;
end $$;

create function public.change_service_booking(booking_id uuid, next_status text)
returns text language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid();
begin
  update public.service_bookings set status=next_status
  where id=booking_id and starts_at>now() and (
    (actor=performer_id and status='pending' and next_status in ('confirmed','declined'))
    or (actor in (client_id,performer_id) and status in ('pending','confirmed') and next_status='cancelled')
  );
  if not found then raise insufficient_privilege; end if;
  return next_status;
end $$;

-- Totals and paged lists share a snapshot and the caller's row-level policies.
create function public.my_service_bookings(as_performer boolean, history boolean default false, page_no integer default 0)
returns jsonb language sql stable security invoker set search_path='' as $$
 with mine as (
   select *, starts_at>now() and status in ('pending','confirmed') as upcoming
   from public.service_bookings
   where case when as_performer then performer_id else client_id end=auth.uid()
 ), items as (
   select id, listing_id, service_title, performer_name, client_name, starts_at,
     case when status='pending' and not upcoming then 'expired' else status end as status
   from mine where upcoming=not history
   order by case when history then starts_at end desc, starts_at, id
   limit 10 offset greatest(0,page_no)::bigint * 10
 )
 select jsonb_build_object(
   'pending', count(*) filter(where upcoming and status='pending'),
   'confirmed',count(*) filter(where upcoming and status='confirmed'),
   'archived',count(*) filter(where not upcoming),
   'items',coalesce((select jsonb_agg(items) from items),'[]'::jsonb)
 ) from mine
$$;
revoke all on function public.request_service_booking(text,timestamptz,text), public.change_service_booking(uuid,text), public.my_service_bookings(boolean,boolean,integer) from public,anon;
grant execute on function public.request_service_booking(text,timestamptz,text), public.change_service_booking(uuid,text), public.my_service_bookings(boolean,boolean,integer) to authenticated;
commit;
