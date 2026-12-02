# Phase 01 — Staging Database & Security Verification

Status: **Prepared; execution against the live Supabase project is pending.**

This runbook closes the database-verification portion of Phase 01. It is intentionally staging-only. Do not run migrations against production as part of this checklist.

## 1. Safety rules

- Use a dedicated Supabase **staging project** or a staging branch with a recent, non-sensitive schema snapshot.
- Do not paste database passwords, access tokens, anon keys, or service-role keys into chat, GitHub issues, screenshots, or this document.
- Do not expose the service-role key in browser code. The SQL Editor is sufficient for the read-only inspection queries below.
- Take a database backup/snapshot before applying any migration.
- Do not apply migrations 010 or 011 until the migration-history and schema checks in section 2 pass.
- Apply migrations in order. Never mark a migration as applied manually just to make the history look complete.

## 2. Confirm migration history

In Supabase Dashboard → SQL Editor, run:

```sql
select version, name
from supabase_migrations.schema_migrations
where version in (
  '202612020001',
  '202612020002',
  '202612020003',
  '202612020004',
  '202612020005',
  '202612020006',
  '202612020007',
  '202612020008',
  '202612020009',
  '202612020010',
  '202612020011'
)
order by version;
```

Expected: the repository's migrations 001–011 appear in order. Supabase installations can differ in migration-history table layout; if this query errors, inspect the migration history through the Supabase CLI or Dashboard rather than creating or editing the history table.

**Stop condition:** if any migration 001–009 is missing, do not apply 010 in isolation. Reconcile the actual database with the repository migration chain first.

## 3. Inspect actual objects before migration 010

Run these read-only checks and retain the results in your private staging notes.

### Tables, columns and RLS state

```sql
select
  n.nspname as schema_name,
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('customer_services', 'event_budgets', 'expenses')
order by c.relname;

select table_name, column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name in ('customer_services', 'event_budgets', 'expenses')
order by table_name, ordinal_position;
```

### Current policies

```sql
select schemaname, tablename, policyname, permissive, roles,
       cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('customer_services', 'event_budgets', 'expenses')
order by tablename, policyname;
```

### Column-level and table-level privileges

```sql
select grantee, table_schema, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'customer_services'
  and grantee in ('authenticated', 'anon')
order by grantee, privilege_type;

select grantee, table_schema, table_name, column_name, privilege_type
from information_schema.role_column_grants
where table_schema = 'public'
  and table_name = 'customer_services'
  and grantee in ('authenticated', 'anon')
order by grantee, column_name, privilege_type;
```

### RSVP RPC signatures and grants

```sql
select
  p.proname,
  pg_get_function_identity_arguments(p.oid) as arguments,
  pg_get_function_result(p.oid) as result_type,
  p.prosecdef as security_definer,
  p.proconfig as function_settings
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('get_public_rsvp_guest', 'submit_public_rsvp')
order by p.proname;

select
  routine_schema, routine_name, grantee, privilege_type
from information_schema.routine_privileges
where routine_schema = 'public'
  and routine_name in ('get_public_rsvp_guest', 'submit_public_rsvp')
order by routine_name, grantee, privilege_type;
```

Compare the results with the actual migration files in this branch. Do not assume the live schema matches Git.

## 4. Apply migration 010 in staging

Only after section 2 confirms migrations 001–009 and section 3 has been reviewed:

1. Open `supabase/migrations/202612020010_least_privilege_service_reviews_and_expense_budget_read.sql` from the `feature/full-platform-build` branch.
2. Review the full SQL and confirm it matches the intended staging project.
3. Take a staging backup/snapshot.
4. Apply migration 010 using the project's normal Supabase migration workflow (prefer the Supabase CLI linked to the staging project).
5. Confirm migration 010 appears in migration history.
6. Re-run the policy and privilege queries from section 3.

Do not apply the SQL twice manually if the migration runner reports that it has already been applied. Investigate the migration state first.

## 5. Apply migration 011 in staging

Migration 011 explicitly revokes legacy column-level UPDATE grants on `customer_services`. This is necessary because revoking a table-level UPDATE grant does not remove separately granted column privileges.

Only after the actual database has been reconciled through migrations 001–010, reviewed and backed up:

1. Review `supabase/migrations/202612020011_revoke_legacy_column_update_grants.sql`.
2. Apply it once through the migration workflow.
3. Re-run the column-level and table-level privilege queries in section 3.
4. Confirm `authenticated` has UPDATE only on `status`, `admin_note`, `reviewed_at`, and `reviewed_by` for `customer_services`.

## 6. Required authenticated-role test matrix

Use separate browser sessions or isolated test accounts. Create disposable staging records only. Never test by changing real customer data.

