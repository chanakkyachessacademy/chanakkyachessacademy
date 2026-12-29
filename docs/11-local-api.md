# 11 — Local API Usage

The Payload Local API can be used in server code to query and manipulate collections.

Secure usage example:

```ts
await payload.find({
  collection: 'posts',
  user: someUser,
  overrideAccess: false,
})
```

Notes:
- Omitting `user` performs an administrative operation and bypasses access controls.
- Prefer `req.payload` inside request handlers to preserve context and transactions.
