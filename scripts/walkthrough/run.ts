import { managementReport } from './management-report'
import { chromium, type BrowserContext, type Locator, type Page } from 'playwright'
import { expect } from '@playwright/test'
import { mkdir, readFile, writeFile, access, unlink, rename } from 'node:fs/promises'
import path from 'node:path'
import { createInterface } from 'node:readline/promises'
import { parseArgs } from 'node:util'
import { setTimeout } from 'node:timers/promises'
import { procedures, type Supervised } from './procedures'
import {
  base,
  guideOrigin,
  blocked,
  credentials,
  MissingFixture,
  CheckFailure,
  type Role,
  type Result,
} from './context'

const { values: args } = parseArgs({
  options: {
    coverage: { type: 'boolean' },
    retry: { type: 'boolean' },
    module: { type: 'string' },
    step: { type: 'string' },
    resume: { type: 'boolean' },
    run: { type: 'string' },
    headless: { type: 'boolean' },
    checkpoint: { type: 'boolean' },
    assist: { type: 'boolean' },
    'supervised-only': { type: 'boolean' },
    'record-blocked': { type: 'boolean' },
    'review-file': { type: 'string' },
    'fixture-tag': { type: 'string' },
  },
})
const ids = Object.keys(procedures)
const raw = await readFile('scripts/walkthrough/guide.html', 'utf8')
const guideIds = Array.from(
  raw.matchAll(/class="step-subcheck"[^>]+id="chk-(\d+-\d+)"/g),
  (m) => m[1],
)
const moduleCount = new Set(guideIds.map((id) => id.split('-')[0])).size
const drift = [
  ...guideIds.filter((id) => !ids.includes(id)),
  ...ids.filter((id) => !guideIds.includes(id)),
]
if (
  drift.length ||
  new Set(guideIds).size !== guideIds.length ||
  !guideIds.length
)
  throw Error('Guide coverage changed: ' + drift.join(', '))
if (args.coverage) {
  let reviewed = 0
  const modules = raw.matchAll(/class="step-card" id="(step-mod-(\d+))"[^>]*>([\s\S]*?)(?=class="step-card" id="step-mod-|<!-- TAB 2)/g)
  for (const [, cardId, moduleId, markup] of modules) {
    const route = markup.match(/href="([^"]+)"[^>]*class="link-out-btn"/)?.[1]
    const role = markup.match(/class="role-badge[^"]*">([^<]+)</)?.[1]
    const checks = markup.matchAll(/<label class="checklist-item" id="item-(\d+-\d+)"([^>]*)>([\s\S]*?)<\/label>/g)
    for (const [, id, attributes, check] of checks) {
      const number = ++reviewed
      const path = attributes.match(/data-route="([^"]+)"/)?.[1] ?? route
      const actor = attributes.match(/data-role="([^"]+)"/)?.[1] ?? role
      const expected = check.match(/class="checklist-expected">\s*<strong>Expected Result:<\/strong>\s*(\S[\s\S]*?)<\/div>/)?.[1]
      const action = check.match(/class="checklist-action">\s*<strong>Action:<\/strong>\s*(\S[\s\S]*?)<\/div>/)?.[1]
      const evidence = check.match(/class="checklist-evidence">\s*<strong>Evidence:<\/strong>\s*(\S[\s\S]*?)<\/div>/)?.[1]
      if (id !== guideIds[number - 1] || !id.startsWith(Number(moduleId) + '-') ||
        !check.includes(`data-step="${cardId}"`) || !actor?.trim() || !path?.startsWith('/') || path.startsWith('//') ||
        !/class="checklist-title">\s*[^<\s]/.test(check) || !action || !expected || (Number(moduleId) >= 19 && !evidence)) {
        throw Error('Incomplete or misplaced guide workflow ' + id)
      }
    }
  }
  if (reviewed !== guideIds.length) throw Error('Some checklist items are missing workflow metadata.')
  console.log(`${guideIds.length} guide workflows verified across ${moduleCount} modules. Each has a role, title, action, expected result, local route, and matching runner procedure.`)
  process.exit(0)
}
const requestedSteps = args.step?.split(',')
if (requestedSteps?.some(id => !guideIds.includes(id))) throw Error('Unknown guide step.')
const selected = [...new Set(requestedSteps ?? guideIds)].filter(id => !args.module || id.split('-')[0] === args.module)
if (!selected.length) throw Error('No matching guide step.')
const unattended = Boolean((args.headless || args.checkpoint) && args['record-blocked'] && !args.assist && !args['supervised-only'])
const root = path.resolve('test-results/chess-walkthrough')
await mkdir(root, { recursive: true })
const pointer = path.join(root, 'latest.txt')
const name =
  args.run ??
  (args.resume
    ? (await readFile(pointer, 'utf8')).trim()
    : new Date().toISOString().replace(/[:.]/g, '-'))
