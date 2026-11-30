# VEXORA Invitations - Supabase setup

Supabase is the primary backend for authentication and PostgreSQL data. Cloudflare Workers remains the static website host.

## 1. Configure the Supabase browser client
1. Create/open the Supabase project.
2. Open **Project Settings -> API**.
3. Copy the Project URL and the public anon/publishable key.
4. Add those values to `assets/js/supabase-config.js`.

Only the public anon/publishable key belongs in browser code. NEVER put a `service_role` or secret key in JavaScript, HTML, GitHub, or a browser environment.

## 2. Create the database (in order)
1. Open **SQL Editor** in the Supabase dashboard.
2. Run `supabase/schema.sql` first.
3. Then run `supabase/migrations/202611300001_core_platform.sql`.
4. Confirm these tables exist:
   - `profiles`, `invitations`, `guests`, `rsvps`
   - `products`, `customer_access`, `orders`, `templates`
5. Confirm the four initial product records exist in `products`.

The migration is additive and keeps the original tables/data. Do not drop tables or disable Row Level Security.

## 3. Configure authentication
In **Authentication -> URL Configuration**:
- Site URL: `https://invitation.vexoralabs.com.lk`
- Add the production login and password-reset callback URLs to the Redirect URLs allow-list.

In **Authentication -> Providers**, enable Email. Decide whether email confirmation is required before launch.

## 4. Assign the first admin securely
1. Register the intended admin account through the website.
2. Confirm its email if email confirmation is enabled.
3. In Supabase SQL Editor (trusted project owner only), run the following after replacing the email:

```sql
update public.profiles
set role = 'admin'
where email = 'your-admin-email@example.com';
```

Never add an admin registration form or allow a browser client to update `profiles.role`. The customer profile policy prevents self-promotion. Admin role assignment is a trusted operator action only.

## 5. Access and order workflow
- Public visitors can read active products and published templates.
- Customers can register, create their own order requests, and read their own orders.
- An order being marked paid does NOT automatically grant product access.
- Admins separately grant `customer_access.can_create` and `customer_access.rsvp_enabled` for each product.
- Customers can create/update invitations only when the matching product permission is active and not expired.
- RSVP access is independently checked; customers cannot turn it on by editing their invitation.
- Admins manage products, orders, templates, access grants, and operational customer records.

## 6. Template publishing
Template metadata is stored in `public.templates`. The `html_path` field points to the standalone HTML file in the GitHub repository. Only published templates are visible publicly. Actual HTML upload/preview/publish controls will be connected in the admin module.

## 7. RSVP security
Public RSVP submissions are intentionally NOT allowed directly from anonymous browser clients. Implement them through a Supabase Edge Function that validates a guest invitation token, validates response/guest count, applies rate limits, and writes using server-side credentials. Keep the service-role secret in Edge Function secrets only. Never expose guest phone/email lists publicly.

## 8. Important security rules
- RLS must remain enabled on every application table.
- Never use the service-role key in frontend code.
- Never trust a client-supplied user ID for ownership; derive identity from the authenticated session.
- Payment/order status and product entitlement are separate concepts.
- Do not grant public read access to profiles, guests, orders, access grants, or RSVP records.
