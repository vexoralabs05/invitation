-- Vexora Invitations: initial hardened multi-tenant schema
begin;

create extension if not exists pgcrypto with schema extensions;

create type public.account_role as enum ('super_admin','customer');
create type public.event_kind as enum ('wedding','birthday');
create type public.event_state as enum ('draft','published','archived');
create type public.template_kind as enum ('wedding','birthday','both');
create type public.template_tier as enum ('free','premium');
create type public.sub_event_kind as enum ('ceremony','reception','homecoming','party','custom');
create type public.rsvp_state as enum ('pending','accepted','declined');
create type public.transaction_kind as enum ('expense','income');
create type public.transaction_state as enum ('planned','deposit_paid','partially_paid','paid','overdue');

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '',
 email text not null unique,
 role public.account_role not null default 'customer',
 created_at timestamptz not null default now()
);

create table public.admin_customer_assignments (
 id uuid primary key default gen_random_uuid(),
 admin_id uuid not null references public.profiles(id) on delete cascade,
 customer_id uuid not null references public.profiles(id) on delete cascade,
 assigned_at timestamptz not null default now(),
 unique(admin_id,customer_id),
 check(admin_id <> customer_id)
);

create table public.admin_permissions (
 id uuid primary key default gen_random_uuid(),
 admin_id uuid not null references public.profiles(id) on delete cascade,
 permission_key text not null check(permission_key in
 ('manage_templates','view_assigned_customers','manage_events','view_audit_logs')),
 granted_by uuid references public.profiles(id) on delete set null,
 granted_at timestamptz not null default now(),
 unique(admin_id,permission_key)
);

create table public.audit_logs (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references public.profiles(id) on delete set null,
 action text not null,
 entity_type text not null,
 entity_id uuid,
 metadata jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);

create table public.templates (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 name text not null,
 event_type public.template_kind not null,
 tier public.template_tier not null default 'free',
 schema_version integer not null default 1 check(schema_version > 0),
 preview_image_url text,
 default_theme_tokens jsonb not null default '{}'::jsonb,
 section_manifest jsonb not null default '[]'::jsonb,
 is_active boolean not null default true,
 created_at timestamptz not null default now()
);

