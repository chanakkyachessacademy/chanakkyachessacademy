import { chromium, type Page } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { academyModules, probes } from './chanakkya-guide'
import { expandedModules } from './expanded-guide'
import type { Run } from './context'

const origin = 'https://chanakkyachessacademy.vercel.app'
const legacyOnly = process.argv.includes('--legacy-only')
const academyOnly = process.argv.includes('--academy-only')
const dir = 'test-results/chanakkya'
const started = new Date().toISOString()
const results: {
  id: string
  title: string
  route: string
  outcome: string
  detail: string
  ms: number
}[] = []
const browser = await chromium.launch({ channel: 'chrome' })
await mkdir(dir, { recursive: true })
const save = () =>
  writeFile(
    dir + (legacyOnly ? '/legacy.json' : academyOnly ? '/academy.json' : '/results.json'),
    JSON.stringify(
      { origin, started, updated: new Date().toISOString(), browser: browser.version(), results },
      null,
      2,
    ),
  )
async function suite(legacy: boolean) {
  const context = await browser.newContext({
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    viewport: { width: 1440, height: 920 },
  })
  await context.route('**/*', (route) => {
    const req = route.request()
    if (!['GET', 'HEAD'].includes(req.method()) || new URL(req.url()).origin !== origin)
      return route.abort()
    return route.continue()
  })
  let page: Page = await context.newPage()
  const visit = async (path: string) => {
    const url = new URL(path, origin)
    if (url.origin !== origin) throw Error('Unexpected origin')
    if (!page || page.url() !== url.href) {
      page.setDefaultTimeout(6500)
      const response = await page.goto(url.href, { waitUntil: 'commit', timeout: 60000 })
      if (!response?.ok()) throw Error('HTTP ' + response?.status())
      await page.waitForLoadState('domcontentloaded', { timeout: 90000 })
      await page.evaluate(() => document.fonts.ready)
      if (path === '/plans')
        await page.waitForLoadState('networkidle', { timeout: 6500 }).catch(() => {})
    }
    return page
  }
  const run: Run = {
    name: 'production-read-only',
    fixtures: new Set(),
    page: async () => page,
    visit,
    contexts: new Map([['guest', context]]),
    id: '',
  }
  const groups = legacy
    ? expandedModules.filter((g) => [32, 33, 34, 44].includes(g.number))
    : academyModules
  for (const group of groups) {
    if (!legacy && group.number >= 70 && page) {
      await page.close()
      page = await context.newPage()
    }
    for (const c of group.checks) {
      if (
        legacy &&
        (c.role !== 'guest' ||
          (group.number !== 32 &&
            (!c.action.startsWith('Open ' + c.route + ' and locate ') ||
              ![
                '/courses',
                '/video-classes',
                '/posts',
                '/search',
                '/tournaments',
                '/puzzles',
                '/fen-converter',
                '/games',
                '/games/external',
                '/play',
                '/play/computer',
                '/leaderboard',
                '/privacy',
                '/terms',
                '/refund-policy',
                '/achievements',
              ].includes(c.route))))
      )
        continue
      const start = Date.now()
      let outcome = 'Pass',
        detail = c.expected
      try {
        if (c.role !== 'guest') throw Error('Expected guest')
        if (legacy) {
          const r = await c.run({ ...run, id: c.id })
          outcome = r.outcome
          detail = r.evidence
        } else {
          const p = await visit(c.route)
          await probes.get(c.id)!(p)
          if (c.id === '66-1' || c.id === '70-1' || c.id === '73-1')
            await p.screenshot({ path: dir + '/' + c.id + '.png', timeout: 10000 }).catch(() => {})
        }
      } catch (error) {
        outcome = 'Fail'
        detail = String(error)
          .replace(/\x1B\[[0-9;]*m/g, '')
          .slice(0, 550)
        console.log('FAIL', c.id, detail.slice(0, 100))
      }
      results.push({
        id: c.id,
        title: c.title,
        route: c.route,
        outcome,
        detail,
        ms: Date.now() - start,
      })
      if (results.length % 20 === 0) console.log('Checked', results.length)
    }
    console.log('Module', group.number, 'complete')
  }
  await context.close()
}
const timer = setInterval(() => void save(), 15000)
try {
  if (legacyOnly) await suite(true)
  else if (academyOnly) await suite(false)
  else await Promise.all([suite(false), suite(true)])
  if (!legacyOnly && new Set(results.filter((x) => probes.has(x.id)).map((x) => x.id)).size !== 500)
    throw Error('Incomplete run')
  console.log('Total', results.length, 'Passed', results.filter((x) => x.outcome === 'Pass').length)
  if (results.some((x) => x.outcome !== 'Pass')) process.exitCode = 1
} finally {
  clearInterval(timer)
  await save()
  await browser.close()
}
