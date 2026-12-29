# 16 — CI / Deployment

## Build and deployment

- Use Node.js 22.22 or newer and install with `pnpm install --frozen-lockfile`.
- Run `pnpm generate:types`, `pnpm generate:importmap`, `pnpm exec tsc --noEmit`, `pnpm test:int`, and `pnpm build` against staging data.
- Set `NEXT_PUBLIC_SERVER_URL` to the exact HTTPS origin for each environment so the admin session and preview work on that host. Set distinct, strong `PAYLOAD_SECRET` and `PREVIEW_SECRET` values and keep them in the hosting environment.
- Before opening a fresh database to the public, set `ADMIN_BOOTSTRAP_EMAIL` and a unique `ADMIN_BOOTSTRAP_PASSWORD` in the provisioning environment and run `pnpm admin:provision`. Clear the bootstrap credentials afterward.
- Disable or rotate credentials for demo accounts previously seeded into any live database. The web seed action is available to administrators in development only. Existing sessions may require signing in again after the Payload upgrade.
- Configure `S3_BUCKET` and its credentials for persistent uploads on serverless hosting. Set `R2_PUBLIC_URL` or `S3_PUBLIC_URL` at build and runtime if you use a public CDN. The `media/` prefix is public website content. With no object storage on a self-hosted deployment, persist `public/media` across releases.
- Provide a dedicated `RAZORPAY_WEBHOOK_SECRET` and verify capture in the gateway sandbox before enabling live payments. Reconcile any open Razorpay orders from before the upgrade, since newer verification requires order metadata that binds the checkout to the purchaser.

For Docker builds, supply `DATABASE_URL` and `PAYLOAD_SECRET` as BuildKit secrets. Pass the public site and CDN origins as build arguments and set runtime secrets through the deployment environment.

## Image uploads

Administrators can upload JPEG, PNG, WebP, AVIF, and GIF files up to 4 MiB and 25 megapixels. Payload resizes new uploads to fit within 2400 by 2400 pixels, encodes them as WebP, and generates thumbnail and display sizes. Images already in storage are served using their existing URLs and variants.
