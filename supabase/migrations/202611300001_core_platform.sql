-- VEXORA Invitations core platform migration
-- Additive migration: preserves the initial schema and existing data.
-- Run after supabase/schema.sql in Supabase SQL Editor.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.invitations
  add column if not exists product_key text not null default 'wedding-invitations',
  add column if not exists rsvp_enabled boolean not null default false,
  add column if not exists public_enabled boolean not null default false;

create table if not exists public.products (
  product_key text primary key,
  name text not null,
  description text not null default '',
  category text not null check (category in ('wedding', 'event', 'birthday', 'custom')),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customer_access (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_key text not null references public.products(product_key) on delete cascade,
  can_create boolean not null default false,
  rsvp_enabled boolean not null default false,
  granted_by uuid references public.profiles(id) on delete set null,
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (user_id, product_key)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_key text not null references public.products(product_key),
  template_id uuid,
  customer_note text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'contacted', 'awaiting_payment', 'paid', 'in_progress', 'completed', 'cancelled')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  template_key text not null unique,
  product_key text not null references public.products(product_key),
  title text not null,
  description text not null default '',
  html_path text not null,
  preview_image_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'orders_template_id_fkey'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_template_id_fkey
      foreign key (template_id) references public.templates(id) on delete set null;
  end if;
end;
$$;

create index if not exists customer_access_user_idx on public.customer_access(user_id);
create index if not exists orders_user_created_idx on public.orders(user_id, created_at desc);
create index if not exists templates_product_status_idx on public.templates(product_key, status);
create index if not exists invitations_product_idx on public.invitations(product_key);

insert into public.products (product_key, name, description, category, sort_order)
values
  ('wedding-invitations', 'Wedding Invitations', 'Elegant digital wedding invitations', 'wedding', 1),
  ('event-invitations', 'Event Invitations', 'Invitations for events and celebrations', 'event', 2),
  ('birthday-wishes', 'Birthday Wishes', 'Digital birthday invitations and wishes', 'birthday', 3),
  ('custom-requirements', 'Custom Requirements', 'Custom-designed digital invitation experiences', 'custom', 4)
on conflict (product_key) do update set
  name = excluded.name,
  description = excluded.description,
  category = excluded.category,
  sort_order = excluded.sort_order;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at before update on public.products
for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at before update on public.orders
for each row execute function public.set_updated_at();

drop trigger if exists templates_set_updated_at on public.templates;
create trigger templates_set_updated_at before update on public.templates
for each row execute function public.set_updated_at();

alter table public.products enable row level security;
alter table public.customer_access enable row level security;
alter table public.orders enable row level security;
alter table public.templates enable row level security;

-- Public catalog is read-only; only admins can change product records.
drop policy if exists "Public can view active products" on public.products;
create policy "Public can view active products" on public.products
for select to anon, authenticated using (is_active or (select public.is_admin()));

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products
for all to authenticated using ((select public.is_admin()))
with check ((select public.is_admin()));

-- Customers can inspect only their own grants. Admins can grant/revoke access.
drop policy if exists "Customers view own access" on public.customer_access;
create policy "Customers view own access" on public.customer_access
for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Admins manage customer access" on public.customer_access;
create policy "Admins manage customer access" on public.customer_access
for all to authenticated using ((select public.is_admin()))
with check ((select public.is_admin()));

-- Customers may submit their own order requests, but only admins may change status/admin notes.
drop policy if exists "Customers view own orders" on public.orders;
create policy "Customers view own orders" on public.orders
for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Customers create own order requests" on public.orders;
create policy "Customers create own order requests" on public.orders
for insert to authenticated with check (
  user_id = (select auth.uid())
  and status = 'pending'
  and admin_note = ''
);

drop policy if exists "Admins manage orders" on public.orders;
create policy "Admins manage orders" on public.orders
for all to authenticated using ((select public.is_admin()))
with check ((select public.is_admin()));

-- Published templates are public; drafts and all mutations are admin-only.
drop policy if exists "Public view published templates" on public.templates;
create policy "Public view published templates" on public.templates
for select to anon, authenticated using (
  status = 'published' or (select public.is_admin())
);

drop policy if exists "Admins manage templates" on public.templates;
create policy "Admins manage templates" on public.templates
for all to authenticated using ((select public.is_admin()))
with check ((select public.is_admin()));

-- Admin access to customer profiles, without allowing customers to edit their role.
drop policy if exists "Admins view all profiles" on public.profiles;
create policy "Admins view all profiles" on public.profiles
for select to authenticated using ((select public.is_admin()));

drop policy if exists "Admins update profiles" on public.profiles;
create policy "Admins update profiles" on public.profiles
for update to authenticated using ((select public.is_admin()))
with check ((select public.is_admin()));

-- Invitation writes require an explicit product entitlement. Existing owners retain access.
drop policy if exists "Users can create own invitations" on public.invitations;
create policy "Users can create own invitations" on public.invitations
for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.customer_access a
    where a.user_id = (select auth.uid())
      and a.product_key = invitations.product_key
      and a.can_create = true
      and (a.expires_at is null or a.expires_at > now())
  )
  and (
    invitations.rsvp_enabled = false
    or exists (
      select 1 from public.customer_access a
      where a.user_id = (select auth.uid())
        and a.product_key = invitations.product_key
        and a.rsvp_enabled = true
        and (a.expires_at is null or a.expires_at > now())
    )
  )
);

drop policy if exists "Users can update own invitations" on public.invitations;
create policy "Users can update own invitations" on public.invitations
for update to authenticated using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.customer_access a
    where a.user_id = (select auth.uid())
      and a.product_key = invitations.product_key
      and a.can_create = true
      and (a.expires_at is null or a.expires_at > now())
  )
  and (
    invitations.rsvp_enabled = false
    or exists (
      select 1 from public.customer_access a
      where a.user_id = (select auth.uid())
        and a.product_key = invitations.product_key
        and a.rsvp_enabled = true
        and (a.expires_at is null or a.expires_at > now())
    )
  )
);

-- Keep RSVP writes server-side (Edge Function). Authenticated owners can read responses.
drop policy if exists "Owners can view RSVP responses" on public.rsvps;
create policy "Owners can view RSVP responses" on public.rsvps
for select to authenticated using (
  exists (
    select 1 from public.guests g
    join public.invitations i on i.id = g.invitation_id
    where g.id = rsvps.guest_id and i.user_id = (select auth.uid())
  )
  or (select public.is_admin())
);

grant select on public.products, public.templates to anon, authenticated;
grant select, insert, update, delete on public.products, public.customer_access, public.orders, public.templates to authenticated;

-- Admins need operational visibility across customer-owned records.
drop policy if exists "Admins manage invitations" on public.invitations;
create policy "Admins manage invitations" on public.invitations
for all to authenticated using ((select public.is_admin()))
with check ((select public.is_admin()));

drop policy if exists "Admins manage guests" on public.guests;
create policy "Admins manage guests" on public.guests
for all to authenticated using ((select public.is_admin()))
with check ((select public.is_admin()));
