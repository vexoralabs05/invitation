# Product roadmap and delivery status

This roadmap reflects the implementation on `feature/full-platform-build`. A checked implementation item does not mean it has passed live staging acceptance or is deployed to production.

## Phase 01 — Brand and public frontend
- [x] Separate product identity and responsive public website
- [x] Design gallery and three invitation previews
- [x] Features, pricing and how-it-works pages
- [x] Security headers and Cloudflare Pages deployment guide
- [ ] Owner content review and final legal copy
- [ ] Cloudflare Pages production project, domain and DNS verification

## Phase 02 — Accounts and data foundation
- [x] Supabase browser client configuration (public key only)
- [x] Email/password registration and login
- [x] Password reset and password update flow
- [x] Customer profile and role model
- [x] Core PostgreSQL schema and additive migrations
- [x] RLS policies for customer ownership and scoped staff access
- [ ] Apply all migrations to staging and run role-isolation tests
- [ ] Configure production SMTP, Auth URLs and recovery email delivery
- [x] Public invitation media bucket with owner-restricted uploads and 5 MB image limit
- [x] Least-privilege service-review column grants and expense-tracker budget lookup policy (migration 010; staging verification pending)

## Phase 03 — Invitation builder and public delivery
- [x] Three initial design styles and live preview
- [x] Invitation draft creation and editing
- [x] Draft persistence and public publishing
- [x] Custom public slugs
- [x] Event details and optional cover-photo URL
- [x] Public invitation RPC returns an allow-listed set of fields
- [x] Upload invitation cover images to customer-scoped Supabase Storage
- [ ] Add gallery/media uploads and venue map integration
- [x] Public renderer applies Classic, Floral and Modern template themes
- [ ] Add share-card metadata and social preview QA

## Phase 04 — Guest and RSVP management
- [x] Customer guest list: add, edit and remove guests
- [x] Guest list CSV export with spreadsheet formula-injection mitigation
- [x] Public RSVP form and server-side input validation
- [x] Guest-token RSVP updates and per-guest throttling (migration 009)
- [x] Admin RSVP analytics and CSV export
- [ ] Guest editing, bulk CSV import and duplicate handling UX
- [x] Secure individual guest RSVP links using random guest tokens
- [ ] Email/WhatsApp invitation delivery and reminders
- [ ] Cloudflare Turnstile verification and IP-based edge rate limiting
- [ ] Test anonymous RSVP abuse cases and personal-data retention

## Phase 05 — Customer and admin operations
- [x] Customer dashboard and service requests
- [x] Design order requests and status management
- [x] Event budget and expense tracking
- [x] Super-admin / sub-admin hierarchy
- [x] Sub-admin permission grants and customer assignments
- [x] Scoped database policies for operational data
- [ ] Dedicated customer profile/history and audit log
- [ ] Admin guest management and customer activity views
- [ ] Full mobile and accessibility QA

## Phase 06 — Billing, launch and operations
- [ ] Select and confirm payment provider (e.g. PayHere or Stripe)
- [ ] Implement checkout, signed webhook verification and payment records
- [ ] Grant/revoke entitlements only from trusted verified payment events
- [ ] Pricing plans, invoices/receipts, refunds and cancellation rules
- [ ] Terms, privacy, data retention and deletion workflows
- [ ] Automated database backup/restore test and monitoring
- [ ] End-to-end tests using separate customer, sub-admin and super-admin accounts
- [ ] Production readiness review, owner approval and controlled release

## Release rule

Do not describe the platform as production-ready until staging migrations, RLS isolation tests, Auth email delivery, browser acceptance tests, public RSVP abuse controls and the actual Cloudflare Pages deployment have all been verified. Payment functionality must remain labelled unavailable until a provider integration is implemented and tested.