create table public.events (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.profiles(id) on delete cascade,
 template_id uuid not null references public.templates(id) on delete restrict,
 event_type public.event_kind not null,
 slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 title text not null,
 primary_date timestamptz not null,
 rsvp_deadline timestamptz,
 timezone text not null default 'Asia/Colombo',
 currency char(3) not null default 'LKR',
 status public.event_state not null default 'draft',
 customization_config jsonb not null default '{}'::jsonb,
 protection_enabled boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table public.sub_events (
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null references public.events(id) on delete cascade,
 name text not null,
 category public.sub_event_kind not null default 'custom',
 start_at timestamptz not null,
 end_at timestamptz,
 venue_name text,
 venue_address text,
 map_url text,
 dress_code text,
 per_head_cost numeric(12,2) not null default 0 check(per_head_cost >= 0),
 sort_order integer not null default 0,
 check(end_at is null or end_at >= start_at)
);

create table public.guests (
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null references public.events(id) on delete cascade,
 full_name text not null,
 display_greeting text,
 phone text,
 email text,
 group_tag text,
 invite_token text not null unique default translate(encode(extensions.gen_random_bytes(24),'base64'),'+/=','-_~'),
 invite_sent_at timestamptz,
 first_opened_at timestamptz,
 open_count integer not null default 0 check(open_count >= 0),
 created_at timestamptz not null default now(),
 check(length(invite_token) >= 24)
);

create table public.guest_sub_events (
 id uuid primary key default gen_random_uuid(),
 guest_id uuid not null references public.guests(id) on delete cascade,
 sub_event_id uuid not null references public.sub_events(id) on delete cascade,
 max_seats integer not null default 1 check(max_seats >= 1),
 rsvp_status public.rsvp_state not null default 'pending',
 accepted_headcount integer not null default 0 check(accepted_headcount >= 0),
 adults_count integer not null default 0 check(adults_count >= 0),
 children_count integer not null default 0 check(children_count >= 0),
 meal_preference text,
 dietary_note text,
 guest_message text,
 responded_at timestamptz,
 unique(guest_id,sub_event_id),
 check(accepted_headcount <= max_seats),
 check(rsvp_status <> 'accepted' or adults_count + children_count = accepted_headcount),
 check(rsvp_status <> 'declined' or (accepted_headcount=0 and adults_count=0 and children_count=0))
);

create table public.budget_categories (
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null references public.events(id) on delete cascade,
 name text not null,
 allocated_amount numeric(14,2) not null default 0 check(allocated_amount >= 0),
 sort_order integer not null default 0
);

create table public.transactions (
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null references public.events(id) on delete cascade,
 category_id uuid references public.budget_categories(id) on delete set null,
 type public.transaction_kind not null,
 title text not null,
 vendor_name text,
 total_amount numeric(14,2) not null check(total_amount >= 0),
 paid_amount numeric(14,2) not null default 0 check(paid_amount >= 0 and paid_amount <= total_amount),
 status public.transaction_state not null default 'planned',
 due_date date,
 paid_at timestamptz,
 receipt_path text,
 notes text,
 created_at timestamptz not null default now()
);

create index events_owner_idx on public.events(owner_id);
create index sub_events_event_idx on public.sub_events(event_id);
create index guests_event_idx on public.guests(event_id);
create index guests_invite_token_idx on public.guests(invite_token);
create index guest_sub_events_sub_status_idx on public.guest_sub_events(sub_event_id,rsvp_status);
create index budget_categories_event_idx on public.budget_categories(event_id);
create index transactions_event_type_idx on public.transactions(event_id,type);
create index transactions_category_idx on public.transactions(category_id);
create index assignments_customer_idx on public.admin_customer_assignments(customer_id);
create index audit_logs_actor_created_idx on public.audit_logs(actor_id,created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path=public,pg_temp as $$
begin new.updated_at=now(); return new; end $$;
create trigger events_set_updated_at before update on public.events
for each row execute function public.set_updated_at();

-- Authorization helpers deliberately expose booleans only, never profile rows.
create or replace function public.is_admin()
returns boolean language sql stable security definer
set search_path=public,pg_temp as $$
 select exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='super_admin')
$$;
revoke all on function public.is_admin() from public,anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.has_admin_permission(p_permission text)
returns boolean language sql stable security definer
set search_path=public,pg_temp as $$
 select public.is_admin() or exists(
  select 1 from public.admin_permissions ap
  where ap.admin_id=(select auth.uid()) and ap.permission_key=p_permission
 )
$$;
revoke all on function public.has_admin_permission(text) from public,anon;
grant execute on function public.has_admin_permission(text) to authenticated;

create or replace function public.can_access_customer(p_customer uuid,p_permission text default 'view_assigned_customers')
returns boolean language sql stable security definer
set search_path=public,pg_temp as $$
 select public.is_admin() or exists(
  select 1 from public.admin_customer_assignments a
  join public.admin_permissions p on p.admin_id=a.admin_id
  where a.admin_id=(select auth.uid()) and a.customer_id=p_customer
    and p.permission_key=p_permission
 )
$$;
revoke all on function public.can_access_customer(uuid,text) from public,anon;
grant execute on function public.can_access_customer(uuid,text) to authenticated;

create or replace function public.owns_event(p_event uuid)
returns boolean language sql stable security definer
set search_path=public,pg_temp as $$
 select exists(select 1 from public.events e where e.id=p_event and
 (e.owner_id=(select auth.uid()) or public.can_access_customer(e.owner_id,'manage_events')))
$$;
revoke all on function public.owns_event(uuid) from public,anon;
grant execute on function public.owns_event(uuid) to authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path=public,pg_temp as $$
begin
 insert into public.profiles(id,full_name,email)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),lower(new.email))
 on conflict(id) do update set email=excluded.email;
 return new;
end $$;
revoke all on function public.handle_new_user() from public,anon,authenticated;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- RLS enabled on every public table.
alter table public.profiles enable row level security;
alter table public.admin_customer_assignments enable row level security;
alter table public.admin_permissions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.templates enable row level security;
alter table public.events enable row level security;
alter table public.sub_events enable row level security;
alter table public.guests enable row level security;
alter table public.guest_sub_events enable row level security;
alter table public.budget_categories enable row level security;
alter table public.transactions enable row level security;

-- No anon access to private tables. Authenticated policies are owner/admin scoped.
create policy profiles_read_self_or_admin on public.profiles for select to authenticated
using(id=(select auth.uid()) or public.can_access_customer(id,'view_assigned_customers'));
create policy profiles_update_self on public.profiles for update to authenticated
using(id=(select auth.uid())) with check(id=(select auth.uid()));