if (!/^[a-zA-Z0-9_-]+$/.test(name)) throw Error('Invalid run name.')
if (args['fixture-tag'] && !/^[a-zA-Z0-9_-]{1,24}$/.test(args['fixture-tag'])) throw Error('Invalid fixture tag.')
const fixtureName = args['fixture-tag'] ? name + '-' + args['fixture-tag'] : name
const dir = path.join(root, name)
const reviewed: Record<string, Result> = args['review-file']
  ? JSON.parse(await readFile(path.join(dir, path.basename(args['review-file'])), 'utf8')) : {}
for (const [id, item] of Object.entries(reviewed)) {
  if (!guideIds.includes(id) || !['Pass','Partial','Fail','Blocked'].includes(item.outcome) || !item.evidence?.trim()) throw Error('Invalid assisted evidence for ' + id)
}
await mkdir(dir, { recursive: true })
const marker = path.join(dir, 'started')
if (!args.resume) {
  await writeFile(marker, '', { flag: 'wx' })
} else {
  await access(marker)
}
await writeFile(pointer, name)
const owner = await chromium.launchPersistentContext(path.join(dir, 'profile'), {
  headless: !!args.headless,
  baseURL: guideOrigin,
  serviceWorkers: 'block',
})
const useTestMedia = selected.includes('18-11') && process.env.QA_LIVE_CLASSROOM === '1'
const browser = await chromium.launch({
  headless: !!args.headless,
  args: useTestMedia ? ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--allow-insecure-localhost'] : [],
})
const guide = owner.pages()[0] ?? (await owner.newPage())
const contexts = new Map<Role, BrowserContext>()
const pages = new Map<Role, Page>()
const unavailableRoles = new Map<Role, MissingFixture>()
const term = createInterface({ input: process.stdin, output: process.stdout, terminal: false })
const lines = term[Symbol.asyncIterator]()
async function input() {
  const entry = await lines.next()
  if (entry.done) throw new Error('Assisted run interrupted. Resume in a terminal.')
  return entry.value.trim()
}
let activeWorkPage: Page | undefined
async function page(role: Role = 'guest') {
  const unavailable = unavailableRoles.get(role)
  if (unavailable) throw unavailable
  const old = pages.get(role)
  if (old && !old.isClosed()) {
    activeWorkPage = old
    return old
  }
  const ctx = await browser.newContext({
    baseURL: base,
    viewport: { width: 1280, height: 850 },
    ignoreHTTPSErrors: useTestMedia && (role === 'student' || role === 'coach') &&
      /^https:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(process.env.CLASSROOM_VIDEO_ORIGIN ?? ''),
  })
  contexts.set(role, ctx)
  try {
    if (role !== 'guest') {
      const login = await ctx.request.post('/api/users/login', { headers: { Origin: base }, data: credentials(role) })
      if (!login.ok())
        throw new MissingFixture('Dedicated ' + role + ' account could not authenticate.')
      const user = (await login.json()).user
      const expectedStaffRole = role === 'manager' ? 'coach' : role
      if ((expectedStaffRole === 'admin' || expectedStaffRole === 'coach') && !user?.roles?.includes(expectedStaffRole))
        throw new MissingFixture('Fixture lacks ' + expectedStaffRole + ' role.')
      if (
        (role === 'student' || role === 'free' || role === 'guardian') &&
        user?.roles?.some((r: string) => ['coach', 'admin'].includes(r))
      )
        throw new MissingFixture('Student fixture has elevated permissions.')
    }
    const p = await ctx.newPage()
    p.setDefaultTimeout(20000)
    p.setDefaultNavigationTimeout(60000)
    pages.set(role, p)
    activeWorkPage = p
    return p
  } catch (e) {
    if (e instanceof MissingFixture) unavailableRoles.set(role, e)
    await ctx.close()
    contexts.delete(role)
    throw e
  }
}
async function visit(route: string, role: Role = 'guest') {
  const url = new URL(route, base)
  if (url.origin !== base) throw Error('Walkthrough route must be local.')
  const p = await page(role)
  try {
    await p.goto(url.href, { waitUntil: 'domcontentloaded' })
  } catch (error) {
    if (!(error instanceof Error) || !/ERR_ABORTED|interrupted by another navigation/.test(error.message)) throw error
    await p.goto(url.href, { waitUntil: 'domcontentloaded' })
  }
  if (!url.pathname.startsWith('/admin') && !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/routes/')) {
    const ready = p.locator('html[data-app-ready="true"]')
    try {
      await ready.waitFor({ state: 'attached', timeout: 15000 })
    } catch {
      // A webpack development reload can interrupt the first hydration while a route compiles.
      await p.reload({ waitUntil: 'domcontentloaded' })
      await ready.waitFor({ state: 'attached', timeout: 45000 })
    }
  }
  return p
}
// The terminal accepts compact role/label actions and returns a bounded accessibility snapshot.
// The same page is visible for human interaction. Never return field values or credential text.
async function availableFixtures(): Promise<string[]> {
  if (guideOrigin !== base) {
    const marker = process.env.QA_TARGET_FIXTURE_MARKER
    if (!marker || !/^[a-f0-9]{32}$/.test(marker)) return []
    const response = await guide.request.get(base + '/qa-fixture-' + marker + '.json', { maxRedirects: 0 })
    if (!response.ok()) return []
    const manifest = await response.json()
    if (manifest.origin !== base || manifest.marker !== marker || !Array.isArray(manifest.fixtures)) return []
    return manifest.fixtures.filter((flag: string) => ['DISPOSABLE_DATA', 'CLIENT_DEMO', 'MAIL_CAPTURE', 'OFFLINE_AI', 'EXTENDED_ACADEMY', 'HOSTED_STRIPE', 'QA_AI_MODEL'].includes(flag))
  }
  if (unattended) {
    const layout = await guide.request.get('/test-guide/session', { timeout: 90000 })
    if (!layout.ok()) throw Error('The guide session returned HTTP ' + layout.status())
    return ((await layout.text()).match(/data-fixtures="([A-Z_ ]*)"/)?.[1] ?? '').split(' ').filter(Boolean)
  }
  const flags = await guide.getByTestId('qa-environment').getAttribute('data-fixtures')
  return (flags || '').split(' ').filter(Boolean)
}
async function supervise(
  plan: Supervised,
  id: string,
  expected: string,
  action: string,
  serverFixtures: ReadonlySet<string>,
): Promise<Result> {
  if (reviewed[id]) return reviewed[id]
  if (plan.fixture && !serverFixtures.has(plan.fixture))
    return blocked('Requires ' + plan.fixture.toLowerCase().replaceAll('_', ' ') + ' fixture.')
  if (plan.payment) {
    if (!serverFixtures.has('MAIL_CAPTURE'))
      return blocked('Sandbox checkout requires local receipt capture.')
    const settings = await (await (await page()).request.get('/routes/payment-settings')).json()
    if (!settings.enableRazorpay || !String(settings.razorpayKeyId).startsWith('rzp_test_'))
      return blocked('Local service does not advertise an enabled Razorpay test key.')
  }
  if (args['record-blocked'] && !args.assist && !args['supervised-only']) {
    return blocked('Requires supervised browser observation at ' + plan.route + '. Resume this check with --assist.')
  }
  const prior = pages.get(plan.role)
  const continuation =
    ['7-3', '7-4', '11-4', '14-4'].includes(id) &&
    prior &&
    !prior.isClosed() &&
    prior.url().startsWith(base + '/')
  const p = continuation ? prior : await visit(plan.route, plan.role)
  if (!args.assist && !args['supervised-only']) throw new Error('ASSIST_REQUIRED')
  const journal = path.join(dir, 'pending-' + id + '.txt')
  if (plan.fixture) {
    try {
      await access(journal)
      console.log('Interrupted action: inspect the existing QA record before retrying.')
    } catch {
      await writeFile(journal, 'Inspect existing side effects before retry.')
    }
  }
  return inspectResult(p, id, action, expected)
}
type ReportRow = Omit<Result, 'outcome'> & {
  id: string; module: string; role: string; title: string; action: string; expected: string
  route: string; evidencePrompt: string; outcome: Result['outcome'] | 'Untested'
}

