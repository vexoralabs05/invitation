# VEXORA Invitations — Supabase setup

Supabase provides authentication, PostgreSQL, Row Level Security (RLS), RPC functions and the staff-provisioning Edge Function.

## 1. Browser configuration

1. Open the intended Supabase project.
2. Go to **Project Settings → API**.
3. Copy the Project URL and public publishable/anon key.
4. Set them in `assets/js/supabase-config.js`.

Only the public key belongs in browser code. Never commit a service-role key, secret API key or database password.

## 2. Apply the database schema

Use a dedicated staging Supabase project first. Review the current database state and backups before running SQL. Do not blindly rerun migrations or assume that a Git commit means the database has been migrated.

For a new project, run:

1. `supabase/schema.sql`
2. `supabase/migrations/202611300001_core_platform.sql`
3. `supabase/migrations/202612010001_customer_services_budget.sql`
4. `supabase/migrations/202612020001_super_admin_hierarchy.sql`
5. `supabase/migrations/202612020002_scoped_subadmin_security.sql`
6. `supabase/migrations/202612020003_profile_security_and_permission_keys.sql`
7. `supabase/migrations/202612020004_public_invitation_rsvp_rpc.sql`
8. `supabase/migrations/202612020005_rsvp_abuse_controls.sql`
9. `supabase/migrations/202612020006_close_legacy_subadmin_read_policies.sql`
10. `supabase/migrations/202612020007_limit_service_review_policy.sql`
11. `supabase/migrations/202612020008_invitation_media_storage.sql`
12. `supabase/migrations/202612020009_secure_guest_rsvp_tokens.sql`
13. `supabase/migrations/202612020010_least_privilege_service_reviews_and_expense_budget_read.sql`

If some migrations have already been applied, inspect the schema/migration history and apply only the missing changes in dependency order. Migration `202612020006_close_legacy_subadmin_read_policies.sql` is important: it removes older permissive SELECT policies that could otherwise let sub-admins read records outside their assigned customers. Migration `202612020009_secure_guest_rsvp_tokens.sql` makes public RSVP submissions require a per-guest token.

Migration 010 narrows authenticated service-request updates to reviewable columns and lets customers with only the expense-tracker entitlement read their own event budget IDs/names for expense association. It does not grant those customers budget-planner write access.

Confirm these tables exist: `profiles`, `invitations`, `guests`, `rsvps`, `products`, `customer_access`, `orders`, `templates`, `customer_services`, `event_budgets`, `budget_expenses`, `admin_permissions`, `admin_customer_assignments` and `rsvp_submission_log`.

## 3. Authentication configuration

In **Authentication → URL Configuration**:

- Set the Site URL to the actual production domain.
- Add the exact staging and production callback URLs for `/pages/login.html` and `/pages/reset-password.html`.
- Enable the Email provider.
- Decide whether email confirmation is mandatory and configure a working SMTP provider before public launch.

Test registration, email confirmation, login, logout, password reset and password update.

## 4. Establish the first super-admins

1. Register the intended owner accounts through the public registration page.
2. Confirm the email addresses if confirmation is enabled.
3. As the trusted Supabase project owner, run the SQL in `supabase/setup/promote-two-super-admins.sql` after replacing its placeholder email addresses with the two verified owner emails.
4. Verify both profiles have `role = 'super_admin'`.

Never create a public admin-registration form. Never allow browser code to update `profiles.role`.

## 5. Sub-admin provisioning and permissions

Deploy the Edge Function:

```bash
supabase functions deploy create-sub-admin
```

Configure its required Supabase secrets using the Supabase dashboard/CLI secret management: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_BASE_URL` and `ALLOWED_ORIGINS` (comma-separated exact origins, including the staging origin only when needed). Set `APP_BASE_URL` to the matching environment's base URL. Never put the service-role key in the website. The function must verify that the caller is a super-admin before inviting a staff member.

A newly invited `admin` is a sub-admin. They start with no permissions and no customer assignments. A super-admin must:
- grant only the permissions required for the job;
- assign the relevant customer accounts;
- verify the resulting access using a separate sub-admin login.

Both permission and assignment are required for scoped customer access. The database RLS policies enforce this even if someone bypasses the UI.

Supported permissions:
- `customers.view`
- `service_requests.review`
- `orders.manage`
- `customer_access.manage`
- `invitations.manage`
- `guests.manage`
- `rsvp.view`
- `finance.view`
- `finance.manage`
- `activity.view` (reserved; no activity-log screen is currently implemented)

## 6. Customer access and invitation workflow

- Customers can request services from their workspace.
- A trusted admin reviews and approves/rejects requests.
- Invitation builder access requires approved `invitation_builder` service or a valid product entitlement.
- RSVP capability requires approved `rsvp` service or an entitlement with RSVP enabled.
- Expired product entitlements must not be treated as active.
- Order status and product entitlement are separate. Marking an order paid does not automatically grant access.

## 7. Invitation media storage

The `202612020008_invitation_media_storage.sql` migration creates the public `invitation-media` bucket. Public reads are intentional so published invitation pages can display cover images without authenticated sessions. Uploads are restricted to authenticated owners using the path format `<user-id>/<invitation-id>/<random-file-name>`, a 5 MB file-size limit and JPEG/PNG/WebP MIME allow-list. Customers should not upload confidential or sensitive images to this public bucket. Review Storage object policies after applying the migration.

## 8. Public invitations and RSVP

Public invitation details are returned by `get_public_invitation(p_slug)`, which selects only the fields intended for public display. RSVP writes use `submit_public_rsvp(...)` and are validated in a SECURITY DEFINER function with an empty search path and explicit grants.

Public RSVP now requires the guest-specific random `invite_code`. The customer shares each guest's personal link from the Guest Management area. An email address alone cannot be used to change another guest's RSVP. Guests must have an email address to receive a usable personal RSVP link. The current abuse control limits updates per invitation/guest over a one-hour window. It is not a replacement for bot protection or IP-based edge rate limiting. Before public launch:
- configure Cloudflare Turnstile and verify tokens server-side (not just in browser JavaScript);
- add edge-level IP/rate controls;
- confirm retention and deletion rules for RSVP personal data;
- test with real anonymous sessions and confirm no direct anonymous reads of guest/RSVP tables.

## 9. Release security checklist

- RLS is enabled on every client-exposed application table.
- No service-role or secret key is present in Git or browser assets.
- Customers cannot read or modify another customer's data.
- Sub-admins cannot read another customer's records without an assignment and matching permission.
- Only super-admins can provision sub-admins, grant permissions, assign customers and manage global templates/products.
- Test customer, sub-admin and super-admin accounts separately.
- Back up the database before production migrations.
