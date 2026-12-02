# Frontend architecture audit

Repository: vexoralabs05/invitation  
Branch audited: feature/full-platform-build  
Audit date: 2026-12-02  
Scope: frontend only. No Supabase project or database changes were made.

## Existing frontend surfaces

| Surface | Entry point | Main scripts | Current state |
|---|---|---|---|
| Marketing site | index.html, pages/features.html, pages/pricing.html | main.js, shared-layout.js | Present; needs UX and route QA |
| Authentication | pages/login.html, register.html, reset-password.html | auth.js | Direct Supabase Auth dependency |
| Customer workspace | pages/dashboard.html | customer-dashboard.js | Existing profile, services, orders, invitations, guest list, budget/expenses; direct Supabase dependency |
| Invitation editor | pages/builder.html | invitation-builder.js | Form preview, draft/publish and image upload; direct Supabase dependency |
| Public invitation | pages/invitation.html | public-invitation.js | Public invitation and RSVP; direct Supabase dependency |
| Admin workspace | pages/admin.html | admin-console.js, admin-security.js | Customer, service, order, template, access, RSVP and staff permission flows; direct Supabase dependency |
| Design catalogue | pages/designs.html | shared-layout.js | Static catalogue entry point |
| Templates | templates/classic.html, floral.html, modern.html | Template markup | Three initial template designs |

## Key findings

1. customer-dashboard.js, admin-console.js, admin-security.js, auth.js and invitation-builder.js each create their own Supabase client. There is no shared application data/service abstraction.
2. Dashboard pages have real interactions, but data reads and writes are coupled to Supabase. If the SDK/configuration is unavailable, pages stop instead of showing a usable demo workspace.
3. Customer dashboard already contains service access, orders, invitations, guests, RSVP links, CSV export, budget and expense forms. This is a foundation, not a complete event-planning product.
4. Admin UI already contains customer directory, service approvals, order status, template catalogue, customer access, RSVP export and sub-admin permission/assignment surfaces. Wider platform modules remain to be designed and implemented.
5. Invitation Builder has a live preview, draft save, publish, image validation and storage upload. Persistence and media operations are backend-dependent.
6. Current pages combine markup, styling and application logic. Shared CSS foundations exist, but the app needs a shared frontend state and service layer before expanding modules safely.

## Missing or incomplete product areas

- Customer: event switcher and event overview, checklist, seating, vendors, schedule, invitation delivery, communication, notifications, reports, billing, account settings and help.
- Admin: platform analytics, payment/refund/invoice operations, support queue, email/promotion management, audit log, system health, storage/API settings and backup controls.
- Sub-admin: complete role-scoped workspace, assigned-customer filtering and permission-aware navigation.
- Platform-wide: consistent loading/empty/error states, global search, navigation patterns, notification centre, responsive QA and accessible interaction states.

## Frontend-first implementation decision

Build a browser-only demo adapter and seeded sample workspace, then refactor pages to consume a shared service interface. Keep Supabase migrations, schema, RLS, storage configuration and production deployment out of scope until explicitly requested.

The demo adapter is for UI prototyping only. It is not authentication security, not a production database, and not suitable for real customer data. Browser local storage can be inspected or modified by the person using that browser.

## Next implementation sequence

1. Demo-mode data/auth adapter and role-based demo entry.
2. Shared frontend app shell, navigation, state, toast and modal patterns.
3. Customer dashboard: overview, event workspace, invitations, guests/RSVP, checklist, seating, vendors, schedule, budget and reports.
4. Super-admin dashboard and permission-scoped sub-admin workspace.
5. Invitation Studio and public invitation/RSVP preview.
6. Marketing/public pages and standalone planning tools.
7. Browser, responsive, accessibility and interaction QA.
8. Only after frontend sign-off: plan and approve backend reconnection.
