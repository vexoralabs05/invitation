# VEXORA Invitations — Admin and customer workspace setup

## 1. Apply the new database migration

In Supabase Dashboard, open **SQL Editor** and run the complete file:

`supabase/migrations/202612010001_customer_services_budget.sql`

It must be run after:
- `supabase/schema.sql`
- `supabase/migrations/202611300001_core_platform.sql`

Do not run only a fragment of the migration.

## 2. Promote the business owner's account to admin

First create a normal account through the live registration page and confirm its email. Then, in Supabase SQL Editor, run this statement after replacing the email with the exact owner/admin email:

```sql
update public.profiles
set role = 'admin'
where lower(email) = lower('YOUR_ADMIN_EMAIL@example.com');
```

Check the result:

```sql
select id, full_name, email, role
from public.profiles
where lower(email) = lower('YOUR_ADMIN_EMAIL@example.com');
```

Only trusted VEXORA administrators should be assigned the `admin` role. Never add an admin role selector to public registration. Do not put the Supabase service-role/secret key in browser code.

## 3. Pages after Cloudflare deploys the GitHub main branch

- Customer login: `https://invitation.vexoralabs.com.lk/pages/login.html`
- Customer workspace: `https://invitation.vexoralabs.com.lk/pages/dashboard.html`
- Admin console: `https://invitation.vexoralabs.com.lk/pages/admin.html`

Login redirects customers to the customer workspace. The admin console checks the signed-in profile role and refuses access unless it is `admin`.

## 4. Service approval workflow

1. Customer signs in and requests one or more services.
2. New requests are stored as `pending`.
3. Admin reviews requests in the Admin console.
4. Admin approves or rejects the request.
5. Only an `approved` service is shown as active for that customer.
6. Rejected requests can be submitted again.

Available service keys:
- `invitation_builder`
- `rsvp`
- `event_budget`
- `expense_tracker`

## 5. Event budget and expenses

The customer needs both `event_budget` and `expense_tracker` approvals before the combined budget/expense tools are enabled. Budget and expense rows are owner-scoped by Row Level Security. Amounts are stored as numeric values in LKR by default.

## 6. Smoke test

- Sign in as a normal customer; confirm the dashboard opens.
- Request Event budget planner and Expense tracker.
- Confirm both requests appear in the admin console.
- Approve them as an admin.
- Refresh the customer dashboard; create an event budget and add an expense.
- Sign in as a different customer and confirm the first customer's records are not visible.
- Sign in as a non-admin and confirm `/pages/admin.html` denies access.

## Important current scope

This release provides account workspace, service request/approval, order and invitation summaries, and basic event budget/expense entry. It does not yet include a complete invitation editor, guest import, live RSVP guest-facing form, charts/export, payments, notifications, or audit history. Those require additional implementation and testing before accepting real customer data.

## 7. Two super-admins and sub-admin hierarchy

The new migration is `supabase/migrations/202612020001_super_admin_hierarchy.sql`.
Run it after the customer budget/service migration.

The two nominated Super Admin accounts are `shenolperera5@gmail.com` and `thenulvidusitha10@gmail.com`. Both people must first register normally on the website and confirm their email addresses. Then run the guarded script `supabase/setup/promote-two-super-admins.sql` in Supabase SQL Editor. It will stop with an error unless both exact email addresses already exist in `public.profiles`, then promote both and display the result. Do not run a broad role update or expose role selection on public registration.

Keep exactly two super-admin accounts unless the business owners intentionally change this policy. Never promote an account using public registration fields.

The existing `admin` role is the operational **sub-admin** role. A sub-admin starts with no permissions and no customer assignments. A super-admin must explicitly grant permissions and assign customers in the Admin console. Sub-admins cannot change profile roles, grant permissions, assign customers, or invite more staff. Only `super_admin` can manage staff access.


### Configure scoped staff access

1. Sign in using a `super_admin` account and open the Admin console.
2. Invite a sub-admin under **Sub-admin management**. The invited account must accept the Supabase invitation before it appears in the staff selector.
3. Under **Sub-admin permissions**, select the sub-admin and grant only the required capabilities.
4. Under **Customer assignments**, assign the customers that person is allowed to manage.
5. Ask the sub-admin to sign out and sign in again, then test only the assigned workflows.

Permission keys currently supported by the dashboard:

- `customers.view` — view assigned customer profiles.
- `service_requests.review` — review assigned service requests.
- `orders.manage` — update assigned customer orders.
- `customer_access.manage` — grant/revoke product access for assigned customers.
- `invitations.manage` — manage assigned customers' invitations.
- `guests.manage` — manage guest lists for assigned customers.
- `rsvp.view` — view RSVP responses for assigned customers.
- `finance.view` — view assigned customers' event budgets and expenses.
- `finance.manage` — create/update assigned customers' event budgets and expenses.

A permission without a customer assignment grants no customer-scoped access. An assignment without the relevant permission also grants no access. The database RLS policies remain the enforcement layer; hiding a dashboard control is not treated as security.

### Deploy the secure invite Edge Function

The GitHub file is `supabase/functions/create-sub-admin/index.ts`. Deploy it to the same Supabase project using the Supabase CLI:

```bash
supabase functions deploy create-sub-admin --project-ref uddyxcvqgfcxzvkvuvgx
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_SECRET --project-ref uddyxcvqgfcxzvkvuvgx
```

The project URL and anon key are available as Supabase Edge Function defaults; the service-role secret must be added as an Edge Function secret. Do not put this secret in `assets/js/supabase-config.js`, GitHub, or any browser JavaScript. If using the Dashboard, create/deploy the function from **Edge Functions** and add `SUPABASE_SERVICE_ROLE_KEY` under its secrets.

After deployment, sign in as either super-admin and open `/pages/admin.html`. The Sub-admin management section appears only for super-admins. Enter a staff member's name and email; Supabase sends that person an invitation email. When they accept and finish account setup, they can sign in with the sub-admin role.

### Important

- Do not share either super-admin login.
- A sub-admin cannot create another sub-admin or promote themselves.
- The Edge Function checks the caller's current database role on every request.
- Test with two owner accounts and one separate test sub-admin before using real customer data.
