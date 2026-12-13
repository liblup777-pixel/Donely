begin;
create table if not exists public.verification_requests (
  owner_id uuid primary key references auth.users on delete cascade,
  ticket uuid unique not null default gen_random_uuid(),
  status text not null check (status in ('pending','approved','rejected','needs_info')),
  submitted_at timestamptz,
  decided_at timestamptz,
  reviewer uuid references auth.users on delete set null,
  reason text not null default '',
  response text not null default ''
);
alter table public.verification_requests enable row level security;
revoke all on public.verification_requests from public,anon,authenticated;
-- Legacy requests have no reliable submission time.
insert into public.verification_requests(owner_id,status)
select owner_id,case when bool_or(verified) then 'approved' else 'pending' end
from public.profiles where owner_id is not null and (verification_requested or verified)
group by owner_id on conflict(owner_id) do nothing;

create or replace function public.my_verification()
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('status',status,'reason',reason,'submitted_at',submitted_at)
 from public.verification_requests where owner_id=auth.uid();
$$;

create or replace function public.submit_verification(reply text)
returns void language plpgsql security definer set search_path='' as $$
declare
  actor uuid:=auth.uid();
  answer text:=trim(coalesce(reply,''));
begin
  if actor is null then raise insufficient_privilege; end if;
  if length(answer)>1000 then raise exception 'invalid_reply'; end if;
  perform 1 from public.profiles where owner_id=actor and trim(name)<>'' for update;
  if not found then raise exception 'profile_required'; end if;
  insert into public.verification_requests as r(owner_id,status,submitted_at,response)
    values(actor,'pending',now(),answer)
    on conflict(owner_id) do update set status='pending',ticket=gen_random_uuid(),
      submitted_at=now(),response=answer,decided_at=null,reviewer=null
    where r.status in ('rejected','needs_info');
  if not found then raise exception 'already_submitted'; end if;
  update public.profiles set verification_requested=true where owner_id=actor;
  insert into public.notifications(owner_id,kind,title,body,from_name)
    select user_id,'system','Новая заявка на проверку','Откройте раздел «Верификация» в кабинете разработчика.','Donely'
    from public.developer_access;
end $$;
create or replace function public.request_verification()
returns void language sql security invoker set search_path='' as $$
 select public.submit_verification('');
$$;

create or replace function public.pending_verifications()
returns integer language plpgsql stable security definer set search_path='' as $$
begin
  if not public.is_developer() then raise insufficient_privilege; end if;
  return (select count(*)::integer from public.verification_requests where status='pending');
end $$;
revoke all on function public.pending_verifications() from public,anon;
grant execute on function public.pending_verifications() to authenticated;

create or replace function public.verification_queue()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if not public.is_developer() then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('ticket',r.ticket,'status',r.status,
    'submitted_at',r.submitted_at,'decided_at',r.decided_at,'name',
    (select name from public.profiles p where p.owner_id=r.owner_id and trim(name)<>''
      order by (role='performer') desc,updated_at desc limit 1))
    order by r.submitted_at desc nulls last) from public.verification_requests r),'[]');
end $$;

create or replace function public.verification_case(case_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if not public.is_developer() then raise insufficient_privilege; end if;
  return (select jsonb_build_object('status',r.status,'email',u.email,'reason',r.reason,'response',r.response,
    'profiles',coalesce((select jsonb_agg(jsonb_build_object('role',p.role,'name',p.name,'photo',p.photos[1],
      'phone',p.phone,'city',p.city,'headline',p.headline,'about',p.about) order by p.role)
      from public.profiles p where p.owner_id=r.owner_id),'[]'),
    'listings',coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',title) order by created_at desc)
      from public.listings where owner_id=r.owner_id),'[]'),
    'reviews',coalesce((select jsonb_agg(jsonb_build_object('title',l.title,'body',v.body,'rating',v.rating)
      order by v.created_at desc) from public.reviews v join public.listings l on v.listing_id=l.id
      where l.owner_id=r.owner_id),'[]'))
    from public.verification_requests r join auth.users u on u.id=r.owner_id where r.ticket=case_id);
