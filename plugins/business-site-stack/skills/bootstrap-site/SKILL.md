---
name: bootstrap-site
description: Map any client's business workflows, derive a Test Guide, and build the client's public website and installable management PWA with Next.js, Payload CMS and MongoDB. Also scaffold the shared stack for smaller projects.
---

Use this five-stage sequence for a full business website build. Use the relevant stage when the user requests a narrower change.

Choose the product's features, roles and records from the client's workflows. Use the chess academy as a reference for connecting roles and verifying outcomes. For example, batch assignment, attendance and parent reports make sense for an academy, while fulfillment and stock updates may matter for a retailer. Add modules only when the project calls for them.

1. **Map how the business works.** Read the client brief, existing site and forms, and staff instructions when available. Draft a plain-language map of the typical business journey. For each workflow, identify the actors, trigger, inputs, ordered steps, record changes, handoffs, normal end state, and exceptions or recovery. Adapt the draft to the client's process before choosing pages, collections or integrations. Treat industry defaults as proposals. Ask about payments, permissions, approvals or customer communications when the available material leaves a consequential rule unclear. Give each agreed workflow a stable ID and source, and choose the first complete workflow the client should try.
2. **Derive the product and Test Guide from the same workflows.** Map each workflow to public pages, management screens, records, permissions and required integrations. Follow the [AI walkthrough skill](../ai-walkthrough/SKILL.md) to write and validate checks before implementing features. Size coverage to the workflow's risks and link the expected outcomes to check IDs.
3. **Set up the stack.** Use the [pinned stack baseline](../../stack-baseline.json), keep Payload packages aligned, and preserve the target project's adapter and established routes unless a migration is requested. Start empty projects from the Payload website template with MongoDB. Configure shared branding, metadata, navigation and contact details. Use the [environment template](../site-integrations/assets/.env.example), a disposable database and Playwright. Verify the foundation boots.
4. **Build one complete workflow at a time.** Use the expected results to implement the public entry point, staff action and customer-visible result where applicable. Seed linked fictional records so each role can use the same handoff. Run the workflow's checks once usable. When a business rule changes, update its workflow and checks before changing the implementation. For scoped Payload Local API calls, pass the requesting user with `overrideAccess: false`. Pass `req` to nested operations inside hooks. Regenerate Payload types and the import map when applicable.
5. **Run, fix and verify in Chromium.** Use separate browser contexts for the project's roles, disposable data and configured provider sandboxes. Fix failures, rerun affected checks and verify related handoffs before marking the workflow complete. Export check-level results and name the missing prerequisite for each Blocked check. Verify installation and standalone launch of the management PWA, then run TypeScript checks and the build. For requested marketing deliverables, hand off a shared list of verified workflows with role, page path, fictional record, action and observed result, linked to passing check IDs.

## Public website and CMS

- Select CMS capabilities from the pinned baseline according to the workflow map. Use editable pages, metadata and a sitemap where appropriate. Add forms for real intake workflows, nested pages for a hierarchy, redirects for changed URLs, search when visitors need discovery, and authenticated live preview for editors. Keep optional Payload packages aligned with the project's Payload version.
- Verify the selected capabilities through their normal entry points. Check published pages, metadata and sitemap URLs on the correct origin, form submission and its staff handoff, redirects, and search results as applicable. Check that draft previews require authorization and drafts stay out of public search and sitemaps.
- For a public-only project, apply the website and CMS guidance. Add accounts, billing, messaging or a management PWA when the brief calls for those workflows.

## Management app and integrations

- Map each role to the records it can see and the actions it can take. Enforce that map in server reads and writes, including record ownership, membership, or staff assignments. Verify the same record across role handoffs and verify an unrelated account cannot see or change it.
- Use the academy's batch assignment, coach attendance and parent report as a reference for linked workflows. Record consequential changes such as permissions, payment state or operational status with actor, record, action, time and outcome. Keep secrets and unnecessary personal data out of the audit record and limit audit access by role.

- Deliver an installable PWA with application icons, a manifest, and a standalone launch into the management workspace. Use a secure origin for installation, preserve server-side permissions, and route unauthenticated launches through sign-in. Verify the browser install flow and standalone launch on a supported Chromium setup.
- Use [site-integrations](../site-integrations/SKILL.md) for applicable R2 media, Resend email, Razorpay India checkout and international Stripe Checkout. Follow its sandbox, signed webhook and duplicate fulfillment checks. The stack baseline includes Vercel for deployment and Gemini Flash-Lite for applicable AI features.
- Use [offline-sync](../offline-sync/SKILL.md) for requested IndexedDB and Dexie drafts or queued changes. Use the project's authorization rules and verify reconnect, retry, and conflict recovery.
- Use [business-mcp](../business-mcp/SKILL.md) where the workflows need AI tools. Reuse the read-only QA report example and enforce business permissions for scoped data.
- For staging and production delivery, follow the [launch checklist](../site-integrations/references/launch.md).

## Connected workflows

Start full builds with [discovery](../business-discovery/SKILL.md) and the [project memory](../../operations.md). Map approved modules to a single typed configuration consumed by routes, staff menus, CMS settings, server authorization and checks. Keep secrets separate. Exercise an enabled and disabled module through both UI and direct requests.

Apply [design system](../website-design-system/SKILL.md) before page work. Use [conversion](../website-conversion/SKILL.md) for rebranding and [maintenance](../website-maintenance/SKILL.md) for upgrades. Close with [readiness](../website-readiness/SKILL.md).

## Related workflow checks

For a new build select public-only, portal, operations or commerce capabilities from the approved workflows. Start with [business facts](../business-source-of-truth/SKILL.md) and [optional blueprints](../../blueprints/README.md). Public-only sites can stop at CMS, public journeys and release checks. For accounts use [portals](../role-based-portals/SKILL.md), for staff queues use [management](../business-management/SKILL.md), for scarce resources or payments use [transactions](../business-transactions/SKILL.md), and for event delivery use [notifications](../business-notifications/SKILL.md). Include [UX review](../website-ux-audit/SKILL.md) before readiness. Use [impact analysis](../change-impact-analysis/SKILL.md) for changes.
