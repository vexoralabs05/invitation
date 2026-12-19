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

## Supabase foundation
Apply `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor or with the Supabase CLI, then run `supabase/seed.sql`.
Configure the Auth Site URL as `https://invitation.vexoralabs.com.lk` and add the production and local redirect URLs.
Only the browser-safe anon/publishable key is used by the frontend. Never expose a service-role or secret key.

## Social previews
GitHub Pages is static, so default Open Graph tags are shared across invitation links. Dynamic WhatsApp previews need a future Supabase Edge Function or lightweight Worker that returns event-specific OG HTML.

## Current milestone
This commit establishes the repository/deployment foundation and database schema. The initial landing shell is temporary foundation UI; authenticated dashboards, invitation templates, event workflows and customer-facing routes are the next implementation stage.