create policy assignments_admin_read on public.admin_customer_assignments for select to authenticated
using(public.is_admin() or admin_id=(select auth.uid()));
create policy assignments_super_admin_all on public.admin_customer_assignments for all to authenticated
using(public.is_admin()) with check(public.is_admin());

create policy permissions_admin_read on public.admin_permissions for select to authenticated
using(public.is_admin() or admin_id=(select auth.uid()));
create policy permissions_super_admin_all on public.admin_permissions for all to authenticated
using(public.is_admin()) with check(public.is_admin());

create policy audit_super_admin_read on public.audit_logs for select to authenticated
using(public.has_admin_permission('view_audit_logs'));
create policy audit_super_admin_insert on public.audit_logs for insert to authenticated
with check(public.is_admin() and (actor_id is null or actor_id=(select auth.uid())));

create policy templates_public_active_read on public.templates for select to anon,authenticated using(is_active);
create policy templates_admin_manage on public.templates for all to authenticated
using(public.has_admin_permission('manage_templates')) with check(public.has_admin_permission('manage_templates'));

create policy events_owner_select on public.events for select to authenticated
using(owner_id=(select auth.uid()) or public.can_access_customer(owner_id,'view_assigned_customers'));
create policy events_owner_insert on public.events for insert to authenticated
with check(owner_id=(select auth.uid()));
create policy events_owner_update on public.events for update to authenticated
using(owner_id=(select auth.uid()) or public.can_access_customer(owner_id,'manage_events'))
with check(owner_id=(select auth.uid()) or public.can_access_customer(owner_id,'manage_events'));
create policy events_owner_delete on public.events for delete to authenticated
using(owner_id=(select auth.uid()) or public.can_access_customer(owner_id,'manage_events'));

create policy sub_events_access on public.sub_events for all to authenticated
using(public.owns_event(event_id)) with check(public.owns_event(event_id));
create policy guests_access on public.guests for all to authenticated
using(public.owns_event(event_id)) with check(public.owns_event(event_id));
create policy guest_sub_events_access on public.guest_sub_events for all to authenticated
using(exists(select 1 from public.guests g where g.id=guest_id and public.owns_event(g.event_id)))
with check(exists(select 1 from public.guests g where g.id=guest_id and public.owns_event(g.event_id)));
create policy budget_categories_access on public.budget_categories for all to authenticated
using(public.owns_event(event_id)) with check(public.owns_event(event_id));
create policy transactions_access on public.transactions for all to authenticated
using(public.owns_event(event_id)) with check(public.owns_event(event_id));

-- Explicit table privileges: anon gets only active template SELECT via RLS.
revoke all on public.profiles,public.admin_customer_assignments,public.admin_permissions,
 public.audit_logs,public.events,public.sub_events,public.guests,public.guest_sub_events,
 public.budget_categories,public.transactions from anon;
revoke all on public.templates from anon;
grant select on public.templates to anon,authenticated;
grant insert,update,delete on public.templates to authenticated;

grant select on public.profiles,public.admin_customer_assignments,public.admin_permissions,
 public.audit_logs,public.events,public.sub_events,public.guests,public.guest_sub_events,
 public.budget_categories,public.transactions to authenticated;
grant insert,delete on public.admin_customer_assignments,public.admin_permissions to authenticated;
grant insert on public.audit_logs to authenticated;
grant insert,update,delete on public.events,public.sub_events,public.guests,
 public.guest_sub_events,public.budget_categories,public.transactions to authenticated;
grant update(full_name) on public.profiles to authenticated;
revoke update on public.profiles from authenticated;

