# VEXORA Invitations — release and verification checklist

This repository is a static frontend backed by Supabase. A GitHub commit is not proof that a feature works in production. Complete the checks below before merging or changing the Cloudflare production branch.

## 1. Branch and deployment

- Develop on `feature/full-platform-build` while Phase 01 is active.
- PR #3 is closed, unmerged and its recorded head is behind the current feature branch. Do not use it as proof that the current branch has been reviewed.
- Create or refresh a review PR only after the Phase 01 findings and branch strategy have been reconciled.
- Confirm the Cloudflare Pages production branch in the Cloudflare dashboard.
- Do not merge until the branch and deployment target are confirmed.
- Keep production and staging Supabase projects separate.

## 2. Supabase migrations

Review and apply the migrations in order in a staging project first:

1. `202611300001_core_platform.sql` (only if not already applied)
2. `202612010001_customer_services_budget.sql` (only if not already applied)
3. `202612020001_super_admin_hierarchy.sql` (only if not already applied)
4. `202612020002_scoped_subadmin_security.sql` (only if not already applied)
5. `202612020003_profile_security_and_permission_keys.sql`
6. `202612020004_public_invitation_rsvp_rpc.sql`
7. `202612020005_rsvp_abuse_controls.sql`
8. `202612020006_close_legacy_subadmin_read_policies.sql`
9. `202612020007_limit_service_review_policy.sql`
10. `202612020008_invitation_media_storage.sql`
11. `202612020009_secure_guest_rsvp_tokens.sql`
12. `202612020010_least_privilege_service_reviews_and_expense_budget_read.sql`

Do not blindly rerun historical migrations or recreate tables. Check the actual database state first. Back up production before applying schema changes.

## 3. Required configuration

- Frontend may contain only the Supabase project URL and publishable/anon key.
- Never place a Supabase service-role key in browser JavaScript or Git.
- Configure Auth Site URL and redirect URLs for the production domain and staging domain.
- Deploy the `create-sub-admin` Edge Function separately and configure its required secrets using Supabase secrets.
- Configure Cloudflare Turnstile and server-side verification before enabling public RSVP traffic at scale.

## 4. Manual acceptance tests

Use separate accounts for customer, sub-admin and super-admin. Do not test only with an administrator account.

### Authentication
- Sign up, confirm email, log in, log out.
- Request password reset, open recovery link, set new password.
- Confirm password/email never appear in the browser URL.
- Confirm customers cannot elevate their profile role.

### Customer workspace and builder
- Confirm a customer without entitlements cannot create an invitation.
- Grant the required product/service access and create a draft.
- Edit, reload and confirm saved values persist.
- Confirm one customer cannot read or edit another customer's invitation.
- Publish an invitation and verify the public URL resolves.

### Public invitation and RSVP
- Confirm unpublished/private invitations return no public data.
- Confirm published invitations expose only the public fields.
- Submit attending, declined and maybe responses using a guest-specific link.
- Confirm a guest cannot access or update another guest's RSVP by changing only the email address.
- Confirm a missing, invalid or revoked guest token cannot submit an RSVP.
- Update an existing response using the same email.
- Confirm a disabled RSVP cannot accept submissions.
- Confirm email-window throttling works.
- Confirm private guest details and RSVP data are not readable by anonymous clients.

### Admin and analytics
- Confirm super-admin can manage staff, permissions and assignments.
- Confirm sub-admin sees only assigned customers and permitted actions.
- Explicitly test that sub-admins cannot read unassigned orders, service requests, customer access, guests or RSVP records through direct Supabase queries.
- Confirm RSVP totals and CSV export match database records.
- Confirm finance data is visible only to authorised roles.

### Production readiness
- Test desktop and mobile layouts.
- Check browser console and network requests.
- Verify accessibility labels and keyboard operation.
- Test backup/restore and error handling.
- Review database indexes, logs, storage policies and email delivery.
