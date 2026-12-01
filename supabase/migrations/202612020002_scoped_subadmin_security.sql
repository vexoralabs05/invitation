-- VEXORA Invitations: scoped sub-admin permissions and customer assignments.
-- Additive migration. Apply only after reviewing in Supabase staging first.
-- Super admins retain global access. Sub-admins receive explicit permissions and
-- can access only customers assigned to them.

create table if not exists public.admin_permissions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id) on delete cascade,
  permission_key text not null check (permission_key in (
    'customers.view',
    'service_requests.review',
    'orders.manage',
    'customer_access.manage',
    'invitations.manage',
    'guests.manage',
    'rsvp.view',
    'finance.view',
    'finance.manage'
  )),
  granted_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (admin_id, permission_key)
);

create table if not exists public.admin_customer_assignments (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (admin_id, customer_id),
  check (admin_id <> customer_id)
);

create index if not exists admin_permissions_admin_idx
  on public.admin_permissions(admin_id, permission_key);
create index if not exists admin_assignments_admin_idx
  on public.admin_customer_assignments(admin_id, customer_id);
create index if not exists admin_assignments_customer_idx
  on public.admin_customer_assignments(customer_id, admin_id);

alter table public.admin_permissions enable row level security;
alter table public.admin_customer_assignments enable row level security;

create or replace function public.has_admin_permission(p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'super_admin'
    )
    or exists (
      select 1
      from public.profiles p
      join public.admin_permissions ap on ap.admin_id = p.id
      where p.id = (select auth.uid())
        and p.role = 'admin'
        and ap.permission_key = p_permission
    );
$$;

create or replace function public.can_manage_customer(p_customer_id uuid, p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'super_admin'
    )
    or (
      public.has_admin_permission(p_permission)
      and exists (
        select 1 from public.admin_customer_assignments a
        where a.admin_id = (select auth.uid())
          and a.customer_id = p_customer_id
      )
    );
$$;

revoke all on function public.has_admin_permission(text) from public;
revoke all on function public.can_manage_customer(uuid, text) from public;
grant execute on function public.has_admin_permission(text) to authenticated;
grant execute on function public.can_manage_customer(uuid, text) to authenticated;

-- Only super admins can assign customers or grant staff permissions.
drop policy if exists "Super admins manage admin permissions" on public.admin_permissions;
create policy "Super admins manage admin permissions"
on public.admin_permissions for all to authenticated
using ((select public.is_super_admin()))
with check (
  (select public.is_super_admin())
  and exists (
    select 1 from public.profiles p
    where p.id = admin_permissions.admin_id and p.role = 'admin'
  )
  and granted_by = (select auth.uid())
);

drop policy if exists "Admins view own permissions" on public.admin_permissions;
create policy "Admins view own permissions"
on public.admin_permissions for select to authenticated
using (admin_id = (select auth.uid()) or (select public.is_super_admin()));

drop policy if exists "Super admins manage customer assignments" on public.admin_customer_assignments;
create policy "Super admins manage customer assignments"
on public.admin_customer_assignments for all to authenticated
using ((select public.is_super_admin()))
with check (
  (select public.is_super_admin())
  and assigned_by = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = admin_customer_assignments.admin_id and p.role = 'admin'
  )
  and exists (
    select 1 from public.profiles p
    where p.id = admin_customer_assignments.customer_id and p.role = 'customer'
  )
);

drop policy if exists "Admins view own customer assignments" on public.admin_customer_assignments;
create policy "Admins view own customer assignments"
on public.admin_customer_assignments for select to authenticated
using (admin_id = (select auth.uid()) or (select public.is_super_admin()));

grant select, insert, update, delete on public.admin_permissions, public.admin_customer_assignments to authenticated;

-- Customer directory: super admins see all; sub-admins see only assigned customers.
drop policy if exists "Admins view all profiles" on public.profiles;
create policy "Staff view permitted customer profiles"
on public.profiles for select to authenticated
using (
  id = (select auth.uid())
  or (select public.is_super_admin())
  or (
    role = 'customer'
    and (select public.can_manage_customer(id, 'customers.view'))
  )
);

