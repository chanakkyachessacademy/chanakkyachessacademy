---
name: business-notifications
description: Design reliable transactional delivery, reminders, cancellation, retries and staff-visible notification history.
---

# Business Notifications

Follow the [shared project and data rules](../../operations.md).

Map each committed event to recipient relationship, permitted channel, locale, timezone, timing, template and cancellation condition. Use [customer engagement](../customer-engagement/SKILL.md) for consent, message content and documents. Separate marketing preferences from required service notices.

Queue delivery after durable state change with a stable event, recipient and channel key. Recheck eligibility before sending scheduled reminders. Deduplicate retries, verify provider callbacks, bound retries and expose unresolved failures to authorized staff. Distinguish queued, accepted, delivered and failed. Keep redacted history and exclude secrets and sensitive message bodies.

With local capture or a sandbox test duplicate events, rescheduling, cancellation, invalid recipient and provider outage. Verify a single logical message, correct local time and safe recovery. Use fictional recipients only during QA.
