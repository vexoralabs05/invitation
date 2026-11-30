-- VEXORA Invitations: initial Supabase schema
-- Run this file in Supabase SQL Editor.
-- Public RSVP writes are intentionally handled through a validated server endpoint,
-- not direct anonymous table access.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null unique,
  title text not null,
  event_type text,
  template_key text not null default 'classic',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  event_date timestamptz,
  venue_name text,
  venue_address text,
  host_names text,
  message text,
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  full_name text not null,
  email text,
  phone text,
  invite_code text not null unique default encode(gen_random_bytes(12), 'hex'),
  created_at timestamptz not null default now()
);

create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null unique references public.guests(id) on delete cascade,
  response text not null check (response in ('attending', 'declined', 'maybe')),
  party_size integer not null default 1 check (party_size between 1 and 20),
  meal_preference text,
  message text,
  responded_at timestamptz not null default now()
);

create index if not exists invitations_user_id_idx on public.invitations(user_id);
create index if not exists invitations_slug_idx on public.invitations(slug);
create index if not exists guests_invitation_id_idx on public.guests(invitation_id);
create index if not exists rsvps_guest_id_idx on public.rsvps(guest_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists invitations_set_updated_at on public.invitations;
create trigger invitations_set_updated_at
before update on public.invitations
for each row execute function public.set_updated_at();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.invitations enable row level security;
alter table public.guests enable row level security;
alter table public.rsvps enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
on public.profiles for select
to authenticated
using (id = (select auth.uid()));

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
on public.profiles for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()) and role = 'customer');

drop policy if exists "Users can view own invitations" on public.invitations;
create policy "Users can view own invitations"
on public.invitations for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can create own invitations" on public.invitations;
create policy "Users can create own invitations"
on public.invitations for insert
to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "Users can update own invitations" on public.invitations;
create policy "Users can update own invitations"
on public.invitations for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users can delete own invitations" on public.invitations;
create policy "Users can delete own invitations"
on public.invitations for delete
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Owners can manage guests" on public.guests;
create policy "Owners can manage guests"
on public.guests for all
to authenticated
using (
  exists (
    select 1 from public.invitations i
    where i.id = guests.invitation_id and i.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.invitations i
    where i.id = guests.invitation_id and i.user_id = (select auth.uid())
  )
);

drop policy if exists "Owners can view RSVP responses" on public.rsvps;
create policy "Owners can view RSVP responses"
on public.rsvps for select
to authenticated
using (
  exists (
    select 1
    from public.guests g
    join public.invitations i on i.id = g.invitation_id
    where g.id = rsvps.guest_id and i.user_id = (select auth.uid())
  )
);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.invitations to authenticated;
grant select, insert, update, delete on public.guests to authenticated;
grant select on public.rsvps to authenticated;
grant select, update on public.profiles to authenticated;
