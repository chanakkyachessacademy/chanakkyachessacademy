import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

const [command, input, ...args] = process.argv.slice(2)
const read = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''))
const save = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
function requireValue(valid, message) {
  if (!valid) throw Error(message)
}
function run(file, params) {
  const result = spawnSync(process.execPath, [file, ...params], { stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}
const rows = read(input)
requireValue(Array.isArray(rows) && rows.length, 'Expected nonempty input array')
const safe = value => typeof value === 'string' && /^[A-Za-z0-9_.-]+$/.test(value)
function fingerprints() {
  const normalize = value => Array.isArray(value) ? value.map(normalize)
    : value && typeof value === 'object'
      ? Object.fromEntries(Object.keys(value).sort().map(key => [key, normalize(value[key])]))
      : value
  return Object.fromEntries(rows.map(row => [
    row.id, createHash('sha256').update(JSON.stringify(normalize(row))).digest('hex'),
  ]))
}
if (command === 'impact') {
  const [previous, output, ...affected] = args
  const old = read(previous)
  requireValue(old.outcomes && output, 'Expected prior summary and output path')
  requireValue(rows.every(row => safe(row.id) && safe(row.module)) &&
    new Set(rows.map(row => row.id)).size === rows.length, 'Expected unique IDs and modules')
  requireValue(affected.every(name => rows.some(row => row.module === name)), 'Unknown module')
  const current = fingerprints()
  const changed = rows.filter(row => current[row.id] !== old.fingerprints?.[row.id]).map(row => row.id)
  const removed = Object.keys(old.outcomes).filter(id => !Object.hasOwn(current, id))
  const modules = new Set(affected)
  for (const row of rows) {
    if (changed.includes(row.id) || old.outcomes[row.id] !== 'Pass' || removed.length) modules.add(row.module)
  }
  const retest = rows.filter(row => modules.has(row.module)).map(row => row.id)
  save(output, { changed, removed, modules: [...modules], retest })
} else if (command === 'generate') {
  const checks = []
  const ids = new Set()
  for (const row of rows) {
    if (row.enabled === false) continue
    requireValue(safe(row.id) && safe(row.module) && !ids.has(row.id), 'Invalid or repeated workflow ' + row.id)
    ids.add(row.id)
    for (const kind of ['normal', 'denial', 'recovery']) {
      if (kind !== 'normal' && !row[kind]) continue
      const scenario = kind === 'normal' ? row : { ...row, ...row[kind] }
      const id = row.id + '.' + kind
      const check = { id, workflowId: row.id, module: row.module, testTag: '[QA:' + id + ']' }
      for (const key of ['title','source','role','startingState','inputs','action','expected']) {
        requireValue(typeof scenario[key] === 'string' && scenario[key].trim(), id + ' needs ' + key)
        check[key] = scenario[key]
      }
      check.evidence = row[kind]?.evidence || (kind === 'normal' && row.evidence) || 'Capture UI and record state for ' + check.expected
      checks.push(check)
    }
  }
  requireValue(checks.length, 'No enabled workflows')
  save(args[0], checks)
} else if (command === 'retest') {
  requireValue(args.length && args.every(name => rows.some(row => row.module === name)), 'Specify known modules')
  const tags = rows.filter(row => args.includes(row.module)).map(({ id }) => {
    requireValue(safe(id), 'Invalid check ID')
    return '\\[QA:' + id.replaceAll('.', '\\.') + '\\]'
  })
  const cli = createRequire(resolve('package.json')).resolve('@playwright/test/cli')
  run(cli, ['test', '--grep', tags.join('|')])
} else if (command === 'summary') {
  const [report, mode, output, previous] = args
  requireValue(['simulated','sandbox','production'].includes(mode), 'Unknown provider mode')
  run(fileURLToPath(new URL('./verify-report.mjs', import.meta.url)), [input, report])
  const old = previous ? read(previous) : null
  requireValue(!old || old.mode === mode, 'Cannot compare different provider modes')
  const results = read(report).results
  const outcomes = Object.fromEntries(results.map(r => [r.id, r.outcome]))
  const fingerprintsById = fingerprints()
  const regressions = results.filter(r => old?.fingerprints?.[r.id] === fingerprintsById[r.id] && old?.outcomes[r.id] === 'Pass' && r.outcome !== 'Pass').map(r => r.id)
  const counts = ['Pass','Fail','Partial','Blocked'].map(status => results.filter(r => r.outcome === status).length)
  const [passed, failed, partial, blocked] = counts
  const summary = mode + ' checks. ' + passed + ' passed, ' + failed + ' failed, ' + partial + ' incomplete, ' + blocked + ' blocked.'
  save(output, { date: new Date().toISOString(), mode, summary, outcomes, fingerprints: fingerprintsById, regressions })
  console.log(summary, 'Previously passing checks now open', regressions)
} else throw Error('Expected generate, impact, retest or summary')
