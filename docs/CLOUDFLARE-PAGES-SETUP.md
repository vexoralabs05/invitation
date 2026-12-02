# Cloudflare Pages deployment for VEXORA Invitations

This repository is a static HTML/CSS/JavaScript website. It does not require Wrangler, a Workers runtime, a Node build, or a package installation.

## Correct project type

Create or use a **Cloudflare Pages** project connected to the GitHub repository `vexoralabs05/invitation`.

Do not configure this repository as a Workers Builds project that runs `npx wrangler preview`. That command creates a Workers Preview and fails unless a Wrangler `previews` configuration is present. It is not the deployment workflow for this static Pages project.

## Build configuration

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Root directory | `/` (repository root) |
| Build command | Leave empty |
| Build output directory | `.` |
| Production branch | The branch currently serving production; confirm in the Cloudflare dashboard before changing |

No `package.json`, `wrangler.toml`, or build step is required for the static site.

## Git workflow

- Continue implementation on `feature/full-platform-build`.
- Review changes through the existing pull request.
- Keep the production branch unchanged until the pull request and acceptance tests pass.
- Use Cloudflare Pages Preview deployments for pull request testing.
- Promote the reviewed branch to production only after Supabase configuration and end-to-end tests are complete.

## Custom domain

Add `invitation.vexoralabs.com.lk` under Pages > Custom domains. Follow the exact DNS target shown in Cloudflare. Do not guess the CNAME target.

## Verification after deployment

1. Confirm the Pages deployment succeeds.
2. Open the homepage and verify CSS, images and navigation load.
3. Open `/pages/login.html` and `/pages/register.html`.
4. Check browser DevTools Console and Network for failed scripts or Supabase requests.
5. Test the customer dashboard, invitation builder, public invitation and RSVP with dedicated test accounts.
6. Confirm the production URL and Supabase Auth redirect allowlist match exactly.

## Current limitation

Repository changes cannot alter a Cloudflare dashboard build command. If the existing Cloudflare project still executes `npx wrangler preview`, change the project/deployment configuration in the Cloudflare dashboard to the Pages settings above. A Git commit alone cannot change that external setting.
