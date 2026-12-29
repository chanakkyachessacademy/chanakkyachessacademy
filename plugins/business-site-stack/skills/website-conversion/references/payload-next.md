# Payload and Next.js checks

Use this reference for a Payload storefront in Next.js. Follow the repository's Payload guidance and read the appropriate guide from the installed Next.js documentation before editing framework-specific code.

## Trace the storefront

1. Find the brand config, seed entry points, CMS globals, product and category collections, and unseeded fallbacks. Header and footer globals can keep old links after the source code changes. Category filters often use database relationship IDs, so rebuild category links from the current records.
2. Inspect both global defaults and stored global values. Updating a schema default or a seed changes new installs. Existing settings may still choose the previous vertical or expose its merchant templates.
3. Check product visibility through normal public requests. Changing fixture labels does not remove existing published products from results, related cards, direct routes, or caches. Use a verified list of legacy records when cleaning up an existing catalog. Preserve relationships used by order history, and check versions and drafts before deleting referenced assets.
4. Prefer an in-place archive or unpublish operation on confirmed legacy records to a reset of a populated database. If a relationship filter rejects historical categories while unpublishing, scope the exception to that trusted cleanup operation. Keep the normal public and merchant constraints in effect.

## Seed the target and check media

- Identify the dev URL, effective database name, and existing record counts before running a CLI seed. Inspect the project's actual commands. If it provides a guarded initialize mode, use it only for an authorized empty local database. A preview on another port or database is evidence for that instance only.
- Use the intended storage backend. If test fixtures are written locally while the server has object storage enabled, a generated upload URL can still contain a cloud storage prefix and return 404 even when the local file exists. Inspect the URL returned by Payload, then request that exact URL. Use the project's local development storage option or a scoped fallback while preserving cloud storage for its intended environment.
- If fresh data exists but old navigation still renders, compare the stored global, the API response, and the rendered page. Inspect Next.js cache tags and revalidation hooks. A CLI write may occur outside a Next.js request context. Use the project's supported revalidation or development cache behavior, then verify the live dev URL again.
- Check one fresh seed and a copy of existing data when both cases are in scope. Confirm product counts, categories, sample relationships, legacy URL behavior, and media responses using the storefront and its actual endpoints.
