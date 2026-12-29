---
name: role-based-portals
description: Design sign-in, role-specific navigation, protected routes and session recovery for customer and staff portals.
---

# Role-Based Portals

Follow the [shared project and data rules](../../operations.md).

Map each role to login, home, allowed routes, record scope and actions. Include permission changes and multiple roles. Derive menus and server guards from the same approved policy. Check access again at reads, writes and exports. For Payload user-scoped calls supply user and overrideAccess false.

After authentication parse the requested destination against the trusted site origin. Accept only same-origin authorized application routes with matching path segments. Reject external, protocol-relative, login-loop and wrong-role targets. Fall back to the authorized home. Keep CMS access separately permissioned.

In independent browser sessions test an expired deep link, refresh, logout and back, revoked access, another account's record and a disabled route via direct navigation. Repeat on mobile and installed launches where enabled. Verify private data disappears on account switch.
