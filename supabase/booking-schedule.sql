-- Apply after bookings.sql. Preserve existing client requests and their visibility.
begin;
alter table public.service_bookings
  alter column client_id drop not null,
  add column duration_minutes integer not null default 60 check (duration_minutes between 1 and 1440),
  add column amount numeric check (amount >= 0 and amount < 1e14),
  add column currency text not null default 'EUR' check(currency in ('EUR','USD','TRY','GBP')),
  add column price_eur numeric check (price_eur >= 0 and price_eur < 1e16),
  add column price_unit text,
  add column manual boolean not null default false,
  add constraint booking_parties check (manual or client_id is not null);

-- One lock per performer. Half-open intervals allow back-to-back appointments.
create function public.check_service_schedule() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.status not in ('confirmed','pending') then return new; end if;
  if new.starts_at<=now() or not isfinite(new.starts_at) or new.starts_at<>date_trunc('minute',new.starts_at)
    or new.duration_minutes not between 1 and 1440 then raise invalid_parameter_value; end if;
  if tg_op='INSERT' and not new.manual then
    select l.price,l.price,l.details->>'unit' into new.amount,new.price_eur,new.price_unit
      from public.listings l where l.id=new.listing_id and l.owner_id=new.performer_id and l.kind='service';
    if not found then raise insufficient_privilege; end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.performer_id::text, 127));
  if exists(select from public.service_bookings b
    where b.performer_id=new.performer_id and b.status='confirmed' and b.id<>new.id
      and b.starts_at < new.starts_at + make_interval(mins=>new.duration_minutes)
      and b.starts_at + make_interval(mins=>b.duration_minutes) > new.starts_at)
    then raise exception 'slot_taken' using errcode='23505'; end if;
  return new;
end $$;
revoke all on function public.check_service_schedule() from public,anon,authenticated;
create trigger check_service_schedule before insert or update of starts_at,duration_minutes,status
  on public.service_bookings for each row execute function public.check_service_schedule();

-- Only link a customer who has contacted this performer or requested their service.
create function public.booking_contacts() returns table(person uuid, display_name text, context_title text)
language sql stable security definer set search_path='' as $$
  with contacts as (
    select case when c.owner_id=auth.uid() then c.peer_id else c.owner_id end as uid,
      c.service as title,c.updated_at as stamp
    from public.chats c where auth.uid() in(c.owner_id,c.peer_id) and c.owner_id<>c.peer_id
      and exists(select from public.messages m where m.chat_id=c.id
        and m.sender_id=case when c.owner_id=auth.uid() then c.peer_id else c.owner_id end)
    union all
    select client_id,service_title,created_at from public.service_bookings
      where performer_id=auth.uid() and client_id is not null and not manual
  )
  select distinct on (uid) uid,coalesce(p.name,''),title from contacts
  left join lateral (select name from public.profiles where owner_id=uid and trim(name)<>''
    order by (role='client') desc,updated_at desc limit 1) p on true
  where uid is not null order by uid,stamp desc
$$;

create function public.save_performer_booking(
  appointment_id uuid, customer_id uuid, customer_name text, service_id text, service_name text,
  begins timestamptz, minutes integer, fee numeric, fee_currency text, eur_value numeric)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  actor uuid:=auth.uid();
  result uuid;
begin
  if actor is null then raise insufficient_privilege; end if;
  if coalesce(length(trim(service_name)),0) not between 1 and 250
    or coalesce(length(trim(customer_name)),0) not between 1 and 60
    or fee is null or fee<>round(fee,2) or eur_value is null or (fee=0)<>(eur_value=0)
    or (fee_currency='EUR' and fee<>eur_value) then raise invalid_parameter_value; end if;
  if service_id is not null and not exists(select from public.listings
    where id=service_id and owner_id=actor and kind='service') then raise insufficient_privilege; end if;
  if appointment_id is null then
    if customer_id is not null and not exists(select from public.booking_contacts() where person=customer_id)
      then raise insufficient_privilege; end if;
    insert into public.service_bookings(performer_id,client_id,client_name,performer_name,listing_id,
      service_title,starts_at,duration_minutes,amount,currency,price_eur,manual,status)
    values(actor,customer_id,trim(customer_name),
      coalesce((select name from public.profiles where owner_id=actor and role='performer' order by updated_at desc limit 1),''),
      service_id,trim(service_name),begins,minutes,fee,fee_currency,eur_value,true,'confirmed')
    returning id into result;
  else
    -- Never allow reassignment of an appointment to another account.
    update public.service_bookings set starts_at=begins,duration_minutes=minutes,
      amount=fee,currency=fee_currency,price_eur=eur_value,price_unit=null,
      service_title=trim(service_name), listing_id=service_id,
      client_name=case when manual then trim(customer_name) else client_name end
    where id=appointment_id and performer_id=actor and status='confirmed' and starts_at>now()
    returning id into result;
    if not found then raise insufficient_privilege; end if;
  end if;
  return result;
end $$;
revoke all on function public.booking_contacts(), public.save_performer_booking(uuid,uuid,text,text,text,timestamptz,integer,numeric,text,numeric) from public,anon;
grant execute on function public.booking_contacts(), public.save_performer_booking(uuid,uuid,text,text,text,timestamptz,integer,numeric,text,numeric) to authenticated;
create or replace function public.my_service_bookings(as_performer boolean, history boolean default false, page_no integer default 0)
returns jsonb language sql stable security invoker set search_path='' as $$
 with mine as (
   select *, starts_at>now() and status in ('pending','confirmed') as upcoming
   from public.service_bookings
   where case when as_performer then performer_id else client_id end=auth.uid()
 ), items as (
   select id, listing_id, service_title, performer_name, client_name, starts_at, duration_minutes, amount, currency, price_eur, price_unit, manual, client_id is not null as linked,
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
commit;
