---
name: website-readiness
description: Assess production readiness, accessibility, SEO, performance, deployment and client handover before launch.
---

# Website Readiness

Follow the [shared project and data rules](../../operations.md) for the affected workflow.

Run the project build, type checks, tests and [workflow verification](../ai-walkthrough/SKILL.md) on the release revision. Check the [launch checklist](../site-integrations/references/launch.md). Record missing prerequisites and unresolved failures.

Inspect representative pages on mobile and desktop. Measure loading, layout shift and interaction against project budgets. Check keyboard use, accessible names, broken assets, canonical URLs, metadata, sitemap, redirects and indexing restrictions for private and staging pages.

Verify role isolation, secret handling, backups, restore steps, environment separation, domain, TLS and provider modes. Record rollback triggers and owner. After an authorized release run read-only smoke checks and inspect error logs and pending jobs.

Deliver a dated readiness decision with scope, build, evidence, blockers, owners and next checks. Keep critical unverified journeys open. Summarize role instructions in client handover.

## Related workflow checks

Record separate local, staging and production decisions. Hold if any critical journey, permission boundary, payment reconciliation or required configuration lacks a fresh Pass for the candidate in its applicable mode. Require passing build, types and applicable tests. Record any noncritical exceptions with owner and retest date. Use sandbox proof for money movement and read-only production smoke checks. Run the [UX audit](../website-ux-audit/SKILL.md).
