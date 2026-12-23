-- Additional organizer workspace modules, isolated from legacy tables.
alter table public.vxi_events add column venue_map_url text not null default '' check(venue_map_url='' or (venue_map_url ~ '^https://' and length(venue_map_url)<=1500));
alter table public.vxi_events add column dress_code text not null default '' check(length(dress_code)<=300);
alter table public.vxi_events add column allow_guest_gallery boolean not null default false;
alter table public.vxi_events add column allow_rsvp_changes boolean not null default true;

create table public.vxi_tables(
 id uuid primary key default gen_random_uuid(), event_id uuid not null references public.vxi_events(id) on delete cascade,
 name text not null check(length(btrim(name)) between 1 and 100), capacity integer not null check(capacity between 1 and 100), unique(event_id,name),unique(event_id,id)
);
alter table public.vxi_guests add column seat_table_id uuid;
alter table public.vxi_guests add constraint vxi_table_same_event foreign key(event_id,seat_table_id) references public.vxi_tables(event_id,id) on delete set null(seat_table_id);
alter table public.vxi_guests add column checked_in_at timestamptz;
create table public.vxi_tasks(
 id uuid primary key default gen_random_uuid(), event_id uuid not null references public.vxi_events(id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 160), due_date date, done boolean not null default false, created_at timestamptz not null default now()
);
create table public.vxi_media(
 id uuid primary key default gen_random_uuid(),event_id uuid not null references public.vxi_events(id) on delete cascade,
 guest_id uuid references public.vxi_guests(id) on delete set null,
 kind text not null check(kind in ('photo','video','music')),title text not null check(length(btrim(title)) between 1 and 160),
 url text not null check(url ~ '^https://' and length(url)<=1500),approved boolean not null default false,created_at timestamptz not null default now()
);
create table public.vxi_activity(
 id bigint generated always as identity primary key,event_id uuid not null references public.vxi_events(id) on delete cascade,
 action text not null,detail text not null default '',created_at timestamptz not null default now()
);
create index vxi_tables_event_idx on public.vxi_tables(event_id);
create index vxi_tasks_event_idx on public.vxi_tasks(event_id);
create index vxi_media_event_idx on public.vxi_media(event_id,approved);
create index vxi_activity_event_idx on public.vxi_activity(event_id,created_at desc);
alter table public.vxi_tables enable row level security;alter table public.vxi_tasks enable row level security;alter table public.vxi_media enable row level security;alter table public.vxi_activity enable row level security;
revoke all on public.vxi_tables,public.vxi_tasks,public.vxi_media,public.vxi_activity from public,anon,authenticated;
grant select,insert,update,delete on public.vxi_tables,public.vxi_tasks,public.vxi_media to authenticated;
grant select on public.vxi_activity to authenticated;
create policy vxi_admin_tables on public.vxi_tables for all to authenticated using ((select invite_private.is_admin())) with check ((select invite_private.is_admin()));
create policy vxi_admin_tasks on public.vxi_tasks for all to authenticated using ((select invite_private.is_admin())) with check ((select invite_private.is_admin()));
create policy vxi_admin_media on public.vxi_media for all to authenticated using ((select invite_private.is_admin())) with check ((select invite_private.is_admin()));
create policy vxi_admin_activity on public.vxi_activity for select to authenticated using ((select invite_private.is_admin()));

create function invite_private.record_guest_activity() returns trigger language plpgsql security definer set search_path='' as $$
begin
if tg_op='INSERT' then insert into public.vxi_activity(event_id,action,detail) values(new.event_id,'Guest added',new.name);
elsif tg_op='UPDATE' then
 if old.rsvp_status is distinct from new.rsvp_status or old.attending_count is distinct from new.attending_count then insert into public.vxi_activity(event_id,action,detail) values(new.event_id,'RSVP updated',new.name||' · '||new.rsvp_status||' ('||new.attending_count||')');
 elsif old.checked_in_at is distinct from new.checked_in_at then insert into public.vxi_activity(event_id,action,detail) values(new.event_id,case when new.checked_in_at is null then 'Check-in cleared' else 'Guest checked in' end,new.name);
 end if;
end if;return new;
end $$;
revoke all on function invite_private.record_guest_activity() from public,anon,authenticated;
create trigger vxi_guest_activity after insert or update on public.vxi_guests for each row execute function invite_private.record_guest_activity();

