---
name: customer-engagement
description: Add WhatsApp enquiries, PDF estimates, invoices, transactional emails, newsletters and consent-aware follow-up.
---

# Customer Engagement

Follow the [shared project and data rules](../../operations.md) for the affected workflow.

Map trigger, audience, consent basis, template, locale, sender, delivery status and retry owner for each channel. Separate transactional notices from marketing. Check unsubscribe and suppression before campaigns.

Generate a versioned estimate from server totals. Include reference, currency, line items, validity and next action. Encode WhatsApp text once and provide a copy fallback. Opening a chat does not prove delivery or payment. Protect document access and distinguish estimates, invoices and receipts.

Queue delivery after the business record commits. Deduplicate on event, recipient and template version. Redact logs. Test a mail sink, provider outage, retry, expired document access, long names, multi-page totals and supported scripts. Never contact real recipients during QA.
