# 13 — Components & Admin UI

Custom components enhance editorial UX and admin workflows.

Locations:
- `components/` for app UI
- Admin components are registered via `payload.config.ts` importMap paths.

Server components may call the Local API directly; client components should use provided hooks from `@payloadcms/ui`.
