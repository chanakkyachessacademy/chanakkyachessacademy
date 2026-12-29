---
name: pos-management
description: Implement cashier sales, shared stock, cash reconciliation, receipt printing and offline POS recovery.
---

# Pos Management

Follow the [shared project and data rules](../../operations.md) for the affected workflow.

Establish cashier, register, location and shift boundaries. Use the same SKU, price and stock rules as [online checkout](../ecommerce-engine/SKILL.md). Recalculate tender and change in minor units. Reject insufficient cash and unsupported tenders.

Persist a sale key before submitting. Commit sale, stock movement and cash ledger once. Print from the saved snapshot. A printer retry must reprint the same receipt. Require authorized reversal with a reason and linked compensating entries.

For offline work follow [offline-sync](../offline-sync/SKILL.md). Default to pending drafts until accepted unless an explicit offline sale policy exists. Test reconnect during submission, last-unit contention, duplicate taps and printer failure. Balance opening float plus cash sales and movements less refunds against counted cash at close.