-- Remove broad admin policies which previously gave every sub-admin global control.
drop policy if exists "Admins review customer services" on public.customer_services;
create policy "Authorized staff review assigned service requests"
on public.customer_services for all to authenticated
using ((select public.can_manage_customer(user_id, 'service_requests.review')))
with check ((select public.can_manage_customer(user_id, 'service_requests.review')));

drop policy if exists "Admins manage orders" on public.orders;
create policy "Authorized staff manage assigned orders"
on public.orders for all to authenticated
using ((select public.can_manage_customer(user_id, 'orders.manage')))
with check ((select public.can_manage_customer(user_id, 'orders.manage')));

drop policy if exists "Admins manage customer access" on public.customer_access;
create policy "Authorized staff manage assigned customer access"
on public.customer_access for all to authenticated
using ((select public.can_manage_customer(user_id, 'customer_access.manage')))
with check (
  (select public.can_manage_customer(user_id, 'customer_access.manage'))
  and granted_by = (select auth.uid())
);

drop policy if exists "Admins manage invitations" on public.invitations;
create policy "Authorized staff manage assigned invitations"
on public.invitations for all to authenticated
using ((select public.can_manage_customer(user_id, 'invitations.manage')))
with check ((select public.can_manage_customer(user_id, 'invitations.manage')));

drop policy if exists "Admins manage guests" on public.guests;
create policy "Authorized staff manage assigned guests"
on public.guests for all to authenticated
using (
  exists (
    select 1 from public.invitations i
    where i.id = guests.invitation_id
      and (select public.can_manage_customer(i.user_id, 'guests.manage'))
  )
)
with check (
  exists (
    select 1 from public.invitations i
    where i.id = guests.invitation_id
      and (select public.can_manage_customer(i.user_id, 'guests.manage'))
  )
);

drop policy if exists "Staff view assigned RSVP responses" on public.rsvps;
create policy "Staff view assigned RSVP responses"
on public.rsvps for select to authenticated
using (
  exists (
    select 1
    from public.guests g
    join public.invitations i on i.id = g.invitation_id
    where g.id = rsvps.guest_id
      and (select public.can_manage_customer(i.user_id, 'rsvp.view'))
  )
);

drop policy if exists "Staff view assigned event budgets" on public.event_budgets;
create policy "Staff view assigned event budgets"
on public.event_budgets for select to authenticated
using ((select public.can_manage_customer(user_id, 'finance.view')));

drop policy if exists "Staff manage assigned event budgets" on public.event_budgets;
create policy "Staff manage assigned event budgets"
on public.event_budgets for all to authenticated
using ((select public.can_manage_customer(user_id, 'finance.manage')))
with check ((select public.can_manage_customer(user_id, 'finance.manage')));

drop policy if exists "Staff view assigned expenses" on public.budget_expenses;
create policy "Staff view assigned expenses"
on public.budget_expenses for select to authenticated
using ((select public.can_manage_customer(user_id, 'finance.view')));

drop policy if exists "Staff manage assigned expenses" on public.budget_expenses;
create policy "Staff manage assigned expenses"
on public.budget_expenses for all to authenticated
using ((select public.can_manage_customer(user_id, 'finance.manage')))
with check (
  (select public.can_manage_customer(user_id, 'finance.manage'))
  and exists (
    select 1 from public.event_budgets b
    where b.id = budget_expenses.budget_id
      and b.user_id = budget_expenses.user_id
  )
);

-- Global catalogue and product configuration remain super-admin controlled.
drop policy if exists "Admins manage templates" on public.templates;
create policy "Super admins manage templates"
on public.templates for all to authenticated
using ((select public.is_super_admin()))
with check ((select public.is_super_admin()));

drop policy if exists "Admins manage products" on public.products;
create policy "Super admins manage products"
on public.products for all to authenticated
using ((select public.is_super_admin()))
with check ((select public.is_super_admin()));

-- This migration deliberately grants no permissions to existing sub-admins.
-- Super admins must explicitly assign each customer and permission.
