# 10 — Access Control & Security

Security-first rules for Payload usage:

- Field-level access returns boolean only — use collection-level access for row constraints.
- When calling Local API with a `user`, set `overrideAccess: false` to enforce permissions.
- Keep `PAYLOAD_SECRET` and database credentials out of repo.

Common access patterns:
- `authenticated` — only allow when `req.user` exists.
- `adminOnly` — check `user.roles` includes `admin`.