create or replace function invite_private.guest_read(p_token uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
 select jsonb_build_object(
 'guest_name',g.name,'personal_message',g.personal_message,'party_limit',g.party_limit,
 'rsvp_status',g.rsvp_status,'attending_count',g.attending_count,'reply_note',g.reply_note,
 'event_title',e.title,'event_type',e.event_type,'host_names',e.host_names,'template',e.template,
 'event_date',e.event_date,'event_time',e.event_time,'timezone',e.timezone,'venue',e.venue,
 'venue_map_url',e.venue_map_url,'dress_code',e.dress_code,'invitation_note',e.invitation_note,
 'rsvp_deadline',e.rsvp_deadline,'allow_guest_gallery',e.allow_guest_gallery,
 'rsvp_open',(e.rsvp_deadline is null or timezone(e.timezone,now())::date<=e.rsvp_deadline) and (e.allow_rsvp_changes or g.rsvp_status='pending'),
 'table_name',t.name,'media',coalesce((select jsonb_agg(jsonb_build_object('kind',m.kind,'title',m.title,'url',m.url) order by m.created_at) from public.vxi_media m where m.event_id=e.id and m.approved),'[]'::jsonb)
 ) from public.vxi_guests g join public.vxi_events e on e.id=g.event_id left join public.vxi_tables t on t.id=g.seat_table_id
 where g.token=p_token and e.is_published
$$;
create or replace function invite_private.guest_reply(p_token uuid,p_status text,p_count integer,p_note text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare g public.vxi_guests%rowtype;e public.vxi_events%rowtype;
begin
 select x.* into g from public.vxi_guests x where x.token=p_token for update;
 if not found then raise exception 'Invitation not available';end if;
 select x.* into e from public.vxi_events x where x.id=g.event_id;
 if not found or not e.is_published then raise exception 'Invitation not available';end if;
 if (e.rsvp_deadline is not null and timezone(e.timezone,now())::date>e.rsvp_deadline) or (not e.allow_rsvp_changes and g.rsvp_status<>'pending') then raise exception 'RSVP is closed';end if;
 if p_status is null or p_status not in ('attending','declined') or p_count is null or (p_status='attending' and (p_count<1 or p_count>g.party_limit)) or (p_status='declined' and p_count<>0) or length(coalesce(p_note,''))>1000 then raise exception 'Invalid RSVP';end if;
 update public.vxi_guests set rsvp_status=p_status,attending_count=p_count,reply_note=coalesce(p_note,''),responded_at=now() where id=g.id;
 return invite_private.guest_read(p_token);
end $$;
create function invite_private.submit_photo(p_token uuid,p_title text,p_url text) returns boolean
language plpgsql security definer set search_path='' as $$
declare g public.vxi_guests%rowtype;e public.vxi_events%rowtype;
begin
 select x.* into g from public.vxi_guests x where x.token=p_token for update;
 if not found then raise exception 'Invitation not available';end if;
 select x.* into e from public.vxi_events x where x.id=g.event_id;
 if not found or not e.is_published or not e.allow_guest_gallery then raise exception 'Guest gallery is not open';end if;
 if (select count(*) from public.vxi_media m where m.guest_id=g.id)>=5 then raise exception 'Submission limit reached';end if;
 if p_url is null or p_url !~ '^https://' or length(p_url)>1500 or p_title is null or length(btrim(p_title)) not between 1 and 160 then raise exception 'Invalid photo link';end if;
 insert into public.vxi_media(event_id,guest_id,kind,title,url,approved) values(e.id,g.id,'photo',p_title,p_url,false);
 insert into public.vxi_activity(event_id,action,detail) values(e.id,'Gallery submission',g.name);return true;
end $$;
revoke all on function invite_private.submit_photo(uuid,text,text) from public,anon,authenticated;
grant execute on function invite_private.submit_photo(uuid,text,text) to anon,authenticated;
create function public.vxi_guest_submit_photo(p_token uuid,p_title text,p_url text) returns boolean language sql security invoker set search_path='' as $$ select invite_private.submit_photo(p_token,p_title,p_url); $$;
revoke all on function public.vxi_guest_submit_photo(uuid,text,text) from public,anon,authenticated;
grant execute on function public.vxi_guest_submit_photo(uuid,text,text) to anon,authenticated;

