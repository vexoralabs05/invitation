-- VEXORA Invitations: least-privilege service review and expense-only budget lookup.
-- Apply after 202612020009_secure_guest_rsvp_tokens.sql.
--
-- Service reviewers may approve/reject pending requests, but must not rewrite
-- the customer, requested service or customer-provided request details.
-- Expense-tracker customers may read their own budget names/IDs so expenses can
-- be attached, without receiving budget-planner write access.

revoke update on table public.customer_services from authenticated;
grant update (status, admin_note, reviewed_at, reviewed_by)
  on table public.customer_services to authenticated;

drop policy if exists "Assigned staff update service request reviews"
  on public.customer_services;

create policy "Assigned staff review pending service requests"
on public.customer_services for update to authenticated
using (
  status = 'pending'
  and (select public.can_manage_customer(user_id, 'service_requests.review'))
)
with check (
  status in ('approved', 'rejected')
  and reviewed_by = (select auth.uid())
  and reviewed_at is not null
  and (select public.can_manage_customer(user_id, 'service_requests.review'))
);

drop policy if exists "Expense tracker customers view own event budgets"
  on public.event_budgets;

create policy "Expense tracker customers view own event budgets"
on public.event_budgets for select to authenticated
using (
  user_id = (select auth.uid())
  and (select public.has_customer_service('expense_tracker'))
);
