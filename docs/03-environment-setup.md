# 03 — Environment & Setup

Environment variables are required for local development and production. Copy `.env.example` to `.env` and set values.

Critical variables:
- `PAYLOAD_SECRET` — cryptographic secret for Payload
- `DATABASE_URL` — MongoDB connection string
- `NEXT_PUBLIC_SERVER_URL` — canonical server URL used by the frontend

Recommended local tooling:
- Install `pnpm` globally: `npm i -g pnpm`
- Use `nvm` / `volta` to manage Node if needed.

Tips:
- Store sensitive vars using your cloud provider's secret manager for production.
- For MongoDB transactions, prefer a replica set (Atlas provides this by default).

## Payment gateways

Use **Admin → Payment & Gateway Settings** to enable Razorpay, Stripe, and direct bank transfer independently. Students choose their region in **Dashboard → Payment settings** or at checkout. India uses INR and Razorpay. Outside India uses USD and Stripe Checkout.

Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in the host environment, or use the protected Stripe settings in Payload. Register the public HTTPS endpoint /api/webhooks/stripe for checkout.session.completed. Use matching Stripe test-mode credentials and a test endpoint secret for QA. Fulfillment starts after Stripe confirms payment through the signed webhook. Keep existing webhook credentials available after disabling a gateway so previously started payments can settle.

Verify a Stripe test payment, a cancelled checkout, and repeated delivery of the same paid event before enabling production Stripe. Confirm that the correct buyer receives a payment record and membership or scheduled session, plus one receipt. Use a disposable buyer and a QA inbox.
