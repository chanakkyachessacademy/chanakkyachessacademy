# 18 — Troubleshooting & Debugging

Common issues and steps:

- Types out of sync: `pnpm payload generate:types` then `pnpm tsc --noEmit`.
- Admin login or 404: verify `NEXT_PUBLIC_SERVER_URL` and `PAYLOAD_SECRET`.
- Mongo connection: check `DATABASE_URL` and network rules; ensure replica set for transactions.
- Hooks causing loops: check `context` flags and add guard clauses.

Logs: consult server console and Vercel/host logs for runtime errors.
