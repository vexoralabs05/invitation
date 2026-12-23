-- Vexora Invitation v2: additive, independent schema. Old tables are untouched.
create schema if not exists invite_private;
revoke all on schema invite_private from public;
grant usage on schema invite_private to anon, authenticated;

create table public.vxi_admin_emails (
  email text primary key check(email=lower(email))
);
insert into public.vxi_admin_emails(email) values ('vexora05@gmail.com');
alter table public.vxi_admin_emails enable row level security;
revoke all on public.vxi_admin_emails from public, anon, authenticated;

create function invite_private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
 select exists (
   select 1 from auth.users u
   join public.vxi_admin_emails a on lower(u.email)=a.email
   where u.id=auth.uid() and u.email_confirmed_at is not null
 );
$$;
revoke all on function invite_private.is_admin() from public, anon, authenticated;
grant execute on function invite_private.is_admin() to authenticated;

create function public.vxi_admin_check() returns boolean
language sql stable security invoker set search_path = ''
as $$ select invite_private.is_admin(); $$;
revoke all on function public.vxi_admin_check() from public, anon, authenticated;
grant execute on function public.vxi_admin_check() to authenticated;

create table public.vxi_events (
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(btrim(title)) between 1 and 160),
 event_type text not null check(event_type in ('Wedding','Birthday','Event','Meeting')),
 template text not null check(template in ('ivory','botanical','confetti','midnight','agenda')),
 customer_name text not null default '' check(length(customer_name)<=160),
 customer_email text not null default '' check(length(customer_email)<=254),
 customer_phone text not null default '' check(length(customer_phone)<=40),
 host_names text not null default '' check(length(host_names)<=160),
 event_date date not null,
 event_time time,
 timezone text not null default 'Asia/Colombo' check(timezone in ('Asia/Colombo','Asia/Dubai','Europe/London','Europe/Rome','Europe/Moscow','America/New_York','UTC')),
 venue text not null default '' check(length(venue)<=300),
 invitation_note text not null default '' check(length(invitation_note)<=2000),
 rsvp_deadline date,
 currency text not null default 'LKR' check(currency in ('LKR','USD','EUR','GBP','AED','SAR','RUB')),
 target_budget numeric(14,2) not null default 0 check(target_budget>=0),
 fixed_cost numeric(14,2) not null default 0 check(fixed_cost>=0),
 cost_per_guest numeric(14,2) not null default 0 check(cost_per_guest>=0),
 is_published boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.vxi_guests (
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null references public.vxi_events(id) on delete cascade,
 token uuid unique not null default gen_random_uuid(),
 name text not null check(length(btrim(name)) between 1 and 160),
 email text not null default '' check(length(email)<=254),
 phone text not null default '' check(length(phone)<=40),
 personal_message text not null default '' check(length(personal_message)<=1000),
 party_limit integer not null default 1 check(party_limit between 1 and 20),
 rsvp_status text not null default 'pending' check(rsvp_status in ('pending','attending','declined')),
 attending_count integer not null default 0 check(attending_count between 0 and party_limit),
 reply_note text not null default '' check(length(reply_note)<=1000),
 responded_at timestamptz,
 created_at timestamptz not null default now(),
 constraint vxi_guest_count_valid check((rsvp_status='attending' and attending_count>0) or (rsvp_status in ('pending','declined') and attending_count=0))
);
create index vxi_guests_event_idx on public.vxi_guests(event_id);
alter table public.vxi_events enable row level security;
alter table public.vxi_guests enable row level security;
revoke all on public.vxi_events, public.vxi_guests from public, anon, authenticated;
grant select,insert,update,delete on public.vxi_events,public.vxi_guests to authenticated;
create policy vxi_admin_events on public.vxi_events for all to authenticated
 using ((select invite_private.is_admin())) with check ((select invite_private.is_admin()));
create policy vxi_admin_guests on public.vxi_guests for all to authenticated
 using ((select invite_private.is_admin())) with check ((select invite_private.is_admin()));

-- Guest authorization is a high-entropy per-invite bearer token. Only return
-- the specifically invited person's display details; never customer contact,
-- guest contact, other invites, budgets or underlying database identifiers.
create function invite_private.guest_read(p_token uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
 select jsonb_build_object(
 'guest_name',g.name,'personal_message',g.personal_message,
 'party_limit',g.party_limit,'rsvp_status',g.rsvp_status,
 'attending_count',g.attending_count,'reply_note',g.reply_note,
 'event_title',e.title,'event_type',e.event_type,'host_names',e.host_names,
 'template',e.template,'event_date',e.event_date,'event_time',e.event_time,
 'timezone',e.timezone,'venue',e.venue,'invitation_note',e.invitation_note,
 'rsvp_deadline',e.rsvp_deadline,
 'rsvp_open',e.rsvp_deadline is null or timezone(e.timezone,now())::date<=e.rsvp_deadline
 ) from public.vxi_guests g join public.vxi_events e on e.id=g.event_id
 where g.token=p_token and e.is_published
$$;
create function invite_private.guest_reply(p_token uuid,p_status text,p_count integer,p_note text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
 declare v_guest public.vxi_guests%rowtype; v_event public.vxi_events%rowtype;
 begin
   select g.* into v_guest from public.vxi_guests g where g.token=p_token for update;
   if not found then raise exception 'Invitation not available'; end if;
   select e.* into v_event from public.vxi_events e where e.id=v_guest.event_id;
   if not found or not v_event.is_published then raise exception 'Invitation not available'; end if;
   if v_event.rsvp_deadline is not null and timezone(v_event.timezone,now())::date>v_event.rsvp_deadline then raise exception 'RSVP is closed'; end if;
   if p_status is null or p_status not in ('attending','declined') or p_count is null or
      (p_status='attending' and (p_count<1 or p_count>v_guest.party_limit)) or
      (p_status='declined' and p_count<>0) or length(coalesce(p_note,''))>1000 then
     raise exception 'Invalid RSVP';
   end if;
   update public.vxi_guests set rsvp_status=p_status,attending_count=p_count,reply_note=coalesce(p_note,''),responded_at=now() where id=v_guest.id;
   return invite_private.guest_read(p_token);
 end
$$;
revoke all on function invite_private.guest_read(uuid), invite_private.guest_reply(uuid,text,integer,text) from public, anon, authenticated;
grant execute on function invite_private.guest_read(uuid),invite_private.guest_reply(uuid,text,integer,text) to anon,authenticated;
create function public.vxi_guest_get(p_token uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select invite_private.guest_read(p_token); $$;
create function public.vxi_guest_respond(p_token uuid,p_status text,p_count integer,p_note text default '') returns jsonb language sql security invoker set search_path='' as $$ select invite_private.guest_reply(p_token,p_status,p_count,p_note); $$;
revoke all on function public.vxi_guest_get(uuid),public.vxi_guest_respond(uuid,text,integer,text) from public,anon,authenticated;
grant execute on function public.vxi_guest_get(uuid),public.vxi_guest_respond(uuid,text,integer,text) to anon,authenticated;

