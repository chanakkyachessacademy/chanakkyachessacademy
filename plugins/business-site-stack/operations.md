# Working on client sites

Read the client project's instructions, current decisions and relevant installed framework guides first. Use existing records and docs as the source of truth. Resolve conflicting facts before acting. Keep the scope of small fixes small.

## Project memory

On full builds create these files under docs/viyaga using the applicable [templates](templates/business-profile.md), or update their equivalents. On a change update only affected sections. Include date, source and approval status for decisions. Never commit secrets, customer data, session links or demo passwords.

| File | Keep current |
|---|---|
| business-profile.md | Audience, revenue model, channels, markets, enabled modules and unresolved rules |
| approved-workflows.md | Stable workflow IDs, source, role handoffs, exceptions and linked checks |
| design-system.md | Approved views, tokens, breakpoints, media ratios and content owners |
| feature-inventory.md | Module, entitlement, route, record, test ID, evidence date and limitations |
| integrations.md | Provider, mode, environment key names, callbacks, failure and replay policy |
| development-decisions.md | Decision, rationale, compatibility impact and rollback |
| known-issues.md | Reproduction, severity, owner, workaround and retest status |
| deployment.md | Environments, build, backup, migration, rollback and smoke commands |
| client-handover.md | First task by role, support contacts, operational checks and outstanding risks |
| business-decisions.md | Approved changes, previous values, sources and affected checks |
| roles-and-permissions.md | Role scope, allowed operations and denials |
| routes-and-navigation.md | Login, landing, enabled routes and fallback |
| test-guide.md | Human view of the walkthrough catalog, generated from the same checks |
| change-history.md | Revision, decision, affected modules and retests |
| release-readiness.md | Per-environment evidence, owner and decision |

Use the matching filename in templates. Skip irrelevant records and never overwrite populated files. Keep the executable catalog authoritative for checks.

## Data changes

Identify the intended URL, deployment, database, object store and cache without exposing credentials. Inspect the seed and count affected records read-only. For existing data preview scoped IDs, verify a restorable backup before destructive changes, use restartable migrations and compare counts and relationships afterward. Preserve orders, identities, history, drafts and referenced files. Only reset a confirmed disposable target. Verify the actual site after invalidating affected caches.

## Demo preparation

Start from verified feature-inventory rows. In a separate disposable environment seed linked fictional accounts per role and sample records with stable keys. Run fixture checks twice to detect duplicates. Rehearse each role in its own clean browser context. Record the buyer question, verified benefit, route, action, visible result, check ID, mode and clean screenshot or clip path in a shared demo manifest. Reuse it across formats. Remove notifications, credentials and real identifiers. Label simulations, omit unsupported claims and refresh captures when the build changes. Keep delivery local unless publishing was requested.