async function unattendedReport(destination: string): Promise<ReportRow[]> {
  const response = await guide.request.get('/test-guide/index.html', { timeout: 90000 })
  if (!response.ok()) throw Error('The guide markup returned HTTP ' + response.status())
  const rows = await guide.evaluate(html => {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    return Array.from(doc.querySelectorAll('.step-card')).flatMap(card =>
      Array.from(card.querySelectorAll('.checklist-item')).map(item => ({
        id: item.id.replace('item-', ''),
        module: card.querySelector('.step-title')?.firstChild?.textContent?.trim() ?? '',
        role: item.getAttribute('data-role') ?? card.querySelector('.role-badge')?.textContent?.trim() ?? '',
        title: item.querySelector('.checklist-title')?.textContent?.trim() ?? '',
        action: item.querySelector('.checklist-action')?.textContent?.trim().replace(/^Action:\s*/, '') ?? '',
        expected: item.querySelector('.checklist-expected')?.textContent?.trim().replace(/^Expected Result:\s*/, '') ?? '',
        route: item.getAttribute('data-route') ?? card.querySelector('.link-out-btn')?.getAttribute('href') ?? '/',
        evidencePrompt: item.querySelector('.checklist-evidence')?.textContent?.trim().replace(/^Evidence:\s*/, '') ?? '',
        outcome: 'Untested' as const,
        evidence: '',
      })),
    )
  }, await response.text()) as ReportRow[]
  if (rows.map(row => row.id).join() !== guideIds.join()) throw Error('Running site differs from the checked-out guide.')
  if (!args.resume) return rows
  const previous = new Map((JSON.parse(await readFile(destination, 'utf8').catch(() => '[]')) as ReportRow[]).map(row => [row.id, row]))
  return rows.map(row => {
    const saved = previous.get(row.id)
    return saved?.evidence ? { ...row, outcome: saved.outcome, evidence: saved.evidence } : row
  })
}

