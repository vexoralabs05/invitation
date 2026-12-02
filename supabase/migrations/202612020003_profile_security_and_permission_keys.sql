-- VEXORA Invitations: close profile role escalation and complete staff permission keys.
-- Apply this migration in Supabase after 202612020002_scoped_subadmin_security.sql.

-- RLS controls rows, not individual columns. The self-update policy alone is
-- not sufficient to protect privileged profile fields, so restrict the
-- authenticated table grant to the customer-editable profile field only.
revoke update on table public.profiles from authenticated;
grant update (full_name) on table public.profiles to authenticated;

-- These capabilities are already referenced by RLS policies. Allow super
-- admins to grant them to scoped sub-admins.
alter table public.admin_permissions
  drop constraint if exists admin_permissions_permission_key_check;

alter table public.admin_permissions
  add constraint admin_permissions_permission_key_check
  check (permission_key in (
    'customers.view',
    'service_requests.review',
    'service_requests.approve',
    'orders.manage',
    'customer_access.manage',
    'invitations.manage',
    'guests.manage',
    'rsvp.view',
    'finance.view',
    'finance.manage',
    'activity.view'
  ));
