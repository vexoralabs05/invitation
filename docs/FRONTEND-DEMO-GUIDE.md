# Frontend demo mode

Demo mode is intended for frontend review and interaction testing only. It does not connect to Supabase and does not create real accounts, emails, uploads, payments or customer records.

## Start

Open the login page with the demo query parameter:

- /pages/login.html?demo=1

Choose one of the three demo roles on the login screen.

| Role | Email | Password |
|---|---|---|
| Customer | customer@vexora.demo | Demo1234! |
| Super Admin | admin@vexora.demo | Demo1234! |
| Sub-admin | staff@vexora.demo | Demo1234! |

The selected role is stored in this browser and redirects to its dashboard. The sample workspace includes one customer, a published invitation, three guests, RSVP responses, sample orders, service access, templates, event budget and expenses, and a sub-admin assignment.

## Persistence and reset

Changes made through supported demo operations are saved to browser localStorage under the VEXORA demo workspace key. They remain on that browser until cleared.

To reset all sample data, open the browser developer console on a VEXORA page and run:

```js
VEXORA_DEMO_RESET()
```

Alternatively, clear the site's local storage.

## Demo limitations

- This is not secure authentication or role enforcement. Never use real passwords or personal customer information.
- Demo mode does not connect to Supabase, its Auth service, database, Storage or Edge Functions.
- File uploads and sub-admin email invitations are intentionally unavailable.
- Public invitation display and RSVP submission use local sample records only.
- This is an interaction prototype, not production-ready software.
