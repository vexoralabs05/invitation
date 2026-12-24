-- Preserve existing links, invitations and customer data.
-- Anonymous visitors can read listed templates only. Avoid overlapping read policies.
alter policy vxi_listed_templates on public.vxi_templates to anon;
drop policy vxi_admin_templates on public.vxi_templates;
create policy vxi_read_templates on public.vxi_templates for select to authenticated
 using (is_listed or (select invite_private.is_admin()));
create policy vxi_create_templates on public.vxi_templates for insert to authenticated
 with check ((select invite_private.is_admin()));
create policy vxi_edit_templates on public.vxi_templates for update to authenticated
 using ((select invite_private.is_admin())) with check ((select invite_private.is_admin()));
create policy vxi_delete_templates on public.vxi_templates for delete to authenticated
 using (not builtin and (select invite_private.is_admin()));

create index if not exists vxi_events_template_idx on public.vxi_events (template);
create index if not exists vxi_guests_seating_idx on public.vxi_guests (event_id,seat_table_id);
create index if not exists vxi_media_guest_idx on public.vxi_media (guest_id);
alter table public.vxi_events add constraint vxi_deadline_on_time
 check (rsvp_deadline is null or rsvp_deadline <= event_date);

-- Match the guest page and the write path in the event's local time zone.
CREATE OR REPLACE FUNCTION invite_private.guest_read(p_token uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select jsonb_build_object(
 'guest_name',g.name,'personal_message',g.personal_message,'party_limit',g.party_limit,
 'rsvp_status',g.rsvp_status,'attending_count',g.attending_count,'reply_note',g.reply_note,
 'event_title',e.title,'event_type',e.event_type,'host_names',e.host_names,'template',e.template,
 'event_date',e.event_date,'event_time',e.event_time,'timezone',e.timezone,'venue',e.venue,
 'venue_map_url',e.venue_map_url,'dress_code',e.dress_code,'invitation_note',e.invitation_note,
 'rsvp_deadline',e.rsvp_deadline,'allow_guest_gallery',e.allow_guest_gallery,
 'rsvp_open',(timezone(e.timezone,now())::date<=coalesce(e.rsvp_deadline,e.event_date)) and (e.allow_rsvp_changes or g.rsvp_status='pending'),
 'table_name',t.name,'media',coalesce((select jsonb_agg(jsonb_build_object('kind',m.kind,'title',m.title,'url',m.url) order by m.created_at) from public.vxi_media m where m.event_id=e.id and m.approved),'[]'::jsonb)
 ) from public.vxi_guests g join public.vxi_events e on e.id=g.event_id left join public.vxi_tables t on t.id=g.seat_table_id
 where g.token=p_token and e.is_published
$function$;
CREATE OR REPLACE FUNCTION invite_private.guest_reply(p_token uuid, p_status text, p_count integer, p_note text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare g public.vxi_guests%rowtype;e public.vxi_events%rowtype;
begin
 select x.* into g from public.vxi_guests x where x.token=p_token for update;
 if not found then raise exception 'Invitation not available';end if;
 select x.* into e from public.vxi_events x where x.id=g.event_id for share;
 if not found or not e.is_published then raise exception 'Invitation not available';end if;
 if (timezone(e.timezone,now())::date>coalesce(e.rsvp_deadline,e.event_date)) or (not e.allow_rsvp_changes and g.rsvp_status<>'pending') then raise exception 'RSVP is closed';end if;
 if p_status is null or p_status not in ('attending','declined') or p_count is null or (p_status='attending' and (p_count<1 or p_count>g.party_limit)) or (p_status='declined' and p_count<>0) or length(coalesce(p_note,''))>1000 then raise exception 'Invalid RSVP';end if;
 update public.vxi_guests set rsvp_status=p_status,attending_count=p_count,reply_note=coalesce(p_note,''),responded_at=now() where id=g.id;
 return invite_private.guest_read(p_token);
end $function$;

-- Record a replacement without storing either bearer token in activity history.
create or replace function invite_private.record_link_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.vxi_activity(event_id,action,detail)
  values(new.event_id,'Invitation link replaced',new.name);
  return new;
end $$;
revoke all on function invite_private.record_link_change() from public, anon, authenticated;
create trigger vxi_link_change after update of token on public.vxi_guests
 for each row when (old.token is distinct from new.token)
 execute function invite_private.record_link_change();

insert into public.vxi_templates(id,name,event_type,sample_title,paper,ink,accent,font,layout,ornament,is_listed,builtin) values
 ('starlight','Starlit Vows','Wedding','Tara & Kavin','#172c37','#fff4da','#caaa70','serif','midnight','✧',true,true),
 ('rose','Rosewater','Wedding','Isla & Luca','#f5dfd8','#603239','#af6561','serif','botanical','❀',true,true),
 ('linen','Modern Linen','Wedding','Aanya & Ravi','#f7f5ef','#262b25','#80765c','serif','minimal','✴',true,true)
on conflict (id) do nothing;
