begin;
-- Reserved fixture city, abort rather than modifying any existing rows.
do $$begin if exists(select from public.listings where city in ('cmp-town','cmp-alias','cmp-other')) then raise exception 'fixture collision';end if;end$$;
insert into public.listings(id,title,city,kind,deal,price,details)
select 'cmp-'||kind||i,'Срочный ремонт','cmp-town',kind,'sell',i*100,
'{"propertyType":"house","rooms":"2","area":"100","make":"BMW","model":"X1","year":"2019","category":"Дом","unit":"час"}'
from unnest(array['auto','estate','goods','service']) kind cross join generate_series(1,8) i;
update public.listings set deal='rent' where id like 'cmp-%5' and city='cmp-town';
update public.listings set details='{}' where id like 'cmp-%6' and city='cmp-town';
update public.listings set city='cmp-other' where id like 'cmp-%7' and city='cmp-town';
update public.listings set price=null where id like 'cmp-%8' and city='cmp-town';
update public.listings set city='cmp-alias' where id like 'cmp-%4' and city='cmp-town';
set local role anon;
do $$declare k text; stats jsonb;
begin
 foreach k in array array['auto','estate','goods','service'] loop
 stats:=public.listing_price_comparison('cmp-'||k||'1',array['cmp-town','cmp-alias']);
 if stats is distinct from '{"price":100,"count":3,"min":200,"avg":300,"max":400}'::jsonb then raise exception 'unexpected comparison % %',k,stats;end if;
 end loop;
end$$;
rollback;
