---
name: site-integrations
description: Set up Cloudflare R2 media, Resend transactional email, Razorpay India checkout, Stripe international Checkout, market-specific shipping, cash, WhatsApp estimates, PDF delivery and sandbox checks for a Business Site Stack project.
---

Use [the environment template](assets/.env.example) and [the project stack baseline](../../stack-baseline.json). Copy variable names into an existing example without replacing environment-specific values. Use separate per-project sandbox and production credentials. Keep secret keys server-side.

- Configure Cloudflare R2 through Payload's S3 storage adapter using the account endpoint, region auto, and bucket credentials. Use R2_PUBLIC_URL for public media and align the Next.js image allowlist with its host. Gate private media reads on server authorization. Verify uploads survive an app restart and that the expected media renders.
- Configure Payload's Resend email adapter with a verified sender and business display name. Reuse transactional templates for receipts and notifications. Use a local mail sink or approved test inbox during QA. Verify correct recipient, delivery, and receipt count.
- Route India checkout to Razorpay using INR. Route international checkout to Stripe Checkout using the project's supported ISO currencies. Derive provider eligibility, currency and integer minor-unit amount from server-owned buyer and plan data. Use Stripe hosted Checkout for the baseline integration.
- Verify both webhook signatures from the original request body. Reconcile provider account and mode, payment state, order, amount, currency, and buyer before granting access. Deduplicate provider event IDs and converge callback and webhook delivery on one payment, entitlement, and receipt. Treat browser returns as navigation. Cover cancellation and any asynchronous Stripe methods the project enables.
- Start with the bundled integration checks in [the guide catalog](../ai-walkthrough/assets/checks.json). Verify sandbox flows with disposable accounts and a mail sink before a release. An unavailable credential, webhook destination, sender, or sandbox fixture is Blocked with evidence.

The chess academy implements Razorpay and Stripe webhooks. Its Stripe handler verifies the original request body and configured mode, then passes qualifying Checkout events to business-specific fulfillment. Adapt the order and fulfillment rules to the new project. Configure the endpoint secret per environment and test paid, rejected, repeated and enabled asynchronous events before enabling live checkout. Keep one-time and recurring billing requirements explicit per plan.

- For approved WhatsApp reminder workflows, check recipient consent and opt-outs at send time. Use a simulation or sandbox in QA, record delivery outcomes, and prevent duplicate reminders when jobs retry. Review what the message contains before using production recipients.
- For scheduled jobs, authenticate the scheduler, keep processing retry-safe, and record the run result. Test the job on synthetic records and verify that a rerun preserves the intended result.
- Follow the [Vercel and Cloudflare launch checklist](references/launch.md) when deploying or handing over the site.

Provider documentation: [R2 S3 API](https://developers.cloudflare.com/r2/api/s3/api/), [Resend domains](https://resend.com/docs/dashboard/domains/introduction), [Razorpay webhooks](https://razorpay.com/docs/webhooks/validate-test/), [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment).

## Connected workflows

Use [shared data rules](../../operations.md). Resolve enabled methods by market, currency and channel on the server. Validate shipping and totals again on submission. Keep enquiry, versioned quotation, accepted order, payment and fulfilment as separately evidenced events. Link converted quotes to one order. Cash needs a cashier record. A redirect or chat launch cannot settle payment.

Use [engagement](../customer-engagement/SKILL.md) for WhatsApp, documents and mail, and [POS](../pos-management/SKILL.md) for cash. Test disabled methods, stale quotes, duplicate callbacks, lost responses and mail failure after settlement. Reconcile order, ledger and inventory before reporting success.

## Related workflow checks

For each provider record mode, connectivity, callback verification, last successful sandbox event and recovery owner. Simulate outage and replay. Reconcile external and internal state using [transactions](../business-transactions/SKILL.md).
