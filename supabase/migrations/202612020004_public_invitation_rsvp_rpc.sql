-- VEXORA Invitations: safe public invitation delivery and RSVP submission.
-- Apply after 202612020003_profile_security_and_permission_keys.sql.
-- Public clients receive only explicitly selected invitation fields. Guest and
-- RSVP tables remain private; writes happen through validated SECURITY DEFINER RPCs.

create or replace function public.get_public_invitation(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if p_slug is null or length(p_slug) > 70 then
    return null;
  end if;

  select jsonb_build_object(
    'id', i.id,
    'slug', i.slug,
    'title', i.title,
    'event_type', i.event_type,
    'template_key', i.template_key,
    'event_date', i.event_date,
    'venue_name', i.venue_name,
    'venue_address', i.venue_address,
    'host_names', i.host_names,
    'message', i.message,
    'content', jsonb_build_object('photo_url', i.content ->> 'photo_url'),
    'rsvp_enabled', i.rsvp_enabled
  )
  into v_result
  from public.invitations i
  where i.slug = lower(trim(p_slug))
    and i.status = 'published'
    and i.public_enabled = true
  limit 1;

  return v_result;
end;
$$;

create or replace function public.submit_public_rsvp(
  p_slug text,
  p_full_name text,
  p_email text,
  p_response text,
  p_party_size integer default 1,
  p_phone text default null,
  p_meal_preference text default null,
  p_message text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation public.invitations%rowtype;
  v_guest_id uuid;
  v_email text;
begin
  if p_slug is null or length(p_slug) > 70
     or p_full_name is null or length(trim(p_full_name)) not between 2 and 120
     or p_email is null or length(trim(p_email)) > 254
     or position('@' in trim(p_email)) < 2
     or p_response not in ('attending', 'declined', 'maybe')
     or p_party_size is null or p_party_size not between 1 and 10
     or coalesce(length(p_phone),0) > 40
     or coalesce(length(p_meal_preference),0) > 80
     or coalesce(length(p_message),0) > 500 then
    return jsonb_build_object('success', false, 'message', 'Please check your RSVP details and try again.');
  end if;

  select * into v_invitation
  from public.invitations i
  where i.slug = lower(trim(p_slug))
    and i.status = 'published'
    and i.public_enabled = true
    and i.rsvp_enabled = true
  limit 1;

  if not found then
    return jsonb_build_object('success', false, 'message', 'RSVP is not available for this invitation.');
  end if;

  v_email := lower(trim(p_email));

  select g.id into v_guest_id
  from public.guests g
  where g.invitation_id = v_invitation.id
    and lower(g.email) = v_email
  limit 1;

  if v_guest_id is null then
    insert into public.guests(invitation_id, full_name, email, phone)
    values (v_invitation.id, trim(p_full_name), v_email, nullif(trim(coalesce(p_phone,'')), ''))
    returning id into v_guest_id;
  else
    update public.guests
    set full_name = trim(p_full_name),
        phone = nullif(trim(coalesce(p_phone,'')), '')
    where id = v_guest_id;
  end if;

  insert into public.rsvps(guest_id, response, party_size, meal_preference, message, responded_at)
  values (v_guest_id, p_response, p_party_size, nullif(trim(coalesce(p_meal_preference,'')), ''),
          nullif(trim(coalesce(p_message,'')), ''), now())
  on conflict (guest_id) do update
    set response = excluded.response,
        party_size = excluded.party_size,
        meal_preference = excluded.meal_preference,
        message = excluded.message,
        responded_at = now();

  return jsonb_build_object('success', true, 'message', 'Your RSVP has been received. Thank you!');
end;
$$;

revoke all on function public.get_public_invitation(text) from public;
revoke all on function public.submit_public_rsvp(text,text,text,text,integer,text,text,text) from public;
grant execute on function public.get_public_invitation(text) to anon, authenticated;
grant execute on function public.submit_public_rsvp(text,text,text,text,integer,text,text,text) to anon, authenticated;
