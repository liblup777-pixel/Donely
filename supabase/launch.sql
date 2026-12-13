begin;
alter table public.messages add column if not exists attachment jsonb;
revoke update,delete on public.chats,public.messages from public,anon,authenticated;
grant update(updated_at,status,unread) on public.chats to authenticated;
grant update(read) on public.messages to authenticated;
drop policy if exists "messages parties" on public.messages;
drop policy if exists message_view on public.messages;
drop policy if exists message_send on public.messages;
drop policy if exists message_receipt on public.messages;
create policy message_view on public.messages for select to authenticated
 using (exists(select from public.chats where id=chat_id));
create policy message_send on public.messages for insert to authenticated
 with check (sender_id=auth.uid() and not read and exists(select from public.chats where id=chat_id));
create policy message_receipt on public.messages for update to authenticated
 using (sender_id<>auth.uid() and not read and exists(select from public.chats where id=chat_id))
 with check (read and sender_id<>auth.uid() and exists(select from public.chats where id=chat_id));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('chat-attachments','chat-attachments',false,10485760,array['image/jpeg','image/webp','image/png','application/pdf','text/plain'])
 on conflict(id) do nothing;
drop policy if exists chat_upload on storage.objects;
drop policy if exists chat_download on storage.objects;
drop policy if exists chat_cleanup on storage.objects;
create policy chat_upload on storage.objects for insert to authenticated with check (
 bucket_id='chat-attachments' and split_part(name,'/',2)=auth.uid()::text
 and exists(select from public.chats c where c.id=split_part(objects.name,'/',1)));
create policy chat_download on storage.objects for select to authenticated using (
 bucket_id='chat-attachments' and exists(select from public.chats c where c.id=split_part(objects.name,'/',1)));
create policy chat_cleanup on storage.objects for delete to authenticated using (
 bucket_id='chat-attachments' and owner_id=auth.uid()::text
 and not exists(select from public.messages m where m.attachment->>'path'=objects.name));
create or replace function public.check_chat_file() returns trigger language plpgsql set search_path='' as $$
begin
 if new.attachment is not null and not exists(
   select from storage.objects where bucket_id='chat-attachments' and name=new.attachment->>'path'
   and split_part(name,'/',1)=new.chat_id and split_part(name,'/',2)=new.sender_id::text
   and length(new.attachment->>'name') between 1 and 200
 ) then raise exception 'Invalid attachment'; end if;
 return new;
end $$;
create or replace trigger check_chat_file before insert on public.messages for each row execute function public.check_chat_file();

-- Profile edits must not be able to grant a verification badge.
revoke insert,update on public.profiles from public,anon,authenticated;
grant insert(slug,owner_id,role,name,headline,city,about,phone,photos,registered_at,updated_at),
 update(slug,owner_id,role,name,headline,city,about,phone,photos,registered_at,updated_at)
 on public.profiles to authenticated;
drop policy if exists "reports insert" on public.reports;
create policy "reports insert" on public.reports for insert to anon,authenticated
 with check(reporter_id is not distinct from auth.uid());
create or replace function public.request_verification() returns void language plpgsql security definer set search_path='' as $$
begin
 update public.profiles set verification_requested=true where owner_id=auth.uid();
 if not found then raise exception 'profile_required'; end if;
end $$;
revoke all on function public.request_verification() from public,anon;
grant execute on function public.request_verification() to authenticated;

create table if not exists public.favorites (
 owner_id uuid default auth.uid() references auth.users on delete cascade,
 listing_id text references public.listings on delete cascade,
 created_at timestamptz not null default now(), primary key(owner_id,listing_id));
alter table public.favorites enable row level security;
drop policy if exists own_saved on public.favorites;
create policy own_saved on public.favorites to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table if not exists public.reviews (
 listing_id text references public.listings on delete cascade,
 author_id uuid default auth.uid() references auth.users on delete cascade,
 rating smallint not null check(rating between 1 and 5),
 body text not null check(length(trim(body)) between 2 and 1000),
 created_at timestamptz not null default now(), primary key(listing_id,author_id));
alter table public.reviews enable row level security;
drop policy if exists review_read on public.reviews;
drop policy if exists review_write on public.reviews;
create policy review_read on public.reviews for select using(true);
create policy review_write on public.reviews to authenticated using(author_id=auth.uid())
 with check(author_id=auth.uid() and exists(select from public.listings where id=listing_id and owner_id<>auth.uid()));
revoke all on public.reviews,public.favorites from public,anon,authenticated;
grant select on public.reviews to anon,authenticated;
grant select,insert,delete on public.favorites to authenticated;
grant insert(listing_id,rating,body),update(listing_id,rating,body),delete on public.reviews to authenticated;

create table if not exists public.daily_activity(day date,event text,total bigint not null,primary key(day,event));
alter table public.daily_activity enable row level security;
revoke all on public.daily_activity from public,anon,authenticated;
create or replace function public.count_activity(action text) returns void language sql security definer set search_path='' as $$
 insert into public.daily_activity select current_date,action,1 where action in
 ('visit','search','goods','estate','auto','chats','cabinet','share','favorite','review')
 on conflict(day,event) do update set total=public.daily_activity.total+1;
$$;
grant execute on function public.count_activity(text) to anon,authenticated;
commit;
