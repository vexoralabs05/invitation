# VEXORA Invitations - Supabase setup

This project uses Supabase Auth and PostgreSQL. The Cloudflare Worker remains the website host.

## 1. Create a Supabase project
1. Create a project in the Supabase dashboard.
2. Open **Project Settings -> API**.
3. Copy the Project URL and the public anon/publishable key.
4. Add those two public values to `assets/js/supabase-config.js`.

Do not copy, publish, or put the `service_role` key in frontend JavaScript, HTML, GitHub, or a browser environment.

## 2. Create the database
1. Open **SQL Editor** in the Supabase dashboard.
2. Open `supabase/schema.sql` from this repository.
3. Run the SQL.
4. Confirm that the `profiles`, `invitations`, `guests`, and `rsvps` tables exist.

## 3. Configure authentication
In **Authentication -> URL Configuration**, set:
- Site URL: `https://invitation.vexoralabs.com.lk`
- Add the production login/reset callback URLs used by the site to the Redirect URLs allow-list.

In **Authentication -> Providers**, enable Email. Decide whether email confirmation is required before launch.

## 4. Security notes
- Row Level Security is enabled on all application tables by the schema.
- Customer data is scoped to the authenticated owner.
- The schema intentionally does not grant anonymous RSVP writes. Public RSVP submission must be implemented through a server-side endpoint with input validation and rate limiting.
- Do not disable RLS to make the frontend appear to work.
- Admin role assignment must only be performed through a trusted server-side process; never allow a user to promote their own profile.