-- RPCs: public guest traffic never receives table-level access.
create or replace function public.get_invitation_by_token(
 p_event_slug text,p_token text,p_skip_tracking boolean default false
) returns jsonb language plpgsql security definer
set search_path=public,pg_temp as $$
declare v_event public.events%rowtype; v_guest public.guests%rowtype; v_result jsonb;
begin
 select e.* into v_event from public.events e
 where e.slug=p_event_slug and e.status='published';
 if not found then raise exception 'Invitation not found or not published' using errcode='P0002'; end if;
 select g.* into v_guest from public.guests g
 where g.event_id=v_event.id and g.invite_token=p_token;
 if not found then raise exception 'Invitation not found' using errcode='P0002'; end if;
 if not p_skip_tracking then
  update public.guests set first_opened_at=coalesce(first_opened_at,now()),open_count=open_count+1
  where id=v_guest.id returning * into v_guest;
 end if;
 select jsonb_build_object(
  'event',jsonb_build_object('id',v_event.id,'slug',v_event.slug,'title',v_event.title,
   'event_type',v_event.event_type,'primary_date',v_event.primary_date,'rsvp_deadline',v_event.rsvp_deadline,
   'timezone',v_event.timezone,'currency',v_event.currency,'customization_config',v_event.customization_config,
   'protection_enabled',v_event.protection_enabled),
  'template_slug',t.slug,
  'guest',jsonb_build_object('id',v_guest.id,'full_name',v_guest.full_name,
   'display_greeting',coalesce(v_guest.display_greeting,v_guest.full_name)),
  'sub_events',coalesce((select jsonb_agg(jsonb_build_object(
   'id',s.id,'name',s.name,'category',s.category,'start_at',s.start_at,'end_at',s.end_at,
   'venue_name',s.venue_name,'venue_address',s.venue_address,'map_url',s.map_url,
   'dress_code',s.dress_code,'max_seats',gse.max_seats,'rsvp_status',gse.rsvp_status,
   'accepted_headcount',gse.accepted_headcount,'adults_count',gse.adults_count,
   'children_count',gse.children_count,'meal_preference',gse.meal_preference,
   'dietary_note',gse.dietary_note,'guest_message',gse.guest_message)
   order by s.sort_order,s.start_at)
   from public.guest_sub_events gse join public.sub_events s on s.id=gse.sub_event_id
   where gse.guest_id=v_guest.id), '[]'::jsonb)
 ) into v_result from public.templates t where t.id=v_event.template_id;
 return v_result;
end $$;
revoke all on function public.get_invitation_by_token(text,text,boolean) from public;
grant execute on function public.get_invitation_by_token(text,text,boolean) to anon,authenticated;

create or replace function public.submit_guest_rsvp(p_token text,p_responses jsonb)
returns jsonb language plpgsql security definer
set search_path=public,pg_temp as $$
declare v_guest public.guests%rowtype; v_event public.events%rowtype; v_item jsonb;
 v_sub_id uuid; v_status public.rsvp_state; v_adults int; v_children int; v_total int;
 v_count int:=0; v_summary jsonb;
begin
 if jsonb_typeof(p_responses)<>'array' then raise exception 'Responses must be an array'; end if;
 select g.* into v_guest from public.guests g where g.invite_token=p_token for update;
 if not found then raise exception 'Invitation not found' using errcode='P0002'; end if;
 select e.* into v_event from public.events e where e.id=v_guest.event_id and e.status='published' for share;
 if not found then raise exception 'Invitation is not published' using errcode='P0002'; end if;
 if v_event.rsvp_deadline is not null and now()>v_event.rsvp_deadline
 and coalesce((v_event.customization_config->'rsvpConfig'->>'allowLateResponses')::boolean,false)=false
 then raise exception 'RSVP deadline has passed' using errcode='22023'; end if;

 for v_item in select value from jsonb_array_elements(p_responses) loop
  v_sub_id:=(v_item->>'sub_event_id')::uuid;
  v_status:=(v_item->>'rsvp_status')::public.rsvp_state;
  v_adults:=greatest(coalesce((v_item->>'adults_count')::int,0),0);
  v_children:=greatest(coalesce((v_item->>'children_count')::int,0),0);
  v_total:=case when v_status='accepted' then v_adults+v_children else 0 end;
  if not exists(select 1 from public.guest_sub_events x where x.guest_id=v_guest.id and x.sub_event_id=v_sub_id) then
   raise exception 'Sub-event is not assigned to this guest' using errcode='22023';
  end if;
  if v_status='accepted' and v_total<1 then raise exception 'Accepted RSVP requires at least one attendee'; end if;
  update public.guest_sub_events set
   rsvp_status=v_status,accepted_headcount=v_total,
   adults_count=case when v_status='accepted' then v_adults else 0 end,
   children_count=case when v_status='accepted' then v_children else 0 end,
   meal_preference=nullif(v_item->>'meal_preference',''),
   dietary_note=nullif(v_item->>'dietary_note',''),
   guest_message=nullif(v_item->>'guest_message',''),
   responded_at=now()
  where guest_id=v_guest.id and sub_event_id=v_sub_id and v_total<=max_seats;
  if not found then raise exception 'Seat limit exceeded or invitation assignment missing' using errcode='22023'; end if;
  v_count:=v_count+1;
 end loop;
 if v_count=0 then raise exception 'At least one RSVP response is required'; end if;
 select jsonb_build_object('guest_id',v_guest.id,'updated_sub_events',v_count,
  'responses',coalesce(jsonb_agg(jsonb_build_object('sub_event_id',sub_event_id,
  'rsvp_status',rsvp_status,'accepted_headcount',accepted_headcount,
  'adults_count',adults_count,'children_count',children_count)), '[]'::jsonb))
 into v_summary from public.guest_sub_events where guest_id=v_guest.id and responded_at is not null;
 return v_summary;
