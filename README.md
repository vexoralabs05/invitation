# Vexora Invitations
Fresh admin-operated digital invitation software service. Public template gallery; private admin email login; customer/event management, five starter templates and an editable, reusable template library, per-guest customization, individual QR and links, RSVP and budget tracking.

## Deploy
This repository is a static frontend and uses Supabase Auth/Postgres. The new additive database schema is documented in database/schema.sql, database/workspace.sql, database/templates.sql and database/payment.sql (applied to the invitation project, not the unrelated CRM). Use GitHub Actions as the Pages source; the workflow publishes only web assets. Temporarily use the default GitHub Pages project URL https://vexoralabs05.github.io/invitation/. Remove the custom domain in the Invitation repository Pages settings. Main Vexora site is not modified.

Initial admin email: the verified Vexora owner account. Login with the emailed magic link or one-time code; no shared password. The backend enforces the admin allowlist independently from UI. Existing database tables are not changed.

Guest links use random UUID bearer tokens in URL fragments. Only the specifically invited person's display fields are returned; anonymous table access is denied. Admins should only share each QR/link with its intended guest. Unpublishing an event disables all its guest links. RSVP deadlines and headcount limits are enforced server-side. Public website has WhatsApp inquiries only; no public pricing or payment gateway. Admin marks payment received before activating a customer invitation. No automated outgoing messages.

Pinned local dependencies: supabase-js 2.121.0 (MIT), qrcode-generator 2.0.4 (MIT). All customer data stays in the backend; there are no secrets in the frontend. Use a local HTTP server to preview, never file://.

Workspace includes event planning, customer records, five template styles, guest CRUD, invite links, QR downloads, RSVP, check-in by scanned/copied link, seating tables, tasks, venue, moderated photo-link gallery, approved media/music links, activity and budget analytics. Direct binary photo uploads and automated outbound messaging are not enabled.

Template artwork can be uploaded by authorized admin users to the public template-art bucket. Do not upload private customer/guest photos there. Template styling is structured data, not executable markup.
