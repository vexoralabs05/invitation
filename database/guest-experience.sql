-- Additive only; no existing rows, links, RSVP, payments, access policies or roles are changed.
alter table public.vxi_events add column if not exists guest_content jsonb not null default '{}'::jsonb;
alter table public.vxi_events add constraint vxi_guest_content_object check(
 jsonb_typeof(guest_content)='object' and octet_length(guest_content::text)<=24000
 and (guest_content - array['envelope','countdown','story','schedule','faq','order'])='{}'::jsonb
 and (not guest_content ? 'envelope' or jsonb_typeof(guest_content->'envelope')='boolean')
 and (not guest_content ? 'countdown' or jsonb_typeof(guest_content->'countdown')='boolean')
 and (not guest_content ? 'story' or jsonb_typeof(guest_content->'story')='array')
 and (not guest_content ? 'schedule' or jsonb_typeof(guest_content->'schedule')='array')
 and (not guest_content ? 'faq' or jsonb_typeof(guest_content->'faq')='array')
 and (not guest_content ? 'order' or jsonb_typeof(guest_content->'order')='array')
);
-- Same token+published event boundary as the existing guest response.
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
 'table_name',t.name,'media',coalesce((select jsonb_agg(jsonb_build_object('kind',m.kind,'title',m.title,'url',m.url) order by m.created_at) from public.vxi_media m where m.event_id=e.id and m.approved),'[]'::jsonb),
 'guest_content',jsonb_build_object('envelope',e.guest_content->'envelope','countdown',e.guest_content->'countdown','story',e.guest_content->'story','schedule',e.guest_content->'schedule','faq',e.guest_content->'faq','order',e.guest_content->'order')
 ) from public.vxi_guests g join public.vxi_events e on e.id=g.event_id left join public.vxi_tables t on t.id=g.seat_table_id
 where g.token=p_token and e.is_published
$function$;
