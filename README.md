# VEXORA LABS INVITATIONS

A separate digital invitation product by VEXORA LABS. Phase 01 is a static, responsive frontend preview built with HTML, CSS and vanilla JavaScript.

## Project structure

- `index.html` — landing page
- `pages/` — designs, features, pricing, how-it-works and account preview pages
- `templates/` — three static invitation design previews
- `assets/css/` — design system and responsive rules
- `assets/js/` — navigation and small frontend interactions
- `docs/` — architecture and phase roadmap
- `_headers` — Cloudflare Pages security/cache headers

## Run locally

No build tools or package installation are required. Open `index.html` in a browser, or run a local static server from this directory:

```bash
python -m http.server 8080
```

Then visit `http://localhost:8080`.

## Deploy to Cloudflare Pages

1. Push this project to a dedicated GitHub repository, recommended name: `vexora-invitations`.
2. In Cloudflare, create a Pages project and connect that repository.
3. Use the repository root as the build output directory. No build command is required.
4. Add `invitation.vexoralabs.com.lk` under the Pages project's Custom domains.
5. Follow the DNS record instructions shown by Cloudflare. For a subdomain, this is generally a CNAME to the assigned `*.pages.dev` hostname. Do not add a guessed target; use the exact target shown in the dashboard.

## Phase 01 scope

This is a frontend preview. Account forms are intentionally informational and do not collect credentials. RSVP, invitation editing, customer dashboards, payment processing and database features are not active in Phase 01.

## Phase 02 direction

Supabase Auth + PostgreSQL + Storage, with row-level security and server-side validation. Keep service-role keys off the client. Use guest-specific random tokens for RSVP access.

## Brand

VEXORA LABS INVITATIONS — Every Moment Deserves an Invitation.
A VEXORA LABS product.
