# Module checks

From the client project invoke qa.mjs by its installed path. Use a new output filename each run. Each workflow in the input array needs id, title, source, module and the scenario fields below. Omit disabled workflows or mark enabled false. Use simple alphanumeric, dot, underscore or hyphen IDs.

```json
[{"id":"pickup","title":"Collect order","source":"Approved pickup flow","module":"store","role":"Clerk","startingState":"Paid order ready","inputs":"Valid collection code","action":"Confirm collection","expected":"Customer history shows collected","recovery":{"action":"Repeat confirmation","expected":"One collection event remains"}}]
```

```sh
node qa.mjs generate workflows.json draft.json
node validate-catalog.mjs workflows.json draft.json
node qa.mjs retest draft.json store
node qa.mjs summary draft.json export.json sandbox run-02.json run-01.json
```

Validate against enabled workflows only. Optional denial and recovery objects override scenario fields. Use a different role for denial. Review generated evidence and add business-specific checks before merging by ID into existing catalogs. Never overwrite historical IDs. Include each generated testTag literally in the Playwright title, including brackets. Retest takes one or more module names, calls the project's installed Playwright CLI and returns its exit status. Use only with disposable test configuration. For live checks run separately authorized read-only scenarios.

Summary takes a complete guide export, simulated, sandbox or production mode, a fresh history filename and optionally a previous summary. Name snapshots by revision and date. It verifies report completeness, prints a client summary and records outcomes and regressions without raw evidence. Retain the original export privately. Review changed scenarios before comparing runs.

## Select checks after a change

Run `node qa.mjs impact revised.json run-01.json selection.json store` before resuming. Supply the current modular catalog, previous summary, new output and any affected module names including adjacent handoffs. The optional module list covers implementation changes invisible to the catalog.

The output lists changed or new IDs, removed IDs, modules and retest IDs. Open outcomes select their whole module. Removed IDs or legacy summaries without fingerprints select all current modules. Pass the selected modules to retest. Review disabled features separately through direct denial tests. An empty selection only means no detected catalog changes or open outcomes. Confirm revision, environment and provider mode manually.

Summary compares regressions only for identical check content. Generate the selection before replacing a baseline. Collect new observations for the candidate and keep earlier exports separate.
