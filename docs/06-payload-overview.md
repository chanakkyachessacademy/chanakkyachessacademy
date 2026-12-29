# 06 — Payload CMS Overview

Payload is embedded into the Next.js app and provides the admin UI at `/admin`. The repo follows TypeScript-first principles and generates `src/payload-types.ts`.

Key points:
- Collections are defined in `src/collections/` as `CollectionConfig`.
- Use access control and field-level permissions to protect premium content.
- Hooks are defined and must pass `req` for nested operations to preserve transactions.

Run `pnpm payload --help` for CLI options. Use `pnpm payload generate:types` after schema changes.
