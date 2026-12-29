---
name: website-conversion
description: Rebrand or repurpose an existing website for another client or industry while preserving its approved design and historical data.
---

# Website Conversion

Follow the [shared project and data rules](../../operations.md) for the affected workflow.

Map each old service, product or content section to its new owner and destination. Apply [design checks](../website-design-system/SKILL.md). Keep route redirects for replaced public content and remove obsolete sitemap entries. For service sites check forms, schedules, confirmations and staff queues.

## Establish the conversion

- Identify the target category, brand, and intended environment from the request. Distinguish a plan, a code and fixture change, and an update to the running store. Clarify only choices that affect the outcome and cannot be resolved from the workspace.
- Capture the current section order, header and navigation patterns, styling, and representative desktop and mobile views where available. Treat those as the design baseline. Keep the existing components, layout, typography, spacing, colors, theme presets, and responsive behavior. Fit new copy and media into the existing slots and preserve their aspect ratios and crops. When content drives a layout branch, preserve the input shape where practical. For example, reducing five category tiles to four can switch the site's grid.
- Trace content from each visible surface to its owner. Check shared brand config, hardcoded fallbacks, seed fixtures, and persisted CMS content separately. Include home, navigation, category filters, search and suggestions, product pages and related items, metadata, and merchant defaults. Check account, checkout, POS, emails, and policy copy where they still describe the previous store.

## Replace the content in place

- Reuse the existing catalog schema and merchant presets where they represent the new products. Replace department labels, product fixtures, option labels, galleries, and merchandising copy. Keep fixture relationships consistent across variants, categories, reviews, orders, and media. Keep invented catalog data demonstrative and leave unverified contact details, prices for an actual store, promotions, and fulfillment promises out of public copy.
- Replace prior-category artwork across static fallbacks and CMS uploads. Choose imagery that shows the target product category clearly. Update alt text and verify media references before removing obsolete files. Keep historical assets when records, drafts, or versions still reference them.
- Remove irrelevant customer-facing and merchant choices for the converted store. Avoid changing shared generic commerce code when a store configuration can control the behavior. Keep historical records readable through the appropriate admin or order surfaces.

## Work against the right data

- For work on a running site, identify the exact URL and instance the user is viewing and the database, cache, and media storage that instance uses. A successful seed on a separate preview does not update the user's dev site. Use read-only checks to distinguish missing records from cached legacy navigation, broken links, and media routing failures.
- Inspect the seed before invoking it. Use destructive resets only for a confirmed disposable database. For an authorized empty local dev store, use additive initialization that checks for existing data and skips reset operations. If the intended store already has records, preview a targeted cleanup, then apply the authorized changes to known records while preserving customer and order history. Archive old categories and unpublish listings as appropriate before considering physical deletion.
- For a Payload and Next.js storefront, read [the stack-specific checks](references/payload-next.md) when updating fixtures, CMS records, or dev storage and caching.

## Verify the result

- Check the intended URL in a browser on desktop and mobile. Verify that the navigation and category links show the target vertical, the shop and search return the expected catalog, and obsolete public product URLs behave as intended.
- Verify actual image requests and rendered product imagery. When migrating existing data, confirm that order and customer history remains accessible as intended and that old listings and their media disappear from customer-facing surfaces.
- Compare the visible layout with the baseline and run the relevant build and tests. Report which environment was seeded or migrated and which URL was verified. If the user's instance is still pending, say exactly what is blocking it.

## Related workflow checks

Use [approved facts](../business-source-of-truth/SKILL.md) to scan generated brochures, screenshots, AI retrieval sources and cached metadata for previous identities. Regenerate affected materials from fresh evidence and preserve historical records.
