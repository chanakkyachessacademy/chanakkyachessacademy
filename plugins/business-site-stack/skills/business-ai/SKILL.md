---
name: business-ai
description: Build customer assistants and staff AI workflows with scoped retrieval, usage limits, review and provider fallback.
---

# Business Ai

Follow the [shared project and data rules](../../operations.md) for the affected workflow.

Define allowed questions, trusted records, role scope, permitted tools and which actions require review. Retrieve only current authorized fields on the server. Treat retrieved text as data. Recheck permissions on every tool call and require explicit confirmation for consequential writes.

Set per-user and business quotas, timeouts and cost limits. Keep provider credentials server-side. Audit actor, tool, outcome and usage without raw private prompts. Show source links where permitted and admit missing evidence.

Test deterministic fixtures for correct answers, stale data, conflicting instructions, cross-account access, revoked roles, exhausted quota, disabled tools and outage. Preserve unsent input during retry and offer a manual route. Record live-provider results separately.

## Related workflow checks

Check prices and identity against [approved facts](../business-source-of-truth/SKILL.md) after cache refresh. Repeat with a revoked role, disabled feature and offline provider. Confirm disabled tools cannot execute.
