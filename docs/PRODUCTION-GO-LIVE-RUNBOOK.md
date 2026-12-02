# VEXORA Invitations — Production Go-Live Runbook

**Current state:** preparation only. No live Supabase migration, Edge Function deployment, Cloudflare production deployment, or DNS change is performed by this document.

## Known project settings

- Supabase project ref: `uddyxcvqgfcxzvkvuvgx`
- Supabase project URL: `https://uddyxcvqgfcxzvkvuvgx.supabase.co`
- Frontend origin: `https://invitation.vexoralabs.com.lk`
- Git repository: `vexoralabs05/invitation`
- Current development branch: `feature/full-platform-build`

The browser publishable key in `assets/js/supabase-config.js` is designed to be public. Never place a Supabase secret/service-role key in frontend code, Git history, or screenshots.

## Gate 1 — Reconcile the live database

Do not push the repository migrations blindly. The original baseline is `supabase/schema.sql`, while the tracked migration chain starts with `202611300001_core_platform.sql`. The existing hosted project has previously been observed with a partially applied schema and migration history that did not conclusively represent all manual SQL Editor changes.

Required before any mutation:

1. Take a current Supabase backup/snapshot.
2. Run the read-only checks in `PHASE-01-STAGING-VERIFICATION.md`.
3. Compare actual tables, columns, triggers, functions, grants, RLS policies, Storage buckets/policies and migration history against every migration.
4. Establish whether the original baseline schema was applied and whether each migration 001–011 is fully or partially present.
5. Resolve any drift with an explicit, reviewed reconciliation plan. Never insert migration-history rows merely to make the list appear complete.
6. Run all pending changes on a staging project first.

**Stop** if the baseline or any migration is partially applied, if existing customer data may be affected, or if the migration list does not match the actual schema.

## Gate 2 — Staging database and security

Apply only the migrations confirmed pending, in dependency order. Use the Supabase CLI with the correct staging target. Review the exact dry-run output before applying. Do not run `db reset` against production.

Required test coverage:

- Customer signup, email confirmation, login, logout and password recovery.
- Customer tenant isolation across profiles, invitations, guests, budgets and expenses.
- Super-admin role and sub-admin permission/assignment boundaries.
- Public published invitation lookup.
- Valid and invalid guest-token RSVP submission, rate limiting and guest privacy.
- Owner-only invitation media upload/update/delete and public cover image display.
- Edge Function authorization and CORS allowlist.

## Gate 3 — Supabase production configuration

In Supabase Dashboard, verify:

- Authentication Site URL: `https://invitation.vexoralabs.com.lk`
- Redirect allowlist includes:
  - `https://invitation.vexoralabs.com.lk/pages/login.html`
  - `https://invitation.vexoralabs.com.lk/pages/reset-password.html`
- Email confirmation and password recovery templates link to the correct production origin.
- SMTP/email delivery is configured and tested (default shared email limits are not a launch-grade mail service).
- Edge Function `create-sub-admin` is deployed.
- Edge Function secrets are set server-side:
  - `APP_BASE_URL=https://invitation.vexoralabs.com.lk`
  - `ALLOWED_ORIGINS=https://invitation.vexoralabs.com.lk`
  - Supabase-provided URL/anon/service-role secrets are configured by the platform. Never copy the service-role key into the browser.
- Storage bucket `invitation-media` and its policies match migration 008.

## Gate 4 — Frontend release

1. Run the GitHub Actions validation.
2. Run browser E2E tests against staging, not demo mode.
3. Verify production build has no demo login controls or active demo mode. The demo adapter should remain inert unless the browser explicitly opted into demo mode; do not give demo accounts production access.
4. Verify all navigation, forms, file upload, public invitation, RSVP, responsive layout, 404 handling and error states.
5. Confirm Cloudflare Pages project uses the intended repository and production branch. Do not change the production branch or domain settings without an approved release.
6. Deploy a preview first. Test it using the production-like staging backend.
7. Approve production deployment only after all gates pass.

## Gate 5 — Post-launch monitoring

- Test signup/login, password recovery, invitation publication, guest RSVP and admin workflows from a clean browser.
- Monitor Supabase Auth, Postgres, Storage and Edge Function logs.
- Monitor Cloudflare Pages deployment and browser console/network errors.
- Confirm backups and a rollback path.
- Keep a release record: commit SHA, migration versions, deployment ID, test evidence and rollback owner.

## Current blocker

The connected development environment can inspect and update the GitHub repository, but it does not have an authenticated Supabase project-management/database session or Cloudflare Pages deployment session. Therefore it cannot truthfully claim that remote migrations, secrets, Edge Functions, DNS or production hosting have been changed. The project owner must authorize/configure those external actions through their own connected account or CLI workflow.
