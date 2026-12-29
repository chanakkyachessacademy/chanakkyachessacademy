# 09 — Hooks & Transaction Safety

Hooks are powerful but require caution to avoid data corruption and infinite loops.

Rules (from AGENTS.md):
- Always pass `req` to nested `payload` operations inside hooks to maintain transactional context.
- Use `context` flags (e.g., `context.skipHooks`) to prevent hooks from re-triggering the same action.

Example safe pattern:

```ts
hooks: {
  afterChange: [
    async ({ doc, req, context }) => {
      if (context.skipAudit) return
      await req.payload.create({
        collection: 'audit-log',
        data: { ref: doc.id },
        req,
      })
    }
  ]
}
```
