# Vexora Invitations
Fresh admin-operated digital invitation software service. Public template gallery, private admin email login; customer/event management, eight starter templates and an editable, reusable template library, per-guest customization, individual QR and links, RSVP and budget tracking.

## Deploy
This repository is a static frontend and uses Supabase Auth/Postgres. The new additive database schema is documented in database/schema.sql, database/workspace.sql, database/templates.sql database/payment.sql and database/atelier.sql (applied to the invitation project, not the unrelated CRM). Use GitHub Actions as the Pages source; the workflow publishes only web assets. Temporarily use the default GitHub Pages project URL https://vexoralabs05.github.io/invitation/. Remove the custom domain in the Invitation repository Pages settings. Main Vexora site is not modified.

Initial admin email: the verified Vexora owner account. Login with the emailed magic link or one-time code; no shared password. The backend enforces the admin allowlist independently from UI. Pre-register and verify each administrator in Auth before adding them to the allowlist. The email login screen requests sign-in only.

**Customer authentication prerequisites:** Set the hosted Supabase Auth Site URL to the canonical published invitation URL. Verify exact allowed redirect URLs for both `https://vexoralabs05.github.io/invitation/?customer=1` and `https://vexoralabs05.github.io/invitation/?admin=1`. Use the query marker (not an application hash) so the auth SDK can consume the magic-link fragment independently of app routing. If a custom domain is adopted, verify and update the allowed canonical URLs before switching. The default Supabase SMTP sender is restricted to organization-team recipients; public customer sign-up requires an authorized production email provider and verified SMTP configuration. Do not put SMTP credentials into this repository. See https://supabase.com/docs/guides/auth/auth-smtp and https://supabase.com/docs/guides/auth/redirect-urls.

Guest links use random UUID bearer tokens in URL fragments. Only the specifically invited person's display fields are returned; anonymous table access is denied. Admins should only share each QR/link with its intended guest. Unpublishing an event disables all its guest links. RSVP deadlines and headcount limits are enforced server-side. Public website has WhatsApp inquiries only; no public pricing or payment gateway. Admin marks payment received before activating a customer invitation. No automated outgoing messages.

Pinned local dependencies: supabase-js 2.121.0 (MIT), qrcode-generator 2.0.4 (MIT). All customer data stays in the backend; there are no secrets in the frontend. Use a local HTTP server to preview, never file://.

Workspace includes event planning, customer records, five template styles, guest CRUD, invite links, QR downloads, RSVP, check-in by scanned/copied link, seating tables, tasks, venue, moderated photo-link gallery, approved media/music links, activity and budget analytics. Direct binary photo uploads and automated outbound messaging are not enabled.

Template artwork can be uploaded by authorized admin users to the public template-art bucket. Do not upload private customer/guest photos there. Template styling is structured data, not executable markup.

## Invitation operations
The preview uses local form fields. Its WhatsApp link contains only the design name. For a lost link or printed pass, select Guests → QR / Link → Replace link and QR. Verify the recipient before sharing the new link. The previous link will stop working for new requests. Previously viewed or downloaded copies cannot be recalled. Protect exported backups as they include personal data and active links.

Deadlines use the event time zone and include the selected day. Leaving the deadline blank allows replies through the event date. Review seating again after RSVP changes.

**Bulk guest import:** Guest management → Import CSV → download the five-column template. Save UTF-8 CSV, up to 200 guests (256 KB) at a time. Preview the selected event and guest records, confirm, then save. Duplicate matching names/contact records are rejected before a single atomic insert; the import creates pending guests only. Review the guest list before retrying an interrupted import. No messages are sent.

## Checks
- Run `node --check app.js`, then `npm install --no-save --ignore-scripts playwright@1.57.0` and `node tests/browser.cjs` on a machine with Chrome. The suite uses synthetic records and a loopback-only test server.
- Use `database/verify-atelier.sql` in a single transaction after the migration. Its test rows are rolled back.
- Only web assets are included in the Pages artifact. Keep the Supabase service key out of the repository.
