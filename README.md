# VEXORA LABS INVITATIONS

A standalone digital invitation and event-management platform by VEXORA LABS.

**Current development branch:** `feature/full-platform-build`  
**Historical review PR:** [#3](https://github.com/vexoralabs05/invitation/pull/3) (closed, unmerged; its head is behind the current branch)  
**Production status:** Not approved for production. Apply and verify the Supabase migrations in staging before release.

## Platform stack

- Frontend: HTML5, CSS and vanilla JavaScript.
- Authentication and database: Supabase Auth + PostgreSQL.
- Authorization: Row Level Security (RLS), customer entitlements, super-admin/sub-admin permissions and customer assignments.
- Hosting target: Cloudflare Pages (static site; no Wrangler Workers preview command is required).
- Server-side staff provisioning: Supabase Edge Function `create-sub-admin`.

The browser client uses only the Supabase project URL and public publishable/anon key from `assets/js/supabase-config.js`. Never place a service-role or secret key in frontend files.

## Main routes

- `index.html` — public landing page.
- `pages/designs.html`, `pages/features.html`, `pages/pricing.html`, `pages/how-it-works.html` — public product information.
- `pages/register.html`, `pages/login.html`, `pages/reset-password.html` — account lifecycle.
- `pages/dashboard.html` — customer workspace, service requests, orders, invitations and event finance tools.
- `pages/builder.html` — create/edit invitation drafts, live preview and publish.
- `pages/invitation.html` — public invitation and RSVP experience.
- `pages/admin.html` — super-admin and scoped sub-admin operations.
- `templates/` — static design previews.

## Local development

No frontend build step is required. Run a local static server from the repository root:

```bash
python -m http.server 8080
```

Open `http://localhost:8080`. Configure the Supabase project and redirect URLs before testing account features.

## Supabase setup

Follow [docs/SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md) and [docs/ADMIN-SETUP.md](docs/ADMIN-SETUP.md). Apply migrations in order to a staging project first. Never blindly rerun migrations against a database that may already contain their changes.

## Cloudflare Pages

Follow [docs/CLOUDFLARE-PAGES-SETUP.md](docs/CLOUDFLARE-PAGES-SETUP.md). This is a static site: use an empty build command and repository root `.` as the output directory. Do not configure `npx wrangler preview` as the Pages build command.

## Implemented application areas

- Email/password registration, login and password recovery.
- Customer workspace and service requests.
- Invitation draft creation, editing, live preview and publishing.
- Public invitation delivery through a restricted database RPC.
- Public RSVP submission with input validation, guest-specific tokens and per-guest throttling.
- RSVP analytics and CSV export with spreadsheet-formula injection mitigation.
- Super-admin staff provisioning, sub-admin permissions and customer assignments.
- Customer event budgets and expense tracking, gated by approved services.

## Release blockers / external configuration

The code repository cannot independently apply SQL to your Supabase project, configure Auth email delivery, deploy Edge Functions, set Cloudflare Pages dashboard settings, or verify live payment credentials. These are explicit release tasks. Payment gateway checkout/webhooks, private gallery and guest-contributed media, Turnstile server verification, and end-to-end browser tests must be completed or explicitly scoped out before claiming production readiness. Customer cover-image uploads are implemented, but the bucket is public-read and must not store confidential images.

## Development rules

1. Continue on `feature/full-platform-build`.
2. PR #3 is closed and unmerged with a head SHA behind the current feature branch. Do not treat it as the active review. Create a current review PR only after Phase 01 findings are resolved and the branch strategy is confirmed.
3. Do not merge into `security-platform-phase1` or change Cloudflare's production branch without owner approval.
4. Test with separate customer, sub-admin and super-admin accounts.
5. Treat database RLS as the security boundary; hiding buttons in JavaScript is not authorization.
