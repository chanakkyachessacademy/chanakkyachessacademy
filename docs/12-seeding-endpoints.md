# 12 — Seeding & Development Utilities

Seed data helps bootstrap the admin experience. Seeds may live under `src/endpoints/seed` or a script in `scripts/`.

Guidelines:
- Guard seed endpoints with environment checks to prevent running in production.
- Make seeds idempotent where possible.

Typical workflow:

```bash
pnpm run seed
```

If no script exists, run the seed endpoint locally during development.
