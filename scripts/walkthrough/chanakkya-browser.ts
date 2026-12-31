import { chromium, type Page } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { academyModules, probes } from './chanakkya-guide'
import { expandedModules } from './expanded-guide'
import type { Run } from './context'

const origin = 'https://www.chanakkyachessacademy.in'
const legacyOnly = process.argv.includes('--legacy-only')
const academyOnly = process.argv.includes('--academy-only')
const dir = 'test-results/custom-domain'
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
    dir +
      (process.env.QA_PUBLIC_MODULES && /^\d+(,\d+)*$/.test(process.env.QA_PUBLIC_MODULES)
        ? '/modules-' + process.env.QA_PUBLIC_MODULES + '.json'
        : legacyOnly
          ? process.env.QA_PUBLIC_IDS
            ? '/rechecks.json'
            : '/public.json'
          : academyOnly
            ? '/academy.json'
            : '/results.json'),
    JSON.stringify(
      { origin, started, updated: new Date().toISOString(), browser: browser.version(), results },
      null,
      2,
    ),
  )
async function suite(legacy: boolean) {
  const context = await browser.newContext({
    baseURL: origin,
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
      page.setDefaultTimeout(20000)
      const response = await page.goto(url.href, { waitUntil: 'commit', timeout: 60000 })
      if (!response?.ok()) throw Error('HTTP ' + response?.status())
      await page.waitForLoadState('domcontentloaded', { timeout: 90000 })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForLoadState('load', { timeout: 15000 }).catch(() => {})
      await page.bringToFront()
      if (
        legacy &&
        [
          '/',
          '/contact',
          '/login',
          '/register',
          '/fen-converter',
          '/puzzles',
          '/video-classes',
        ].includes(path)
      ) {
        await page
          .locator('header[data-interactive="true"]')
          .waitFor({ state: 'attached', timeout: 45000 })
        if (path === '/login' || path === '/register')
          await page.locator('#email:enabled').waitFor({ timeout: 30000 })
      }
      if (path === '/plans')
        await page.waitForLoadState('networkidle', { timeout: 6500 }).catch(() => {})
    }
    return page
  }
  const run: Run = {
    name: 'production-read-only',
    fixtures: new Set(),
    page: async (role = 'guest') => {
      if (role !== 'guest') throw Error('Guest scope only')
      return page
    },
    visit,
    contexts: new Map([['guest', context]]),
    id: '',
  }
  const groups = legacy
    ? expandedModules.filter((g) =>
        [32, 33, 34, 44, 46, 48, 50, 51, 55, 60, 61, 62, 63].includes(g.number),
      )
    : academyModules
  for (const group of groups) {
    if (
      process.env.QA_PUBLIC_MODULES &&
      !process.env.QA_PUBLIC_MODULES.split(',').includes(String(group.number))
    )
      continue
    if (!legacy && group.number >= 70 && page) {
      await page.close()
      page = await context.newPage()
    }
    for (const c of group.checks) {
      if (legacy && c.role !== 'guest') continue
      if (process.env.QA_PUBLIC_IDS && !process.env.QA_PUBLIC_IDS.split(',').includes(c.id))
        continue
      const start = Date.now()
      let outcome = 'Pass',
        detail = c.expected
      try {
        if (c.role !== 'guest') throw Error('Expected guest')
        if (legacy) {
          if ((group.number === 46 && Number(c.id.split('-')[1]) >= 37) || group.number === 50) {
            await page.close()
            page = await context.newPage()
          }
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
  if (
    !legacyOnly &&
    new Set(results.filter((x) => probes.has(x.id)).map((x) => x.id)).size !== probes.size
  )
    throw Error('Incomplete run')
  console.log('Total', results.length, 'Passed', results.filter((x) => x.outcome === 'Pass').length)
  if (results.some((x) => x.outcome !== 'Pass')) process.exitCode = 1
} finally {
  clearInterval(timer)
  await save()
  await browser.close()
}
