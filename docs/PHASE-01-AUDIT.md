# Phase 01 — Repository, Database and Security Audit

Audit date: 2026-12-02  
Repository: `vexoralabs05/invitation`  
Audited ref: `feature/full-platform-build`  
Audited HEAD: `98bc40ef2694d2f2fb5740ae59b0be00776f6b79`

## Scope and evidence

This is a repository-level static audit of the GitHub tree, HTML/CSS/JavaScript, Supabase schema and migrations, Edge Function, documentation, branch refs, pull requests and GitHub Actions. It does not represent a live Supabase database inspection or browser end-to-end test.

Files reviewed include all tracked application routes, application JavaScript, shared/dashboard CSS, all 12 SQL schema/migration files, `create-sub-admin`, CI workflow, validation script and setup/architecture/roadmap/release documentation.

## Repository state

- GitHub default branch: `feature/full-platform-build`.
- `feature/full-platform-build` HEAD: `98bc40ef2694d2f2fb5740ae59b0be00776f6b79`.
- `security-platform-phase1` HEAD: `4ed80558cdb2bb7e7814963707e8b910a73e35bb`; feature branch is 73 commits ahead and 0 behind this base.
- `main` HEAD: `a9b5602859ea92b645c23230e575312d5490f088`; feature and main have diverged (feature is 74 commits ahead and 3 behind). Do not merge or reset either branch without reviewing the three main-only commits.
- PR #3 is **closed, unmerged, and still marked draft**. Its recorded head is `11377f2db795857b33279deab451fc4d6c4efd8b`, which is behind the current feature branch HEAD. Do not treat PR #3 as the active review of the current branch.
- All three branch refs are reported unprotected.
- A remote GitHub API cannot report the state of a developer's local working tree; local `git status` remains unverified.
- GitHub Actions run 46808087861 for the audited HEAD completed successfully. The workflow runs only JavaScript syntax parsing and local HTML script/link asset checks.

## Findings

### High

1. **Sub-admin service-review policy is row-scoped but not column-scoped.**  
   Migration `202612020007_limit_service_review_policy.sql` narrows the earlier `FOR ALL` policy to `UPDATE`, but the authenticated role retains table-level UPDATE from the earlier grants. The policy checks that the sub-admin has `service_requests.review` for the row's customer, but does not constrain changed columns or preserve immutable request fields. A permitted sub-admin can potentially alter fields beyond the intended review outcome, such as `service_key`, `user_id` (within the assigned-customer predicate), or customer-supplied data. Replace broad UPDATE grants with least-privilege column grants and/or a guarded database function/trigger; add negative RLS tests.

2. **Live database migration and RLS state is unverified.**  
   Repository documentation requires the complete migration chain through `202612020009_secure_guest_rsvp_tokens.sql` to be applied and tested in staging. The repository does not prove that any migration has been applied to the connected Supabase project. In particular, migration 009 replaces the earlier email-based public RSVP RPC with guest-token validation. Do not enable production RSVP until the live function definition and anonymous grants are verified.

### Medium

3. **Expense-tracker-only entitlement currently conflicts with RLS.**  
   The latest change allows the expense tracker UI to appear when only `expense_tracker` is approved, but `loadBudgets()` still selects `event_budgets`. The customer budget SELECT policy requires `event_budget`; therefore an expense-tracker-only customer cannot load the budgets needed to attach expenses. The product entitlement model and RLS policy need a deliberate dependency decision and matching UI behavior.

4. **Public media bucket is public-read by design.**  
   Migration `202612020008_invitation_media_storage.sql` creates a public bucket. This is acceptable only for assets intentionally public on invitation pages. It is not suitable for private galleries, confidential uploads or guest-contributed media without a separate private-storage design and access controls.

5. **Automated validation is too narrow for the acceptance criteria.**  
   CI checks JavaScript syntax and local HTML script/link references. It does not test runtime event handlers, forms, browser navigation, Supabase RPC behavior, RLS isolation, Storage policies, responsive layouts, accessibility or failure states. Passing CI must not be described as full functional verification.

6. **Documentation is inconsistent with implementation.**  
   `docs/ARCHITECTURE.md` and `README.md` still state that invitation media uploads/storage are not implemented, although the builder and migration 008 implement cover-image uploads. Update these documents after the architecture and implementation are reconciled.

7. **Review workflow is stale.**  
   PR #3 is closed and its head SHA does not match the current feature branch. Reconcile the review strategy only after branch differences are understood. No merge or deployment was performed during this audit.

### Product and architecture gaps

8. **The current data model is not yet organization-based multi-tenant SaaS.**  
   Current customer ownership is primarily keyed by `user_id`; there are no `organizations` or `organization_members` entities. Event data is embedded in `invitations`, rather than represented by a separate event lifecycle model.

9. **The current dashboards are operational foundations, not the complete specified applications.**  
   Customer workspace currently covers service requests, orders, invitations, guest CRUD/export and basic budgets/expenses. It does not yet provide the requested event, seating, checklist, vendors, schedule, gallery, communications, notifications, subscription, billing, full analytics or reporting modules. Admin workspace covers customers, service requests, orders, templates, product access, staff permissions/assignments and RSVP export, but not the full platform operations, billing, support, audit, system-health or backup consoles.

10. **Public website and localization scope is incomplete.**  
    Existing public pages include home, designs, features, how-it-works and pricing, plus account pages. Dedicated About, Contact, FAQ, Terms and Privacy pages are not present. The current HTML is English-first and no Sinhala/Tamil localization framework was found.

11. **Payments and outbound communication are not implemented.**  
    No provider checkout, signed payment webhook, refunds, invoice engine, email invitation delivery or authorized WhatsApp integration was found. Order status must not be treated as proof of payment or entitlement.

## Verified positive controls

- No service-role key was found in the reviewed browser configuration; the browser config contains the Supabase project URL and public publishable key only.
- The sub-admin Edge Function reads the service-role key from server environment variables and checks the caller's authenticated profile is `super_admin` before provisioning staff.
- Customer ownership and staff assignment checks are represented in PostgreSQL RLS policies.
- Public invitation reads use an allow-listed RPC; guest/RSVP table reads are not granted to anonymous users in the reviewed migrations.
- The latest public RSVP RPC requires a per-guest token, validates guest identity, and applies a per-guest/email submission window.
- Guest CSV export applies spreadsheet formula-injection mitigation.
- Public invitation rendering uses text nodes/textContent for invitation text rather than injecting invitation fields as HTML.

## Phase 01 status

**Repository inventory and static review: completed.**  
**Live Supabase schema/policy verification: blocked pending authorized staging/live project inspection.**  
**Browser and role-isolation acceptance tests: not run.**  
**Phase 01: not complete until the High findings are resolved or formally accepted and live database/RLS verification is performed.**

## Recommended remediation order

1. Restrict service-request UPDATE to reviewable columns and add SQL tests proving sub-admins cannot mutate immutable fields or affect unassigned customers.
2. Verify migration history, actual table definitions, grants, policies, RPC definitions and Storage policies in a dedicated staging Supabase project.
3. Resolve the expense-tracker entitlement/RLS dependency and test all entitlement combinations.
4. Add SQL/RLS regression tests and browser end-to-end tests for customer, sub-admin, super-admin and anonymous guest flows.
5. Reconcile stale docs and the closed/stale PR workflow.
6. Only then close Phase 01 and begin the shared design-system architecture phase.