async function inspectResult(
  p: Page,
  id: string,
  action: string,
  expected: string,
  initial?: Result,
): Promise<Result> {
  console.log(
    JSON.stringify({
      id,
      run: name,
      action,
      expected,
      initial,
      commands: [
        'keep (accept automatic observation)',
        'inspect',
        'scope ROLE NAME or scope clear',
        'click ROLE NAME',
        'choose LABEL = OPTION',
        'drag e2 e4',
        'fill LABEL = VALUE',
        'Pass/Fail/Partial/Blocked EVIDENCE',
      ],
    }),
  )
  let scope: Locator | Page = p
  for (;;) {
    const cmd = await input()
    if (cmd === 'keep' && initial) return initial
    const done = /^(Pass|Fail|Partial|Blocked) (.{4,400})$/.exec(cmd)
    if (done) return { outcome: done[1] as Result['outcome'], evidence: done[2] }
    try {
      if (cmd === 'inspect') {
        const controls = await scope
          .getByRole('button')
          .evaluateAll((els) =>
            els.map(
              (el) =>
                el.getAttribute('aria-label') || el.textContent || el.getAttribute('title') || '',
            ),
          )
        console.log(
          JSON.stringify({
            buttons: controls
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 20),
            labels: (await scope.locator('label').allTextContents())
              .map((s) => s.trim().slice(0, 60))
              .slice(0, 12),
          }),
        )
      } else if (cmd === 'scope clear') {
        scope = p
      } else if (cmd.startsWith('scope ')) {
        const [, role, ...name] = cmd.split(' ')
        if (!['article', 'region', 'dialog', 'form', 'group', 'row'].includes(role)) throw Error()
        const container = p.getByRole(role as 'region', { name: name.join(' '), exact: true })
        if ((await container.count()) !== 1) throw Error()
        scope = container
      } else if (/^drag [a-h][1-8] [a-h][1-8]$/.test(cmd)) {
        const [, from, to] = cmd.split(' ')
        await scope
          .locator('[data-square="' + from + '"]')
          .dragTo(scope.locator('[data-square="' + to + '"]'))
      } else if (cmd.startsWith('click ')) {
        const [, role, ...name] = cmd.split(' ')
        if (!['button', 'link', 'tab', 'checkbox', 'radio'].includes(role)) throw Error()
        await scope.getByRole(role as 'button', { name: name.join(' '), exact: true }).click()
      } else if (cmd.startsWith('fill ') || cmd.startsWith('choose ')) {
        const split = cmd.indexOf(' = ')
        if (split < 0) throw Error()
        const control = scope.getByLabel(cmd.slice(cmd.indexOf(' ') + 1, split), { exact: true })
        if (cmd.startsWith('choose ')) await control.selectOption({ label: cmd.slice(split + 3) })
        else await control.fill(cmd.slice(split + 3))
      } else console.log('Unknown action.')
    } catch {
      console.log('Control unavailable or ambiguous. Inspect the active page.')
    }
  }
}
try {
  const dest = path.join(dir, 'report.json')
  const checkpoint = unattended ? await unattendedReport(dest) : undefined
  const byId = new Map(checkpoint?.map(row => [row.id, row]))
  const picker = guide.getByLabel('Choose a check')
  let pending: Set<string>
  if (checkpoint) {
    pending = new Set(checkpoint.filter(row => !row.evidence).map(row => row.id))
  } else {
    await guide.goto(guideOrigin + '/test-guide/session', { waitUntil: 'commit', timeout: 90000 })
    if (args.resume) {
      const previous: ReportRow[] = JSON.parse(await readFile(dest, 'utf8').catch(() => '[]'))
      const results = Object.fromEntries(previous.filter(row => guideIds.includes(row.id) && row.evidence).map(row => [row.id, {
        outcome: row.outcome, evidence: row.evidence,
      }]))
      if (Object.keys(results).length) {
        await guide.evaluate(saved => {
          const key = 'chess-guided-qa-v1'
          const live = JSON.parse(localStorage.getItem(key) ?? '{}')
          localStorage.setItem(key, JSON.stringify({ ...saved, ...live }))
        }, results)
        await guide.reload({ waitUntil: 'commit', timeout: 90000 })
      }
    }
    await picker.waitFor({ timeout: 90000 })
    const options = await picker.locator('option').evaluateAll(options => options.map(option => ({
      id: (option as HTMLOptionElement).value, untested: option.textContent?.endsWith(' · Untested'),
    })))
    if (options.map(option => option.id).join() !== guideIds.join()) throw Error('Running site differs from the checked-out guide.')
    pending = new Set(options.filter(option => option.untested).map(option => option.id))
  }
  const fixtures = new Set(await availableFixtures())
  let stopped = false
  for (const id of selected) {
    const retry = args.retry && (requestedSteps?.includes(id) || args.module === id.split('-')[0])
    if (!pending.has(id) && !retry) continue
    if (!checkpoint) {
      await picker.selectOption(id)
      await expect(guide.getByTestId('active-check')).toHaveAttribute('data-check-id', id)
    }
    activeWorkPage = undefined
    const check = procedures[id]
    const row = byId.get(id)
    const action = row?.action ?? await guide.getByTestId('check-action').innerText()
    const expected = row?.expected ?? await guide.getByTestId('check-expected').innerText()
    let result: Result
    try {
      result =
        typeof check === 'function'
          ? await check({ id, name: fixtureName, fixtures, page, visit, contexts })
          : await supervise(check, id, expected, action, fixtures)
    } catch (e) {
      if (e instanceof Error && e.message === 'ASSIST_REQUIRED') {
        console.log(id + ' needs interactive review. Resume with --resume --assist.')
        stopped = true
        break
      }
      if (e instanceof Error && e.message.includes('Assisted run interrupted')) throw e
      if (e instanceof MissingFixture) result = blocked(e.message)
      else if (e instanceof CheckFailure) result = { outcome: 'Fail', evidence: e.message }
      else {
        const message = e instanceof Error ? e.message : ''
        const cause = message.match(
          /(?:getByRole|getByText|getByLabel|getByPlaceholder|locator)\([^\n]{1,100}?\)/,
        )?.[0]
        const currentURL = (activeWorkPage as Page | undefined)?.url()
        const route = currentURL?.startsWith(base + '/') ? new URL(currentURL).pathname : ''
        result = {
          outcome: 'Fail',
          evidence: (
            'Expected browser or API observation did not complete' +
            (route ? ' on ' + route : '') +
            (cause ? ' at ' + cause : '') +
            '.'
          ).slice(0, 200),
        }
      }
      const board = pages.get('guest')?.getByTestId('chessboard').first()
      if (id.startsWith('2-') || id.startsWith('3-')) {
        if (board && (await board.isVisible().catch(() => false)))
          await board
            .screenshot({ path: path.join(dir, 'check-' + id + '.png'), timeout: 2000 })
            .catch(() => {})
      }
    } finally {
      if (id === '1-2' || id === '1-3') {
        await contexts.get('guest')?.close()
        contexts.delete('guest')
        pages.delete('guest')
      }
    }
    const reviewPage = activeWorkPage as Page | undefined
    if (
      args.assist &&
      typeof check === 'function' &&
      ['Fail', 'Partial'].includes(result.outcome) &&
      reviewPage &&
      !reviewPage.isClosed()
    ) {
      result = await inspectResult(reviewPage, id, action, expected, result)
    }
    if (checkpoint && row) {
      Object.assign(row, result)
      const temporary = `${dest}.${process.pid}.tmp`
      await writeFile(temporary, JSON.stringify(checkpoint, null, 2) + '\n')
      for (let attempt = 0; ; attempt++) {
        try {
          await rename(temporary, dest)
          break
        } catch (error) {
          const code = (error as NodeJS.ErrnoException).code
          if (attempt === 8 || (code !== 'EPERM' && code !== 'EBUSY')) throw error
          await setTimeout(100 * (attempt + 1))
        }
      }
      console.log(id + ' ' + result.outcome + ' — ' + result.evidence)
      continue
    }
    await guide.bringToFront()
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        if (attempt) {
          await guide.goto(guideOrigin + '/test-guide/session?step=' + id, {
            waitUntil: 'commit', timeout: 90000,
          })
          await picker.waitFor({ timeout: 90000 })
        }
        await expect(guide.getByTestId('active-check')).toHaveAttribute('data-check-id', id)
        await guide.getByLabel('Outcome', { exact: true }).selectOption(result.outcome)
        await guide.getByRole('textbox', { name: /Observed result/ }).fill(result.evidence)
        await guide
          .getByRole('button', {
            name: id === guideIds.at(-1) ? 'Save final check' : 'Save and continue',
            exact: true,
          })
          .click()
        await expect(guide.getByRole('status')).toHaveText('Saved check ' + id + '.')
        break
      } catch (e) {
        if (attempt === 2) throw e
      }
    }
    await unlink(path.join(dir, 'pending-' + id + '.txt')).catch(() => {})
    console.log(id + ' ' + result.outcome + ' — ' + result.evidence)
  }
  if (!checkpoint) {
    const event = guide.waitForEvent('download')
    await guide.getByRole('button', { name: 'Download JSON report' }).click()
    await (await event).saveAs(dest)
  }
  const rows: ReportRow[] = checkpoint ?? JSON.parse(await readFile(dest, 'utf8'))
  if (rows.map((row) => row.id).join() !== guideIds.join()) throw Error('Report ID mismatch.')
  if (!stopped && rows.some((row) => selected.includes(row.id) && !row.evidence?.trim()))
    throw Error('A selected check lacks evidence.')
  const summary: Record<string, Record<string, number>> = {}
  for (const row of rows) {
    const moduleId = row.id.split('-')[0]
    const counts = (summary[moduleId] ??= {})
    counts[row.outcome] = (counts[row.outcome] ?? 0) + 1
  }
  const lines = [
    '# Chess walkthrough results',
    '',
    'Run ' + name,
    '',
    '| Module | Pass | Fail | Partial | Blocked | Untested |',
    '|---|---:|---:|---:|---:|---:|',
  ]
  for (const [moduleId, counts] of Object.entries(summary)) {
    const title = rows.find((row) => row.id.startsWith(moduleId + '-'))?.module ?? moduleId
    lines.push(
      '| ' +
        moduleId +
        '. ' +
        title +
        ' | ' +
        ['Pass', 'Fail', 'Partial', 'Blocked', 'Untested']
          .map((outcome) => counts[outcome] ?? 0)
          .join(' | ') +
        ' |',
    )
  }
  for (const row of rows) {
    if (row.outcome === 'Pass' || !row.evidence) continue
    lines.push('', '- **' + row.id + ' ' + row.outcome + '** — ' + row.title + '. ' + row.evidence)
  }
  await writeFile(path.join(dir, 'summary.md'), lines.join('\n') + '\n')
  await managementReport(dir, rows)
  console.log(JSON.stringify(summary))
  console.log(dest)
  if (stopped) process.exitCode = 2
} finally {
  term.close()
  await browser.close()
  await owner.close()
}
