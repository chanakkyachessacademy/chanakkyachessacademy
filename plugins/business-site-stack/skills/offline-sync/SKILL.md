---
name: offline-sync
description: Add IndexedDB drafts and authenticated, retry-safe server synchronization to a selected website workflow.
---

Use ordinary server persistence for workflows that work online. Use IndexedDB (Dexie if already installed) for explicitly requested offline drafts or queued user edits. Keep MongoDB/Payload authoritative. Avoid storing tokens, payment data or private uploads in an offline store.

Read [the sync contract](sync-contract.md) when implementing a queue. Apply it to one resource first. Reuse the target project's authentication, access checks and tenant identity. Add browser offline/online tests and an integration test for a stale revision and a repeated request after a response is lost.

The [Dexie queue starter](assets/draft-queue.ts) persists one pending operation per site, user, and record. Keep the draft in its queued patch and treat a duplicate-key error as an existing pending edit. Supply an authenticated submit function. Transport failures and conflicts preserve the operation for later resolution.

## Connected workflows

For [cashier workflows](../pos-management/SKILL.md), partition pending operations by tenant, location and user. Display pending, sending, conflicted and accepted status with last sync time. Persist the operation ID before sending. Reconcile unknown outcomes by ID before retry. Never replay under another account.

Simulate closing the app after server commit but before acknowledgement. Reconnect twice, verify one movement and receipt, then race a web checkout for the final unit. Surface stock or price conflicts for review and audit the resolution. Apply [data rules](../../operations.md).

## Related workflow checks

For bookings, attendance and approvals replay a queued edit after another user changes the server record or revokes access. Recheck permission and version, show conflicts and verify [one committed transition](../business-transactions/SKILL.md).
