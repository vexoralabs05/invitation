# Vexora Labs Digital Invitations

Multi-tenant digital invitation and event-management SaaS for weddings and birthdays.

## Stack
React 19, Vite, TypeScript, Tailwind CSS, React Router, Supabase Auth/Postgres/Storage/Realtime, React Hook Form, Zod, Framer Motion and Recharts.

## Local development
1. Install Node.js 20 or later.
2. Copy `.env.example` to `.env.local`.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Run `npm install`, then `npm run dev`.

## GitHub Pages
- Repository: `vexoralabs05/invitation`
- Domain: `invitation.vexoralabs.com.lk`
- Set GitHub Actions repository secrets: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- In Settings → Pages, select **GitHub Actions** as the deployment source.
- DNS: configure the custom domain CNAME to `vexoralabs05.github.io`.
- The workflow creates a lockfile in CI before running `npm ci`; commit a generated `package-lock.json` once dependencies have been installed locally.

## Supabase integration
The current Supabase project already contains an earlier schema with overlapping table names and RLS enabled. **Do not apply the new initial schema or seed file to that database yet.** The new schema must first be reconciled with the existing tables and access policies in a reviewed migration. The current frontend uses Supabase Auth only when the two public client environment values are configured.

Set the following GitHub Actions repository secrets under Settings → Secrets and variables → Actions:
- `VITE_SUPABASE_URL`: the project's API URL.
- `VITE_SUPABASE_ANON_KEY`: the browser-safe anon/publishable key.

Never expose a service-role or secret key in the browser or GitHub Pages build.

## Social previews
GitHub Pages is static, so default Open Graph tags are shared across invitation links. Dynamic WhatsApp previews need a future Supabase Edge Function or lightweight Worker that returns event-specific OG HTML.

## Current milestone
The public landing page, six design previews, template filtering, Supabase email/password sign-up and sign-in UI, session-aware navigation, and a protected account placeholder are implemented. The account workspace, event editor, guest management, RSVP workflows, admin console, storage, and database integration are not complete yet. The database schema is intentionally not applied until the existing project schema and RLS policies have been reconciled.
