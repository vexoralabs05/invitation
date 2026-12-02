-- VEXORA Invitations: remove inherited column-level UPDATE grants.
-- Apply only after 202612020010_least_privilege_service_reviews_and_expense_budget_read.sql.
--
-- PostgreSQL table-level REVOKE does not remove separately granted
-- column-level privileges. Revoke every mutable column explicitly, then grant
-- only the fields required for customer resubmission and staff review.

revoke update on table public.customer_services from authenticated;

revoke update (
  id,
  user_id,
  service_key,
  status,
  customer_note,
  admin_note,
  requested_at,
  reviewed_at,
  reviewed_by
) on table public.customer_services from authenticated;

grant update (
  status,
  admin_note,
  reviewed_at,
  reviewed_by
) on table public.customer_services to authenticated;
