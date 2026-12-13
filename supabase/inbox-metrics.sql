begin;
-- Resolve both participants server-side. Creation, message and notification commit together.
create or replace function public.send_listing_message(p_listing_id text, p_text text)
returns text language plpgsql security definer set search_path='' as $$
declare
  sender uuid := auth.uid();
  item public.listings%rowtype;
  room text;
begin
  if sender is null then raise insufficient_privilege; end if;
  if p_text is null or length(trim(p_text)) not between 1 and 4000 then
    raise exception 'invalid_message';
  end if;
  select * into item from public.listings where id=p_listing_id for share;
  if item.owner_id is null then raise exception 'listing_unavailable'; end if;
  if item.owner_id=sender then raise exception 'own_listing'; end if;

  room := 'chat_' || least(sender,item.owner_id)::text || '_' ||
          greatest(sender,item.owner_id)::text || '_' || item.id;
  insert into public.chats(id,owner_id,peer_id,listing_id,initials,name,service,subject,city,tags)
    values(room,sender,item.owner_id,item.id,'АО','Автор объявления',item.title,item.title,item.city,array[item.title])
    on conflict(id) do nothing;
  if not exists(select from public.chats
    where id=room and listing_id=item.id and owner_id=sender and peer_id=item.owner_id)
  then raise exception 'invalid_room'; end if;
  insert into public.messages(chat_id,sender_id,"out",text,read)
    values(room,sender,true,trim(p_text),false);
  return room;
end $$;
revoke all on function public.send_listing_message(text,text) from public,anon;
grant execute on function public.send_listing_message(text,text) to authenticated;

-- Aggregate before PostgREST applies its row limit. All reads use caller RLS.
create or replace function public.my_listing_metrics(zone text)
returns jsonb language sql stable security invoker set search_path='' as $$
 with events as (
   select listing_id,kind,created_at at time zone zone as local_time
   from public.listing_events where owner_id=auth.uid()
 ), per_listing as (
   select listing_id,count(*) filter(where kind='view') as views,
     count(*) filter(where kind='contact') as contacts from events group by listing_id
 ), daily as (
   select (now() at time zone zone)::date-local_time::date as days_ago,
     count(*) filter(where kind='view') as views,
     count(*) filter(where kind='contact') as contacts
   from events where local_time::date >= (now() at time zone zone)::date-13 group by 1
 ), hourly as (
   select extract(hour from local_time)::int as hour,count(*) as views
   from events where kind='view' group by 1
 ), ratings as (
   select rating,count(*) as votes from public.reviews r join public.listings l on l.id=r.listing_id
   where l.owner_id=auth.uid() group by rating
 )
 select jsonb_build_object(
   'totals',coalesce((select jsonb_agg(per_listing) from per_listing),'[]'),
   'days',coalesce((select jsonb_agg(daily) from daily),'[]'),
   'hours',coalesce((select jsonb_agg(hourly) from hourly),'[]'),
   'ratings',coalesce((select jsonb_agg(ratings) from ratings),'[]')
 );
$$;
revoke all on function public.my_listing_metrics(text) from public,anon;
grant execute on function public.my_listing_metrics(text) to authenticated;
commit;
