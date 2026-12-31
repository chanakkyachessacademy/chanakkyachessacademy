import { chromium } from 'playwright'
import { procedures } from './procedures'
import { mkdir, writeFile } from 'node:fs/promises'
import type { Run } from './context'
const baseURL = 'https://www.chanakkyachessacademy.in'
const b = await chromium.launch({ channel: 'chrome' })
const ctx = await b.newContext({ baseURL, reducedMotion: 'reduce', serviceWorkers: 'block' })
await ctx.route('**/*', (r) =>
  ['GET', 'HEAD'].includes(r.request().method()) && new URL(r.request().url()).origin === baseURL
    ? r.continue()
    : r.abort(),
)
await mkdir('test-results/custom-domain', { recursive: true })
const results = []
const retry = process.env.QA_CORE_IDS
for (const id of (
  retry ||
  '2-1 2-2 2-3 2-4 2-5 2-6 2-7 3-1 3-2 3-3 3-4 3-5 3-6 3-7 11-1 11-2 12-1 12-3 12-4 12-5 12-6 19-1 22-1 22-5 22-7 22-8 22-9 29-5 29-7 30-9'
).split(' ')) {
  const allowed = /^(2-[1-7]|3-[1-7]|11-[12]|12-[13456]|19-1|22-(1|5|7|8|9)|29-[57]|30-9)$/
  if (!allowed.test(id)) throw Error('Outside the public check list')
  const page = await ctx.newPage()
  page.setDefaultTimeout(15000)
  page.setDefaultNavigationTimeout(70000)
  const run: Run = {
    id,
    name: 'public-browser',
    fixtures: new Set(),
    contexts: new Map([['guest', ctx]]),
    page: async (role = 'guest') => {
      if (role !== 'guest') throw Error('Requires fixture ' + role)
      return page
    },
    visit: async (path, role = 'guest') => {
      await run.page(role)
      await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 80000 })
      await page.waitForLoadState('load', { timeout: 12000 }).catch(() => {})
      return page
    },
  }
  try {
    const check = procedures[id]
    if (typeof check !== 'function') throw Error('Requires fixture or supervised run')
    const r = await check(run)
    results.push({ id, outcome: r.outcome, detail: r.evidence })
  } catch (e) {
    results.push({
      id,
      outcome: String(e).includes('Requires fixture') ? 'Blocked' : 'Fail',
      detail: String(e).slice(0, 300),
    })
  }
  await page.close()
  console.log(id, results.at(-1)?.outcome)
  await writeFile(
    'test-results/custom-domain/core' +
      (retry ? (process.env.QA_FINAL ? '-final' : '-retry') : '') +
      '.json',
    JSON.stringify({ results }, null, 2),
  )
}
await b.close()
