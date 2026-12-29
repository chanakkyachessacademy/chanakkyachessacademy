import { readFileSync } from 'node:fs'

const scenarioFields = ['role', 'startingState', 'inputs', 'action', 'expected']

function loadArray(path) {
  const rows = JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''))
  if (!Array.isArray(rows) || !rows.length) throw new Error(path + ' needs a nonempty JSON array.')
  return rows
}

function validateFields(row, fields, label) {
  for (const field of fields) {
    if (typeof row?.[field] !== 'string' || !row[field].trim()) {
      throw new Error(label + ' needs a nonempty ' + field + '.')
    }
  }
}

function addId(ids, id, label) {
  if (id !== id.trim()) throw new Error(label + ' has whitespace around its ID.')
  if (ids.has(id)) throw new Error('Duplicate ID ' + id + ' in ' + label + '.')
  ids.add(id)
}

try {
  const [workflowPath, catalogPath] = process.argv.slice(2)
  if (!workflowPath || !catalogPath) {
    throw new Error('Usage: node validate-catalog.mjs <workflows.json> <checks.json>')
  }

  const workflows = loadArray(workflowPath)
  const workflowIds = new Set()
  for (const [index, workflow] of workflows.entries()) {
    const label = 'Workflow ' + (index + 1)
    validateFields(workflow, ['id', 'title', 'source'], label)
    addId(workflowIds, workflow.id, label)
  }

  const checks = loadArray(catalogPath)
  const checkIds = new Set()
  const covered = new Set()
  const scenarios = new Set()
  for (const [index, check] of checks.entries()) {
    const label = 'Check ' + (index + 1)
    validateFields(check, ['id', 'workflowId', ...scenarioFields, 'evidence'], label)
    addId(checkIds, check.id, label)
    if (!workflowIds.has(check.workflowId)) {
      throw new Error(check.id + ' references unknown workflow ' + check.workflowId + '.')
    }
    const signature = JSON.stringify(scenarioFields.map(field =>
      check[field].trim().replace(/\s+/g, ' ').toLowerCase(),
    ))
    if (scenarios.has(signature)) throw new Error(check.id + ' repeats another check scenario.')
    scenarios.add(signature)
    covered.add(check.workflowId)
  }

  const missing = [...workflowIds].filter(id => !covered.has(id))
  if (missing.length) throw new Error('Workflows without checks: ' + missing.join(', '))
  console.log('Validated ' + checks.length + ' checks across ' + covered.size + ' workflows.')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
