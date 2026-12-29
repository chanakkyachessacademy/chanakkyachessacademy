---
name: business-mcp
description: Add or test MCP tools for a business website, including input schemas, read-only operations, and authorization for private resources.
---

Map tools to explicit business use cases and reuse the site's server-side services. Start with a read-only tool. Use the official MCP SDK and a typed input schema. Never bind CMS administrator credentials into a client configuration. When data requires sign-in, resolve the current user's permissions for each call and enforce them in the underlying queries.

Use [the bundled local report tool](assets/report-server.mjs) as a runnable example. Install @modelcontextprotocol/sdk and zod in the target project, copy the server into its scripts directory, and configure it as a stdio command with its exact report path. The example reads only that configured file and returns aggregate status counts. Give write tools an explicit, narrow contract and verify them using disposable data.

Use an MCP client to check initialization, tools/list, a valid tools/call, schema rejection, and role-scoped data access when applicable. Route business API failures into actionable tool errors. Keep stdout reserved for the protocol.

## Connected workflows

Use the [feature inventory](../../operations.md) to expose only enabled tools. Apply [AI role checks](../business-ai/SKILL.md) when assistants invoke them. For readiness reports scope by tenant, revision and provider mode. Return counts and redacted blockers. Test disabled modules, revoked access and cross-tenant requests without leaking private evidence.
