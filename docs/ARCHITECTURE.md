# VEXORA Invitations — application architecture

## Product boundary

VEXORA LABS INVITATIONS is a standalone product with its own repository, deployment and visual identity.

## Current architecture

- **Frontend:** static HTML, CSS and vanilla JavaScript.
- **Identity:** Supabase Auth email/password.
- **Database:** Supabase PostgreSQL.
- **Authorization:** PostgreSQL Row Level Security, product/service entitlements, super-admin hierarchy, sub-admin permission grants and customer assignments.
- **Public delivery:** restricted PostgreSQL RPC for published invitation details and RSVP submissions.
- **Staff provisioning:** Supabase Edge Function `create-sub-admin`.
- **Hosting target:** Cloudflare Pages.

The frontend uses the Supabase public publishable/anon key only. All ownership and authorization decisions must be enforced in PostgreSQL RLS or trusted server-side functions, not by UI visibility.

## Implemented domain model

- `profiles`: customer, sub-admin and super-admin identity/role.
- `invitations`: owner, slug, template, event metadata, publication and RSVP flags.
- `guests`: invitation-owned guest records.
- `rsvps`: guest attendance responses.
- `products` and `customer_access`: product catalogue and time-limited entitlements.
- `orders`: customer design/service requests and operational order state.
- `templates`: registered static template metadata and publication state.
- `customer_services`: service requests and approvals.
- `event_budgets` and `budget_expenses`: customer finance tools.
- `admin_permissions` and `admin_customer_assignments`: scoped staff access.
- `rsvp_submission_log`: private RSVP rate-limit records.

## Authorization model

1. Customers can access only their own records.
2. Super-admins have global operational access and manage staff/global configuration.
3. Sub-admins have no access by default. Each must have both a permission grant and an assignment to a customer.
4. RLS is the final enforcement layer. Client-side hidden controls are usability only.
5. Public visitors can read only the explicit invitation fields returned by the public RPC.
6. Anonymous RSVP submissions are accepted only through the validated RSVP RPC; guest and RSVP tables remain private.

## Current limitations / release work

- Payment gateway checkout, webhook verification and automatic entitlement fulfilment are not implemented.
- Customer-owned invitation cover-image uploads are implemented through the public `invitation-media` bucket with owner-scoped write policies and a 5 MB MIME allow-list. The bucket is public-read by design; private galleries, guest-contributed media, per-organization quotas and private asset access are not implemented.
- RSVP email delivery/invitation sending is not implemented.
- Turnstile token verification and IP-based edge rate limiting remain pre-launch work.
- Audit/activity log storage and UI are not implemented; `activity.view` is reserved.
- Automated browser end-to-end tests and live staging acceptance tests remain required.

## Deployment

GitHub development branch → reviewed pull request → approved release branch → Cloudflare Pages. Keep staging and production Supabase projects separate. Use the Pages configuration documented in `docs/CLOUDFLARE-PAGES-SETUP.md`.
