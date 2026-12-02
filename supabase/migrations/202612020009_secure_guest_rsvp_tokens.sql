-- VEXORA Invitations: require a per-guest capability token for RSVP.
-- This prevents a person who merely knows a guest's email address from changing
-- that guest's response. Customers share the unique invite_code from their workspace.

create or replace function public.get_public_rsvp_guest(p_slug text, p_invite_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if p_slug is null or length(p_slug) > 70
     or p_invite_code is null or p_invite_code !~ '^[a-f0-9]{24}$' then
    return null;
  end if;

  select jsonb_build_object(
    'full_name', g.full_name,
    'email', g.email
  )
  into v_result
  from public.invitations i
  join public.guests g on g.invitation_id = i.id
  where i.slug = lower(trim(p_slug))
    and i.status = 'published'
    and i.public_enabled = true
    and i.rsvp_enabled = true
    and g.invite_code = p_invite_code
    and g.email is not null
  limit 1;

  return v_result;
end;
$$;

revoke all on function public.get_public_rsvp_guest(text,text) from public;
grant execute on function public.get_public_rsvp_guest(text,text) to anon, authenticated;

drop function if exists public.submit_public_rsvp(text,text,text,text,integer,text,text,text);

create function public.submit_public_rsvp(
  p_slug text,
  p_full_name text,
  p_email text,
  p_response text,
  p_party_size integer default 1,
  p_phone text default null,
  p_meal_preference text default null,
  p_message text default null,
  p_invite_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation public.invitations%rowtype;
  v_guest_id uuid;
  v_guest_email text;
  v_guest_name text;
  v_recent_count integer;
begin
  if p_slug is null or length(p_slug) > 70
     or p_full_name is null or length(trim(p_full_name)) not between 2 and 120
     or p_email is null or length(trim(p_email)) > 254
     or position('@' in trim(p_email)) < 2
     or p_response is null or p_response not in ('attending', 'declined', 'maybe')
     or p_party_size is null or p_party_size not between 1 and 10
     or coalesce(length(p_phone),0) > 40
     or coalesce(length(p_meal_preference),0) > 80
     or coalesce(length(p_message),0) > 500
     or p_invite_code is null or p_invite_code !~ '^[a-f0-9]{24}$' then
    return jsonb_build_object('success', false, 'message', 'This personal RSVP link is invalid. Please contact your host.');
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

  select g.id, lower(trim(g.email)), lower(trim(g.full_name))
    into v_guest_id, v_guest_email, v_guest_name
  from public.guests g
  where g.invitation_id = v_invitation.id
    and g.invite_code = p_invite_code
    and g.email is not null
  limit 1;

  if v_guest_id is null
     or v_guest_email <> lower(trim(p_email))
     or v_guest_name <> lower(trim(p_full_name)) then
    return jsonb_build_object('success', false, 'message', 'This personal RSVP link is invalid. Please contact your host.');
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_invitation.id::text || ':' || v_guest_id::text, 0));

  select count(*) into v_recent_count
  from public.rsvp_submission_log l
  where l.invitation_id = v_invitation.id
    and l.email = v_guest_email
    and l.submitted_at > now() - interval '1 hour';

  if v_recent_count >= 5 then
    return jsonb_build_object('success', false, 'message', 'Too many updates for this RSVP. Please try again later.');
  end if;

  insert into public.rsvp_submission_log(invitation_id, email)
  values (v_invitation.id, v_guest_email);

  insert into public.rsvps(guest_id, response, party_size, meal_preference, message, responded_at)
  values (
    v_guest_id,
    p_response,
    p_party_size,
    nullif(trim(coalesce(p_meal_preference,'')), ''),
    nullif(trim(coalesce(p_message,'')), ''),
    now()
  )
  on conflict (guest_id) do update
    set response = excluded.response,
        party_size = excluded.party_size,
        meal_preference = excluded.meal_preference,
        message = excluded.message,
        responded_at = now();

  delete from public.rsvp_submission_log
  where submitted_at < now() - interval '30 days';

  return jsonb_build_object('success', true, 'message', 'Your RSVP has been received. Thank you!');
end;
$$;

revoke all on function public.submit_public_rsvp(text,text,text,text,integer,text,text,text,text) from public;
grant execute on function public.submit_public_rsvp(text,text,text,text,integer,text,text,text,text) to anon, authenticated;
