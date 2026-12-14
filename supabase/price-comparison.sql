begin;
-- Only public listing fields are read, under the caller's existing RLS policies.
create or replace function public.listing_price_comparison(item_id text, city_names text[])
returns jsonb language sql stable security invoker set search_path='' as $$
 with subject as (
   select * from public.listings where id=item_id and price>0 and trim(city)<>''
 ), matches as (
   select p.price
   from subject s join public.listings p on p.kind=s.kind
     and p.id<>s.id and p.price>0
     and (p.city=s.city or (s.city=any(city_names) and p.city=any(city_names)))
     and (p.deal='rent')=(s.deal='rent')
   where case s.kind
     when 'auto' then
       lower(trim(p.details->>'make'))=nullif(lower(trim(s.details->>'make')),'')
       and lower(trim(p.details->>'model'))=nullif(lower(trim(s.details->>'model')),'')
       and case when p.details->>'year' ~ '^[0-9]{4}$' and s.details->>'year' ~ '^[0-9]{4}$'
         then abs((p.details->>'year')::int-(s.details->>'year')::int)<=2 else false end
     when 'estate' then
       p.details->>'propertyType'=nullif(s.details->>'propertyType','')
       and p.details->>'rooms'=nullif(s.details->>'rooms','')
       and case when p.details->>'area' ~ '^[0-9]{1,9}([.,][0-9]{1,3})?$' and s.details->>'area' ~ '^[0-9]{1,9}([.,][0-9]{1,3})?$'
         then abs(replace(p.details->>'area',',','.')::numeric / nullif(replace(s.details->>'area',',','.')::numeric,0)-1)<=0.25 else false end
     else p.details->>'category'=nullif(s.details->>'category','')
       and p.details->>'unit'=nullif(s.details->>'unit','')
       and exists (
         select from regexp_split_to_table(lower(s.title),'[^[:alnum:]]+') word
         where length(word)>=3 and word not in ('для','или','под','без','при','продам','новый','новая','как','услуги','the','and','for')
           and word=any(regexp_split_to_array(lower(p.title),'[^[:alnum:]]+'))
       )
   end
 )
 select jsonb_build_object('count',count(*),'min',min(price),'avg',avg(price),'max',max(price),
   'price',(select price from subject)) from matches
$$;
revoke all on function public.listing_price_comparison(text,text[]) from public;
grant execute on function public.listing_price_comparison(text,text[]) to anon,authenticated;
commit;
