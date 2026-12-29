---
name: change-impact-analysis
description: Select regression checks after changes to business rules, prices, roles, schemas, routes or integrations.
---

# Change Impact Analysis

Follow the [shared project and data rules](../../operations.md).

Start with the approved decision and last verified revision. Trace changed fields, routes and events to readers, writers, cached views, background jobs, notifications, fixtures and handoffs. Map each dependency to modules and stable check IDs. Record gaps and add missing checks before editing behavior.

Use the [QA impact command](../ai-walkthrough/assets/qa.md) with the prior summary, revised catalog and affected modules including adjacent roles. Review removed IDs and explain replacements. For shared authorization or unclear dependencies run the full applicable suite.

Rerun selected modules with new evidence. Verify old data, unrelated account denial, failed retries and rollback where relevant. Update the inventory and decision history. Never carry a prior Pass forward as proof of a changed expectation.
