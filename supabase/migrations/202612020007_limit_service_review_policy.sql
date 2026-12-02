-- VEXORA Invitations: limit sub-admin service request permissions to review/update only.
-- Apply after 202612020006_close_legacy_subadmin_read_policies.sql.
-- Staff review is an update operation, not permission to create or delete requests.

drop policy if exists "Authorized staff review assigned service requests"
  on public.customer_services;

create policy "Assigned staff update service request reviews"
on public.customer_services for update to authenticated
using (
  (select public.can_manage_customer(user_id, 'service_requests.review'))
)
with check (
  (select public.can_manage_customer(user_id, 'service_requests.review'))
);