| Actor | Test | Expected result |
|---|---|---|
| Assigned sub-admin with `service_requests.review` | Approve a pending service request for an assigned customer | Allowed |
| Same sub-admin | Reject a pending request for an assigned customer | Allowed |
| Same sub-admin | Change `user_id`, `service_key`, `customer_note`, or other non-review fields | Denied by column privileges |
| Same sub-admin | Review a request already approved/rejected | Denied |
| Assigned sub-admin | Review a request for an unassigned customer | Denied |
| Assigned sub-admin | Set `reviewed_by` to another user's ID | Denied |
| Customer A | Resubmit their own rejected request using the customer UI | Allowed; only reviewable request fields change |
| Customer A | Change request ownership or service identity | Denied |
| Expense-tracker-only customer A | Read own budget `id,event_name` | Allowed |
| Expense-tracker-only customer A | Read other budget columns or another customer's budget | Denied |
| Expense-tracker-only customer A | Insert/update/delete a budget | Denied |
| Expense-tracker-only customer A | Create/read own expense linked to own budget | Allowed, subject to existing expense policies |
| Expense-tracker-only customer A | Read or mutate customer B's expense/budget | Denied |
| Budget-planner customer A | Existing permitted budget CRUD | Continues to work |
| Anonymous visitor | Read guest or RSVP tables directly | Denied |
| Anonymous visitor with valid guest token | Read only the authorized guest RSVP context and submit an allowed RSVP | Allowed |
| Anonymous visitor with invalid/expired/wrong guest token | Read guest context or submit RSVP | Denied |
| Anonymous visitor | Submit more than 5 RSVP updates for the same invitation/guest in one hour | Rate-limited |

For column privilege checks, verify both the UI behavior and the underlying API result. A hidden or disabled button is not an authorization control.

## 6. Suggested SQL spot-checks after applying migrations 010 and 011

### Verify authenticated cannot update the whole service table

```sql
select
  has_table_privilege('authenticated', 'public.customer_services', 'UPDATE')
    as has_table_update,
  has_column_privilege('authenticated', 'public.customer_services', 'status', 'UPDATE')
    as can_update_status,
  has_column_privilege('authenticated', 'public.customer_services', 'admin_note', 'UPDATE')
    as can_update_admin_note,
  has_column_privilege('authenticated', 'public.customer_services', 'user_id', 'UPDATE')
    as can_update_user_id,
  has_column_privilege('authenticated', 'public.customer_services', 'service_key', 'UPDATE')
    as can_update_service_key,
  has_column_privilege('authenticated', 'public.customer_services', 'customer_note', 'UPDATE')
    as can_update_customer_note;
```

Expected: table-level UPDATE is false; `status`, `admin_note`, `reviewed_at`, and `reviewed_by` are true; `id`, `user_id`, `service_key`, `customer_note`, and `requested_at` are false. If the schema uses different column names, stop and reconcile the migration with the actual schema rather than editing the query to conceal a mismatch.

### Verify the budget read policy exists

```sql
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'event_budgets'
order by policyname;
```

Expected: the migration 010 SELECT policy for expense-tracker-only access exists alongside the existing planner policies. This is a **row-level** policy, not column-level security. The customer UI limits its query to `id,event_name`, but a direct API query may still read other columns on that same customer's budget row if the role has table-level SELECT privileges. If those columns contain data that expense-tracker-only users must not see, implement and test column-level grants or a narrowly scoped RPC/view before treating this as least-privilege column access. The two-customer authenticated test is mandatory.

## 7. Browser regression tests still required

The current GitHub Actions validator checks JavaScript syntax and local HTML asset references only. It does **not** execute a browser, authenticate users, exercise RLS, or verify Storage and RPC behavior.

Run the following against staging with Playwright (or equivalent browser automation):

- Customer: login, dashboard load, create/edit/delete permitted records, rejected service request resubmission, budget/expense permissions.
- Sub-admin: assigned customer review allowed; unassigned customer review blocked; forbidden field mutation blocked.
- Super-admin: permission grant/revoke and customer assignment changes.
- Public invitation: published page loads; unpublished/private page remains inaccessible; valid guest token RSVP works; invalid token is rejected.
- Guest privacy: anonymous users cannot enumerate guests or read RSVP rows.
- Media: allowed image type/size uploads under the owner path; invalid type/oversize upload rejected; public invitation can display its public cover image.
- Responsive: mobile and desktop critical routes.
- Async UX: loading, empty, success, validation, permission-denied, network-error states.

Record test environment, test account role (not credentials), browser/version, test date, result, and evidence. Use synthetic data only.

## 8. Phase 01 exit criteria

Phase 01 is complete only when all of these are true:

- [ ] Staging migration history 001–010 reconciled with Git.
- [ ] Migrations 010 and 011 applied successfully in staging, or a documented reason explains why each is already present/not applicable.
- [ ] Table grants, column grants, RLS policies and RPC grants inspected on the actual database.
- [ ] Two-customer tenant isolation tests pass.
- [ ] Assigned/unassigned sub-admin permission tests pass.
- [ ] Expense-tracker-only and budget-planner tests pass.
- [ ] Valid/invalid guest-token RSVP and anonymous table-read tests pass.
- [ ] Browser regression suite passes on staging.
- [ ] Audit report updated with actual evidence and any accepted residual risks.

**Until these checks pass, Phase 02 and production deployment remain blocked.**
