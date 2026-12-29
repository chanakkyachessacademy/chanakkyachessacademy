# Viyaga Business Site Stack

A repo-scoped Codex plugin for building a public website and installable management app around the way a specific business operates. The chess academy is a reference for how to build and demonstrate connected workflows. Each client project defines its own features, roles, data model, integrations and deployment.

Full builds start with a plain-language map of the business. Adapt the typical workflow to the client, confirm consequential rules, and choose the first complete workflow to deliver. Use the same workflow catalog to scope the public pages and staff workspace and write the Test Guide before implementation.

Build one workflow at a time. At a chess academy, an administrator can assign a learner to a batch, a coach can mark attendance, and a parent can see the attendance record. A retailer might start with order fulfillment, and an association might start with membership renewals. Derive the screens and tests from the chosen business workflow.

Run the guide in Chromium in separate role sessions. Check the normal path, handoffs, permissions, and failure recovery where they apply. Fix failures, rerun affected checks, and export the evidence. Pass verified roles, page paths, fictional records, actions and results to the marketing skills.

| Skill | Use |
| --- | --- |
| [business-source-of-truth](skills/business-source-of-truth/SKILL.md) | Resolve conflicting business facts or change brand, team, prices, policies and shared content across channels. |
| [role-based-portals](skills/role-based-portals/SKILL.md) | Design sign-in, role-specific navigation, protected routes and session recovery for customer and staff portals. |
| [business-management](skills/business-management/SKILL.md) | Build day-to-day staff dashboards, assigned work queues, approvals and operational reports across industries. |
| [business-transactions](skills/business-transactions/SKILL.md) | Coordinate concurrent payments, manual settlements, bookings, approvals, refunds and retry recovery. |
| [website-ux-audit](skills/website-ux-audit/SKILL.md) | Audit task completion, accessibility, responsive layouts and visual consistency before delivery or after UI changes. |
| [change-impact-analysis](skills/change-impact-analysis/SKILL.md) | Select regression checks after changes to business rules, prices, roles, schemas, routes or integrations. |
| [business-notifications](skills/business-notifications/SKILL.md) | Design reliable transactional delivery, reminders, cancellation, retries and staff-visible notification history. |
| [business-ai](skills/business-ai/SKILL.md) | Build customer assistants and staff AI workflows with scoped retrieval, usage limits, review and provider fallback. |
| [business-discovery](skills/business-discovery/SKILL.md) | Scope a new business website or change its business model, modules, roles, channels or customer journeys before building. |
| [customer-engagement](skills/customer-engagement/SKILL.md) | Add WhatsApp enquiries, PDF estimates, invoices, transactional emails, newsletters and consent-aware follow-up. |
| [ecommerce-engine](skills/ecommerce-engine/SKILL.md) | Build or verify product catalogs, variants, stock, carts, checkout, customer accounts, returns and order history. |
| [merchant-workspace](skills/merchant-workspace/SKILL.md) | Build staff dashboards, merchant catalog tools, stock adjustments, order queues and operational role controls. |
| [pos-management](skills/pos-management/SKILL.md) | Implement cashier sales, shared stock, cash reconciliation, receipt printing and offline POS recovery. |
| [website-conversion](skills/website-conversion/SKILL.md) | Rebrand or repurpose an existing website for another client or industry while preserving its approved design and historical data. |
| [website-design-system](skills/website-design-system/SKILL.md) | Create a responsive visual system or preserve approved branding, themes and layouts during website changes. |
| [website-maintenance](skills/website-maintenance/SKILL.md) | Patch an existing site, upgrade dependencies, migrate data or investigate regressions safely across releases. |
| [website-readiness](skills/website-readiness/SKILL.md) | Assess production readiness, accessibility, SEO, performance, deployment and client handover before launch. |
| bootstrap-site | Set up Next.js, Payload CMS and MongoDB, then lead the workflow-driven build |
| offline-sync | Apply the IndexedDB and server sync contract to selected resources |
| ai-walkthrough | Define stable checks, run them in a browser, resume, and export evidence |
| site-integrations | Configure R2, Resend, Razorpay, and Stripe Checkout, then test them in sandbox |
| business-mcp | Add scoped MCP tools and start from a read-only QA report tool |
| [website-youtube-client-demo](skills/website-youtube-client-demo/SKILL.md) | Seed demo data and produce a narrated, chaptered client walkthrough with a YouTube upload package |
| [website-youtube-shorts](skills/website-youtube-shorts/SKILL.md) | Build a client question bank, then record a consistent series of branded portrait Shorts |
| [website-client-brochure](skills/website-client-brochure/SKILL.md) | Create or update a client brochure PDF with verified product claims and role-based demo steps |

Start with [the pinned stack baseline](stack-baseline.json) and [environment template](skills/site-integrations/assets/.env.example). The [build skill](skills/bootstrap-site/SKILL.md) guides CMS and role selection. The [walkthrough skill](skills/ai-walkthrough/SKILL.md) links project seed, fixture verification and browser checks to the Test Guide. Use the [launch checklist](skills/site-integrations/references/launch.md) for staging and production handover. The academy's Stripe Checkout and signed fulfillment webhook are references for projects that need international payments.

Restart the desktop app, open Plugins, select **Business Website Tools**, and install **Viyaga Business Site Stack**. In a new project chat, ask it to use the plugin to build a site for your business. To share it across repos, keep this plugin folder and the marketplace manifest together in a dedicated repository with the same layout.

Run the bundled guide locally with Node 20 or later from this directory.

For a full build, validate the two JSON catalogs described in the [AI walkthrough skill](skills/ai-walkthrough/SKILL.md), then start the guide with the project catalog. Every workflow needs an observable check. Add scenarios according to the impact of a failure.

```powershell
node skills/ai-walkthrough/assets/validate-catalog.mjs workflows.json checks.json
node skills/ai-walkthrough/assets/serve-guide.mjs checks.json
```

For smaller QA tasks, launch the bundled starter catalog.

```powershell
node skills/ai-walkthrough/assets/serve-guide.mjs
```

Open [the local guide](http://127.0.0.1:3071/test-guide/session). Pass a path to a custom catalog as the first argument. Change the run name to keep local and production smoke evidence separate. The browser saves draft results locally until you export them. The standalone guide binds to localhost.

```powershell
node skills/ai-walkthrough/assets/verify-report.mjs checks.json walkthrough-report.json
```

Use `skills/ai-walkthrough/assets/checks.json` as the catalog argument when verifying a report from the bundled starter.

The Payload starter and offline sync are implementation skills. Each website connects the patterns to its own collections, access rules and infrastructure. The optional read-only MCP example is configured manually per project. See the individual skills for setup.

## Release 2.1.0

Start with [project templates](templates/business-profile.md) and [optional industry blueprints](blueprints/README.md). Run the QA impact command after requirement changes.

Read [project memory and safe changes](operations.md) and the [module QA commands](skills/ai-walkthrough/assets/qa.md). Use discovery for new projects and maintenance for existing ones. Enable only client-selected capabilities.

Maintain the plugin in the configured business-website-tools marketplace source. Treat downstream project copies as release snapshots. Update the plugin manifest and [changelog](CHANGELOG.md) together, run `node validate.mjs` from the plugin root, sync the validated folder and compare file hashes. Install with `codex plugin add business-site-stack@business-website-tools` and verify the selected version in a fresh session.
