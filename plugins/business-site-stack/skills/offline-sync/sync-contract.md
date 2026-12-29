# Offline draft sync contract

- Put each draft and its pending operation in one IndexedDB transaction and scope both by site, user and record. An operation has a stable client-generated UUID, record identifier, base revision and validated patch.
- Flush on reconnect or explicit retry using the normal authenticated session. Process one pending operation per record at a time. Retain the same UUID after timeout. Pause on authentication errors and separate the next user's cache on account change.
- Derive owner and tenant on the server. Validate the patch and use a conditional revision update with authorization. Store the operation UUID and its result in the same transaction as the update. Bind the UUID to the owner and payload so duplicate delivery returns the original result and reusing the UUID with different data is rejected.
- Return HTTP 409 with the current authorized revision on a stale write. Preserve the local draft for merge or discard. Remove the queued operation after acknowledgment. If the app restarts between acknowledgment and IndexedDB cleanup, replay returns the same server result.
- Verify offline reload, reconnect, duplicate delivery, stale writes, and account switching. Payments, entitlements and other server-authoritative operations use their dedicated online paths.
