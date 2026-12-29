---
name: ai-walkthrough
description: Design and run browser acceptance checks from user-confirmed business workflows, resume the guide and export evidence. Use for full business builds and smaller QA tasks.
---

## Full business builds

Before building features, create a project workflow catalog and derive the Test Guide from the client's documented or agreed workflows. Give each workflow a stable `id`, a `title` and a `source` that identifies the client material or approval. Keep the actors, business steps, changes, handoffs and exceptions in the workflow documentation.

Each check has a stable `id`, a `workflowId` from the workflow catalog, and these nonempty text fields:

- `role` and `startingState` identify the account and prerequisites.
- `inputs` describes the data to use. Use “None” when the scenario has no input.
- `action` describes the browser steps.
- `expected` states the observable outcome.
- `evidence` describes what to capture when running the check.

Cover normal completion for every workflow. Add checks for role permissions, record handoffs, and meaningful failure and recovery paths when they apply. Scale coverage with impact. For example, check that a second customer cannot see the first customer's request and that a repeated payment notification does not duplicate fulfillment. Include device and provider variations when they change the workflow. Validate both JSON arrays before feature implementation.

```powershell
node skills/ai-walkthrough/assets/validate-catalog.mjs workflows.json checks.json
```

Use the expected results as the implementation requirements. Link work to check IDs, and update the checks first when the user revises a workflow.

## Prepare a repeatable project run

- Reuse project scripts when they exist. For new projects, expose equivalent commands for seeding, fixture verification and Playwright, for example `pnpm seed:demo`, `pnpm verify:demo` and `pnpm test:e2e`. Run them in that order against an authorized disposable database. Use stable fixture keys, update synthetic fixtures on repeat runs, and keep fixture resets out of production commands.
- Link fictional records across roles. Give an unrelated role account its own records for isolation checks. Verify that each intended role can open the same seeded record where the workflow allows it, and verify denial for unrelated accounts. Use distinct Playwright contexts per role and keep sign-in state private.
- Use check IDs in executable scenarios, failure logs and evidence filenames. Keep screenshots or traces for failed browser behavior where they help diagnose it. After fixing a defect, rerun the failing check and the adjacent handoffs. Keep the existing outcome and evidence fields for the export.
- For marketing handoff, use passing check IDs to record the role, page path, fictional fixture, action and visible outcome. Share that same list with the long video, Shorts and brochure skills when requested.

## Run and report

For a smaller QA task, adapt the starter catalog in `assets/checks.json` to the site's features. Preserve existing check IDs. Use a development-only guide or the bundled localhost guide:

```powershell
node skills/ai-walkthrough/assets/serve-guide.mjs checks.json
```

Use Chromium through Playwright with independent contexts for the site's roles. Use headed mode when the user wants to watch. Compare persisted state and visible behavior with expectations. Use disposable local records and sandbox providers. Verify AI claims against a deterministic business source and identify provider or fallback responses. Keep credentials and customer details out of evidence.

Save a Pass, Fail, Partial or Blocked outcome and specific evidence for each check. Record the missing prerequisite for Blocked results. Resume at the first unrecorded ID. Keep the observed failure with its check ID, fix the defect, then rerun the failed checks and related role handoffs before marking the workflow complete. Export the final JSON and check it with the bundled verifier.

```powershell
node skills/ai-walkthrough/assets/verify-report.mjs checks.json walkthrough-report.json
```

## Connected workflows

Use [project memory and data rules](../../operations.md). For repeatable module checks see the [QA command guide](assets/qa.md). Generate draft checks from enabled workflows, review them, and tag Playwright tests with stable IDs. Run affected modules plus adjacent handoffs after changes. Cover mobile, tablet and desktop using project viewport settings.

Use Fail for an observed mismatch, Partial for incomplete execution and Blocked for a missing prerequisite. An HTTP success alone cannot prove a user journey. Keep immutable exports per revision and provider mode. Compare like modes only and include remaining work in [release review](../website-readiness/SKILL.md).

## Related workflow checks

Before resuming after a catalog edit run the impact command in the [QA guide](assets/qa.md). Discard stale draft outcomes for selected checks and collect fresh evidence across adjacent handoffs.
