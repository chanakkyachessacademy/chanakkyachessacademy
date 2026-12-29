---
name: ecommerce-engine
description: Build or verify product catalogs, variants, stock, carts, checkout, customer accounts, returns and order history.
---

# Ecommerce Engine

Follow the [shared project and data rules](../../operations.md) for the affected workflow.

Map category, product, variant and SKU relationships. Enforce unique sellable identifiers and published visibility across search, filters, suggestions, related items and direct URLs. Give clones new SKUs. Test unpublishing a product with historical orders.

Resolve market, currency, current prices, discounts, shipping and available quantity server-side. Revalidate cart edits and stale variants at checkout. Snapshot line descriptions, amounts in currency minor units, addresses and totals. Explain price changes before confirmation.

Choose the inventory commitment point and release policy. Use conditional stock updates and one durable operation key per checkout across retries. Reconcile payments with [site-integrations](../site-integrations/SKILL.md). Keep returns, refunds and restocks separately traceable.

Follow a guest and a member from search through fulfilment. Compare confirmation, staff record, receipt and order history. Check guest link expiry, logout, cross-customer denial, concurrent last-unit purchases and retry after timeout.