end $$;
revoke all on function public.submit_guest_rsvp(text,jsonb) from public;
grant execute on function public.submit_guest_rsvp(text,jsonb) to anon,authenticated;

create or replace function public.regenerate_guest_token(p_guest_id uuid)
returns text language plpgsql security definer
set search_path=public,pg_temp as $$
declare v_event_id uuid; v_token text;
begin
 select event_id into v_event_id from public.guests where id=p_guest_id;
 if not found or not public.owns_event(v_event_id) then raise exception 'Not authorized' using errcode='42501'; end if;
 v_token:=translate(encode(extensions.gen_random_bytes(24),'base64'),'+/=','-_~');
 update public.guests set invite_token=v_token,invite_sent_at=null where id=p_guest_id;
 insert into public.audit_logs(actor_id,action,entity_type,entity_id,metadata)
 values((select auth.uid()),'guest_token_regenerated','guest',p_guest_id,'{"old_token_invalidated":true}');
 return v_token;
end $$;
revoke all on function public.regenerate_guest_token(uuid) from public,anon;
grant execute on function public.regenerate_guest_token(uuid) to authenticated;

-- Storage: public optimized visual assets; private receipts.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values
 ('invitation-assets','invitation-assets',true,10485760,array['image/jpeg','image/png','image/webp']),
 ('expense-receipts','expense-receipts',false,10485760,array['application/pdf','image/jpeg','image/png'])
on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,
 allowed_mime_types=excluded.allowed_mime_types;

create policy invitation_assets_public_read on storage.objects for select to anon,authenticated
using(bucket_id='invitation-assets');
create policy invitation_assets_owner_insert on storage.objects for insert to authenticated
with check(bucket_id='invitation-assets' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy invitation_assets_owner_update on storage.objects for update to authenticated
using(bucket_id='invitation-assets' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check(bucket_id='invitation-assets' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy invitation_assets_owner_delete on storage.objects for delete to authenticated
using(bucket_id='invitation-assets' and (storage.foldername(name))[1]=(select auth.uid())::text);

create policy receipts_owner_read on storage.objects for select to authenticated
using(bucket_id='expense-receipts' and public.owns_event(((storage.foldername(name))[2])::uuid));
create policy receipts_owner_insert on storage.objects for insert to authenticated
with check(bucket_id='expense-receipts' and (storage.foldername(name))[1]=(select auth.uid())::text
 and public.owns_event(((storage.foldername(name))[2])::uuid));
create policy receipts_owner_update on storage.objects for update to authenticated
using(bucket_id='expense-receipts' and (storage.foldername(name))[1]=(select auth.uid())::text
 and public.owns_event(((storage.foldername(name))[2])::uuid))
with check(bucket_id='expense-receipts' and (storage.foldername(name))[1]=(select auth.uid())::text
 and public.owns_event(((storage.foldername(name))[2])::uuid));
create policy receipts_owner_delete on storage.objects for delete to authenticated
using(bucket_id='expense-receipts' and (storage.foldername(name))[1]=(select auth.uid())::text
 and public.owns_event(((storage.foldername(name))[2])::uuid));

commit;

-- Verification queries (run after applying migration)
-- 1) anon must have no private table write privileges or SELECT privileges.
-- select table_name, privilege_type from information_schema.role_table_grants
-- where grantee='anon' and table_schema='public' order by table_name,privilege_type;
-- 2) RLS enabled on all public tables.
-- select tablename,rowsecurity from pg_tables where schemaname='public' and rowsecurity=false;
-- 3) Profile UPDATE must be column-limited to full_name.
-- select table_name,column_name,privilege_type from information_schema.column_privileges
-- where grantee='authenticated' and table_schema='public' and table_name='profiles';
