# Architecture

## Product boundary

VEXORA LABS INVITATIONS is an independent product with its own repository, deployment and visual identity. It must not share runtime files or deployment configuration with the main VEXORA LABS website.

## Phase 01: static frontend

- HTML5 pages with semantic structure.
- CSS custom properties for colour, typography and spacing.
- Vanilla JavaScript for responsive navigation and progressive enhancement.
- Static template previews; no user data is collected.
- Cloudflare Pages hosting with a dedicated custom subdomain.

## Phase 02: application backend

- Supabase Auth for customer identity.
- PostgreSQL for profiles, invitations, events, guests and RSVP records.
- Supabase Storage for invitation media, with upload validation and quotas.
- Row Level Security on every customer-owned table.
- Cloudflare Pages Functions or Workers for privileged operations, webhook handling and token validation.

## Planned domain model

- profiles: customer profile and role.
- invitations: owner, slug, template, publication state and event metadata.
- invitation_sections: editable page content and ordering.
- events: one or more event sessions attached to an invitation.
- guests: host-owned guest records.
- guest_tokens: random, revocable, expiring guest access tokens.
- rsvps: attendance status, attendee count and guest message.
- media_assets: owner, invitation, object path and metadata.
- plans / subscriptions / payments: later billing implementation.

## Security requirements

1. Enable RLS on all tables exposed to the client.
2. A customer can only read or modify records they own.
3. Never expose the Supabase service-role key in browser code.
4. Store only hashed guest tokens where practical; generate high-entropy tokens and support revocation.
5. Validate all uploads by MIME type, size and actual file content where possible.
6. Rate-limit public RSVP submissions and validate token-to-guest association server-side.
7. Keep audit records for sensitive account and invitation changes.
8. Use a tested backup/export process before production customer onboarding.

## Deployment

Dedicated GitHub repository -> Cloudflare Pages Git integration -> custom subdomain `invitation.vexoralabs.com.lk`.

For a subdomain, add the domain through the Cloudflare Pages dashboard first, then configure the exact CNAME target Cloudflare provides at the DNS host. Avoid changing apex-domain nameservers solely for this subdomain deployment.
