---
name: business-transactions
description: Coordinate concurrent payments, manual settlements, bookings, approvals, refunds and retry recovery.
---

# Business Transactions

Follow the [shared project and data rules](../../operations.md).

Document allowed state transitions, actor, resource, currency or capacity, version and recovery owner. Re-read authoritative amounts and permissions on the server. Use an atomic conditional transition or unique reservation shared by all channels. Use durable operation keys for retries and unique provider event IDs for replay. Pass req through nested Payload hook operations.

Persist the transition and pending side effects together where supported. Verify signed provider events with [integration rules](../site-integrations/SKILL.md). Reconcile ambiguous timeouts with the provider before retrying. Route a second captured payment to explicit reconciliation. Never silently discard money or grant fulfillment twice. Record reversals and entitlement changes.

Race cash against web settlement and two requests for one slot using separate sessions. Replay callbacks out of order and retry after lost acknowledgement. Assert one commitment, correct ledger balance, clear conflict feedback and one logical receipt. Test cancellation, expired holds and refund recovery.
