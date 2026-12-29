import { readFileSync, readdirSync, existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'

const read = path => readFileSync(path, 'utf8').replaceAll('\r','')
const manifest = JSON.parse(read('.codex-plugin/plugin.json'))
assert(read('CHANGELOG.md').includes('## ' + manifest.version + ' '))
const names = readdirSync(manifest.skills)
assert.equal(names.length, 25)
for (const name of names) {
  const path = join(manifest.skills, name, 'SKILL.md')
  const text = read(path)
  assert(text.startsWith('---\nname: ' + name + '\ndescription: '), name)
  assert(read('README.md').includes(name), name)
  for (const [,link] of text.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
    if (link.startsWith('.')) assert(existsSync(resolve(dirname(path), link)), link)
  }
}
for (const [,file] of read('operations.md').matchAll(/^\| ([\w-]+\.md) \|/gm)) {
  assert(read(join('templates', file)).includes('|---'), file)
}
for (const file of ['README.md','operations.md','blueprints/README.md','blueprints/academy/README.md']) {
  for (const [,link] of read(file).matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
    if (!link.includes('://')) assert(existsSync(resolve(dirname(file), link)), link)
  }
}
const assets = resolve('skills/ai-walkthrough/assets')
const tmp = mkdtempSync(join(tmpdir(), 'viyaga qa-'))
function run(script, args, success = true) {
  const result = spawnSync(process.execPath, [join(assets, script + '.mjs'), ...args.split(' ')], { cwd: tmp, encoding: 'utf8' })
  assert.equal(result.status === 0, success, result.stderr || args)
}
try {
  const sample = read(join(assets,'qa.md')).split('```json\n')[1].split('```')[0]
  writeFileSync(join(tmp,'flows'), sample)
  run('qa','generate flows checks')
  run('qa','generate flows checks',false)
  run('validate-catalog','flows checks')
  const checks = JSON.parse(read(join(tmp,'checks')))
  assert.equal(checks.length,2)
  const results = checks.map(({id}) => ({id, outcome:'Pass', evidence:'fixture'}))
  const exportRun = () => writeFileSync(join(tmp,'report'), JSON.stringify({results}))
  exportRun()
  run('qa','summary checks report sandbox first')
  results[1].outcome = 'Partial'
  exportRun()
  run('qa','summary checks report production mixed first',false)
  run('qa','summary checks report sandbox second first')
  assert.deepEqual(JSON.parse(read(join(tmp,'second'))).regressions, ['pickup.recovery'])
  results.pop()
  exportRun()
  run('qa','summary checks report sandbox incomplete',false)
  run('qa','retest checks unknown',false)
  const json = name => JSON.parse(read(join(tmp,name)))
  for (const [project, count] of Object.entries({public:1, academy:3, booking:2, shop:2})) {
    const source = project === 'academy' ? 'blueprints/academy/workflows.json' : 'fixtures/' + project + '.json'
    const flows = JSON.parse(read(source)).filter(row => row.enabled !== false)
    writeFileSync(join(tmp,'active'),JSON.stringify(flows))
    writeFileSync(join(tmp,'source'),read(source))
    run('qa','generate source ' + project)
    run('validate-catalog','active ' + project)
    const catalog = json(project)
    assert.equal(catalog.length,count)
    if (project === 'public') assert.deepEqual(catalog.map(c => c.module), ['pages'])
    if (project === 'academy') {
      assert.match(catalog[0].expected,/assigned session/)
      assert.match(catalog[1].expected,/denied/)
    }
    if (project === 'booking') assert.match(catalog[1].expected,/conflict/)
    if (project === 'shop') assert.match(catalog[1].expected,/reconciliation/)
    const report = {results:catalog.map(({id}) => ({id,outcome:'Pass',evidence:'synthetic fixture'}))}
    writeFileSync(join(tmp,'report'),JSON.stringify(report))
    run('qa','summary ' + project + ' report simulated baseline-' + project)
    run('qa','impact ' + project + ' baseline-' + project + ' unchanged-' + project)
    assert.deepEqual(json('unchanged-' + project).retest,[])
    catalog[0].expected = project === 'shop' ? 'Invoice paid at 1200 minor units' : 'Revised expectation'
    writeFileSync(join(tmp,'revised'),JSON.stringify(catalog))
    run('qa','impact revised baseline-' + project + ' selection-' + project + (project === 'academy' ? ' family' : ''))
    assert.deepEqual(json('selection-' + project).changed,[catalog[0].id])
    assert.deepEqual(json('selection-' + project).retest,catalog.map(c => c.id))
  }
  console.log('Validated', manifest.version, names.length, 'skills and QA fixtures')
} finally {
  rmSync(tmp, {recursive:true, force:true})
}
