# Remote Supabase audit and applied changes — 2026-12-02

## Project
- Project: `vexora-invitations`
- Ref: `uddyxcvqgfcxzvkvuvgx`
- Region: `ap-southeast-1`
- Status at audit: `ACTIVE_HEALTHY`
- API URL: `https://uddyxcvqgfcxzvkvuvgx.supabase.co`

## Verified live state
- 14 application tables exist in `public`; RLS is enabled on all 14.
- Existing data was preserved. Aggregate counts at audit: profiles 3, products 4, customer_access 2, customer_services 2, audit_logs 7; invitations, guests, rsvps, orders, templates and budgets had zero rows.
- Public invitation, guest-token RSVP and RSVP submission RPCs now exist.
- `rsvp_submission_log` exists with RLS enabled and no direct client grants.
- `invitation-media` Storage bucket exists, public read enabled, max upload 5 MiB, JPEG/PNG/WebP only.
- Customer service UPDATE column grants are restricted to status/admin_note/reviewed_at/reviewed_by.
- RPC smoke tests for nonexistent slugs returned null as expected.
- No customer records or user accounts were created, edited or deleted during the audit.

## Remote migration history recorded by Supabase
| Version | Name |
|---|---|
| 20261201223914 | security_hardening |
| 20261201223938 | revoke_trigger_function_execute |
| 20261202051502 | public_invitation_rsvp_rpc |
| 20261202051504 | rsvp_abuse_controls |
| 20261202051506 | invitation_media_storage |
| 20261202051509 | secure_guest_rsvp_tokens |
| 20261202051511 | revoke_legacy_column_update_grants |
| 20261202051551 | invitation_media_service_entitlement |

The matching SQL for the final media-entitlement migration is stored at `supabase/migrations/20261202051551_invitation_media_service_entitlement.sql`.

## Important deployment blocker
The repository's existing migrations `202611300001` and `202612010001` through `202612020011` do not have matching entries in the remote migration history. Several schema objects already exist because earlier changes were applied outside the tracked migration chain. Do **not** run `supabase db push` or reset this production database until every existing migration is reconciled and verified. Migration history must not be guessed or blindly marked applied.

## Security follow-up
Supabase advisors still report:
- Leaked password protection disabled.
- Existing SECURITY DEFINER helper functions executable by authenticated users.
- The three public RSVP RPCs are SECURITY DEFINER and executable by anon/authenticated intentionally: public invitation rendering and capability-token RSVP require this. Their EXECUTE privilege is not granted to PUBLIC; they use an empty search_path and validate the public invitation state and per-guest token.
- Mutable search_path warning on the pre-existing `public.set_updated_at` function.
- Multiple permissive policy performance warnings.

Review each function/policy before changing it; do not revoke the public RSVP RPCs without replacing the public RSVP architecture.

## Edge Functions
- `create-sub-admin` is active with JWT verification enabled. The deployed implementation redirects invitees to `/pages/reset-password.html`, while the repository version currently redirects to `/pages/login.html`. Review and align deliberately before redeploying.
- A separate sample function `clever-processor` is also active. It is not used by the current frontend and should be reviewed for removal later.

## Frontend and hosting
- Frontend Supabase URL and publishable key in `assets/js/supabase-config.js` match the audited project.
- Frontend code is in branch `feature/full-platform-build`.
- At audit time the repository exposes only that branch; no `main` branch or Cloudflare Pages deployment workflow is present in the repository.
- Supabase database changes are live, but the website deployment and end-to-end browser tests have not been verified. Do not describe the whole platform as production-launched yet.