end $$;

create or replace function public.review_verification(case_id uuid,decision text,note text)
returns void language plpgsql security definer set search_path='' as $$
declare
  applicant uuid;
  explanation text:=trim(coalesce(note,''));
  subject text;
begin
  if not public.is_developer() then raise insufficient_privilege; end if;
  if decision is null or decision not in ('approved','rejected','needs_info') or length(explanation)>1000
    or (decision<>'approved' and explanation !~ '[^[:space:]]') then raise exception 'invalid_decision'; end if;
  select owner_id into applicant from public.verification_requests where ticket=case_id and status='pending';
  if applicant is null then raise exception 'stale_request'; end if;
  perform 1 from public.profiles where owner_id=applicant for update;
  if not found then raise exception 'profile_required'; end if;
  update public.verification_requests set status=decision,reason=explanation,decided_at=now(),reviewer=auth.uid()
    where ticket=case_id and status='pending';
  if not found then raise exception 'stale_request'; end if;
  update public.profiles set verified=(decision='approved'),verification_requested=false where owner_id=applicant;
  subject:=case decision when 'approved' then 'Профиль проверен'
    when 'rejected' then 'Заявка на проверку отклонена' else 'Нужны дополнительные данные' end;
  insert into public.notifications(owner_id,kind,title,body,from_name)
    values(applicant,'system',subject,case when decision='approved' then 'В профиле появилась отметка «Проверен».'
      else explanation||' Откройте «Проверку профиля» в личном кабинете.' end,'Donely');
end $$;

-- Pending decisions must refer to the current identity. Changing a verified
-- name or phone requires a new manual check.
create or replace function public.verification_identity_change()
returns trigger language plpgsql security definer set search_path='' as $$
declare state text;
begin
  if tg_op='UPDATE' and (new.name,new.phone,new.role,new.owner_id) is not distinct from
     (old.name,old.phone,old.role,old.owner_id) then return null; end if;
  update public.verification_requests set ticket=gen_random_uuid(),
    reason=case when status='approved' then 'Данные профиля изменились. Отправьте профиль на повторную проверку.' else reason end,
    status=case when status='approved' then 'needs_info' else status end
    where owner_id=coalesce(new.owner_id,old.owner_id) and status in ('pending','approved')
    returning status into state;
  if state='needs_info' then
    update public.profiles set verified=false where owner_id=coalesce(new.owner_id,old.owner_id) and verified;
  end if;
  return null;
end $$;
drop trigger if exists verification_identity_change on public.profiles;
create trigger verification_identity_change after insert or delete or update of name,phone,role,owner_id
  on public.profiles for each row execute function public.verification_identity_change();

revoke all on function public.verification_identity_change(),public.submit_verification(text),public.request_verification(),
  public.my_verification(),public.verification_queue(),public.verification_case(uuid),
  public.review_verification(uuid,text,text) from public,anon;
grant execute on function public.submit_verification(text),public.request_verification(),
  public.my_verification(),public.verification_queue(),public.verification_case(uuid),
  public.review_verification(uuid,text,text) to authenticated;

-- Public badge data is bound to an existing listing. Never return private profile fields.
create or replace function public.verified_author(listing text)
returns text language sql stable security definer set search_path='' as $$
  select p.name from public.listings l join public.profiles p on p.owner_id=l.owner_id
  where l.id=listing and p.verified and trim(p.name)<>''
  order by (p.role='performer') desc,p.updated_at desc limit 1;
$$;
create or replace function public.listing_cards(filters jsonb,cursor_at timestamptz default null,cursor_id text default null)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare page jsonb:=public.feed_page(filters,cursor_at,cursor_id);
begin
  return jsonb_set(page,'{rows}',coalesce((select jsonb_agg(item||jsonb_build_object(
    'verified_author',public.verified_author(item->>'id')) order by ord)
    from jsonb_array_elements(page->'rows') with ordinality as x(item,ord)),'[]'));
end $$;
grant execute on function public.verified_author(text),public.listing_cards(jsonb,timestamptz,text) to anon,authenticated;
commit;
