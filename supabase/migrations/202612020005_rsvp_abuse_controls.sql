-- VEXORA Invitations: basic public RSVP abuse controls.
-- Apply after 202612020004_public_invitation_rsvp_rpc.sql.
-- Enforces a per-invitation/email submission window. For stronger bot protection,
-- place Cloudflare Turnstile verification in front of this RPC before launch.

create table if not exists public.rsvp_submission_log (
  id bigint generated always as identity primary key,
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  email text not null,
  submitted_at timestamptz not null default now()
);

create index if not exists rsvp_submission_log_window_idx
  on public.rsvp_submission_log(invitation_id, email, submitted_at desc);

alter table public.rsvp_submission_log enable row level security;
revoke all on public.rsvp_submission_log from public, anon, authenticated;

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
  v_recent_count integer;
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
  perform pg_advisory_xact_lock(hashtextextended(v_invitation.id::text || ':' || v_email, 0));

  select count(*) into v_recent_count
  from public.rsvp_submission_log l
  where l.invitation_id = v_invitation.id
    and l.email = v_email
    and l.submitted_at > now() - interval '1 hour';

  if v_recent_count >= 5 then
    return jsonb_build_object('success', false, 'message', 'Too many updates for this email. Please try again later.');
  end if;

  insert into public.rsvp_submission_log(invitation_id, email)
  values (v_invitation.id, v_email);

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

  delete from public.rsvp_submission_log
  where submitted_at < now() - interval '30 days';

  return jsonb_build_object('success', true, 'message', 'Your RSVP has been received. Thank you!');
end;
$$;

revoke all on function public.submit_public_rsvp(text,text,text,text,integer,text,text,text) from public;
grant execute on function public.submit_public_rsvp(text,text,text,text,integer,text,text,text) to anon, authenticated;
