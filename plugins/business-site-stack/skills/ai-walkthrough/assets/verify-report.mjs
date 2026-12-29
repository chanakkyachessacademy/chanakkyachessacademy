import { readFileSync } from 'node:fs'

const [catalogPath, reportPath] = process.argv.slice(2)
if (!catalogPath || !reportPath) throw new Error('Usage: node verify-report.mjs <catalog.json> <report.json>')
const readJSON = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''))
const catalog = readJSON(catalogPath)
const report = readJSON(reportPath)
if (!Array.isArray(catalog) || !catalog.length || !Array.isArray(report.results)) {
  throw new Error('Expected a nonempty catalog and a report with a results array')
}
const remaining = new Set(catalog.map(({ id }) => id))
if (remaining.size !== catalog.length || catalog.some(({ id }) => typeof id !== 'string' || !id.trim())) {
  throw new Error('Catalog IDs must be nonempty and unique')
}
const totals = { Pass: 0, Fail: 0, Partial: 0, Blocked: 0 }
for (const { id, outcome, evidence } of report.results) {
  if (!remaining.delete(id)) throw new Error('Unknown or repeated check ID ' + id)
  if (!Object.hasOwn(totals, outcome) || typeof evidence !== 'string' || !evidence.trim()) {
    throw new Error('Missing valid outcome or evidence for ' + id)
  }
  totals[outcome]++
}
if (remaining.size) throw new Error('Missing checks ' + [...remaining].join(', '))
console.log(JSON.stringify(totals))
