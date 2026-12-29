---
name: website-maintenance
description: Patch an existing site, upgrade dependencies, migrate data or investigate regressions safely across releases.
---

# Website Maintenance

Follow the [shared project and data rules](../../operations.md) for the affected workflow.

Reproduce the issue on the intended build. Read prior decisions and known issues. Map changed routes, dependencies, collections, providers and shared components to workflow IDs. Capture a failing test or visual baseline.

Inspect lockfile, package compatibility, local framework guides and migration notes. Keep Payload packages aligned. Stage reversible changes, rehearse migrations twice on a disposable copy, regenerate affected types and import maps and verify rollback compatibility.

Run focused checks, adjacent roles and shared-component consumers. Compare evidence with the previous same-mode run. For broad upgrades run [website-readiness](../website-readiness/SKILL.md). Document the decision, recovery steps and remaining risks. Monitor affected errors and queues after authorized deployment.

## Related workflow checks

Run [change impact analysis](../change-impact-analysis/SKILL.md) before upgrades. Check dependency compatibility, rehearse data migration and rollback on a disposable copy and rerun affected workflows plus adjacent handoffs.
