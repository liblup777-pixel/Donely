begin;
create extension if not exists pg_cron;
create schema if not exists donely_private;
revoke all on schema donely_private from public,anon,authenticated;
create table if not exists donely_private.snapshots (
 day date, relation_name text, rows jsonb not null, primary key(day, relation_name)
);
revoke all on donely_private.snapshots from public,anon,authenticated;
create or replace function donely_private.snapshot() returns void language plpgsql set search_path='' as $$
declare rel text;
begin
 foreach rel in array array['profiles','listings','chats','messages','reviews','favorites','reports','notifications','daily_activity','listing_events'] loop
  execute format('insert into donely_private.snapshots select current_date, %L, coalesce(jsonb_agg(t),''[]''::jsonb) from public.%I t on conflict do nothing',rel,rel);
 end loop;
 delete from donely_private.snapshots where day < current_date-6;
end $$;
revoke all on function donely_private.snapshot() from public,anon,authenticated;
select cron.schedule('donely-daily-snapshot','15 2 * * *','select donely_private.snapshot()');
select donely_private.snapshot();
commit;
