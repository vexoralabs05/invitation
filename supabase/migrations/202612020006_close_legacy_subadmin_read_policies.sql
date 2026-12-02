-- VEXORA Invitations: close permissive legacy SELECT policies for scoped sub-admins.
-- Apply after 202612020005_rsvp_abuse_controls.sql.
--
-- PostgreSQL combines permissive RLS policies with OR. Replacing a broad
-- management policy is not enough if an older SELECT policy still grants
-- every admin global read access. This migration narrows those legacy paths.

-- Service requests: customers see their own; staff need assignment + review permission.
drop policy if exists "Customers view own service requests" on public.customer_services;
create policy "Customers and assigned staff view service requests"
on public.customer_services for select to authenticated
using (
  user_id = (select auth.uid())
  or (select public.is_super_admin())
  or (select public.can_manage_customer(user_id, 'service_requests.review'))
);

-- Orders: sub-admins need an assignment and orders.manage.
drop policy if exists "Customers view own orders" on public.orders;
create policy "Customers and assigned staff view orders"
on public.orders for select to authenticated
using (
  user_id = (select auth.uid())
  or (select public.is_super_admin())
  or (select public.can_manage_customer(user_id, 'orders.manage'))
);

-- Product entitlements: sub-admins need an assignment and customer_access.manage.
drop policy if exists "Customers view own access" on public.customer_access;
create policy "Customers and assigned staff view customer access"
on public.customer_access for select to authenticated
using (
  user_id = (select auth.uid())
  or (select public.is_super_admin())
  or (select public.can_manage_customer(user_id, 'customer_access.manage'))
);

-- RSVP data: do not let the legacy is_admin() clause bypass scoped access.
drop policy if exists "Owners can view RSVP responses" on public.rsvps;
drop policy if exists "Staff view assigned RSVP responses" on public.rsvps;
create policy "Owners and authorised staff view RSVP responses"
on public.rsvps for select to authenticated
using (
  exists (
    select 1
    from public.guests g
    join public.invitations i on i.id = g.invitation_id
    where g.id = rsvps.guest_id
      and (
        i.user_id = (select auth.uid())
        or (select public.is_super_admin())
        or (select public.can_manage_customer(i.user_id, 'rsvp.view'))
      )
  )
);

-- Global catalogue configuration is super-admin-only. Public users still see
-- active products and published templates.
drop policy if exists "Public can view active products" on public.products;
create policy "Public and super admins view products"
on public.products for select to anon, authenticated
using (is_active or (select public.is_super_admin()));

drop policy if exists "Public view published templates" on public.templates;
create policy "Public and super admins view templates"
on public.templates for select to anon, authenticated
using (status = 'published' or (select public.is_super_admin()));
