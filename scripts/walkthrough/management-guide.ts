import { expect } from '@playwright/test'
import type { GuideCheck } from './expanded-guide'
import { base, blocked, credentials, pass, type Run } from './context'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { Page } from 'playwright'
const checks: GuideCheck[] = []
function add(
  route: string,
  title: string,
  expected: string,
  test: (p: Page, r: Run) => Promise<void>,
  writes = false,
) {
  const url = '/management' + route
  checks.push({
    id: '64-' + (checks.length + 1),
    role: 'admin',
    route: url,
    title,
    action: title + ' in the management portal.',
    expected,
    evidence: 'Record the visible result and route.',
    run: async (r) => {
      if (writes && !r.fixtures.has('DISPOSABLE_DATA')) return blocked('Use disposable fixtures.')
      const p = await r.page('admin')
      const dir = path.resolve('test-results/chess-walkthrough', path.basename(r.name))
      const capture = r.fixtures.has('DISPOSABLE_DATA')
      const trace: string[] = []
      const observe = (response: import('playwright').Response) => {
        const url = new URL(response.url())
        if (url.origin === base && !url.pathname.startsWith('/_next/'))
          trace.push(response.request().method() + ' ' + url.pathname + ' ' + response.status())
      }
      if (capture) {
        await mkdir(path.join(dir, 'screenshots'), { recursive: true })
        await mkdir(path.join(dir, 'traces'), { recursive: true })
        p.on('response', observe)
      }
      let failed = true
      try {
        await r.visit(url, 'admin')
        await expect(p.locator('.mg h1')).toBeVisible()
        await test(p, r)
        if (capture)
          await p.screenshot({ path: path.join(dir, 'screenshots', r.id + '.png'), fullPage: true })
        failed = false
        return pass(expected)
      } finally {
        p.off('response', observe)
        if (capture && failed)
          await writeFile(path.join(dir, 'traces', r.id + '.json'), JSON.stringify(trace, null, 2))
        await p.setViewportSize({ width: 1360, height: 900 })
      }
    },
  })
}
add(
  '',
  'Check overview and CMS links',
  'Four metrics, charts, session list and all six tool links are available.',
  async (p) => {
    await expect(p.locator('.metrics a')).toHaveCount(4)
    await expect(p.getByLabel('INR collected')).toBeVisible()
    const currencies = await p.locator('meter[aria-label$=" collected"]').count()
    await expect(p.locator('meter')).toHaveCount(7 + currencies)
    await expect(p.getByText('Upcoming sessions · IST')).toBeVisible()
    for (const slug of [
      'branch-schedules',
      'student-memberships',
      'tournament-pairings',
      'exhibitions',
      'ai-tools',
      'whatsapp-fee-reminders',
    ])
      await expect(p.getByRole('navigation',{name:'Management'}).locator('a[href="/management/' + slug + '"]')).toBeVisible()
    await expect(p.locator('a[href="/admin"]')).toBeVisible()
    const count = await (
      await p.request.get('/api/contact?where[read][equals]=false&limit=1', {
        headers: { Origin: base },
      })
    ).json()
    await expect(p.locator('.metrics b').nth(2)).toHaveText(String(count.totalDocs))
    await p.locator('.metrics a').nth(2).click()
    await expect(p).toHaveURL(/inquiries.*unread/)
  },
)
for (const role of ['student', 'coach'] as const)
  add(
    role === 'coach' ? '/coaches' : '/students',
    'Search ' + role + ' profiles',
    'Search opens a matching profile with ' +
      (role === 'coach' ? 'upcoming sessions.' : 'membership and fee history.'),
    async (p) => {
      const email = credentials(role).email
      await p.getByLabel('Search').fill(email)
      await p.getByText('Apply', { exact: true }).click()
      await p.getByText('View profile →').first().click()
      await expect(
        p.getByText(role === 'coach' ? 'Upcoming sessions · IST' : 'Fee history', { exact: true }),
      ).toBeVisible()
      await expect(p.locator('.mg section')).toContainText(email)
    },
  )
add(
  '/inquiries',
  'Review a fresh inquiry',
  'Review persists and produces an audit record.',
  async (p, r) => {
    const subject = 'QA ' + r.name + ' ' + Date.now()
    const response = await p.request.post('/api/contact', {
      headers: { Origin: base },
      data: {
        subject,
        name: 'QA contact',
        email: 'qa@example.org',
        message: 'Walkthrough request for information',
      },
    })
    expect(response.ok()).toBeTruthy()
    const { doc } = await response.json()
    await r.visit('/management/inquiries?id=' + doc.id, 'admin')
    await p.getByText('Mark reviewed').click()
    await expect(p.locator('.mg article small')).toHaveText('Reviewed', { timeout: 20000 })
    await p.reload()
    await expect(p.locator('.mg article small')).toHaveText('Reviewed')
    const audit = await (
      await p.request.get('/api/audit-logs?where[inquiry][equals]=' + doc.id, {
        headers: { Origin: base },
      })
    ).json()
    expect(audit.docs.some((x: { action: string }) => x.action === 'contact_reviewed')).toBeTruthy()
  },
  true,
)
for (const status of ['paid', 'waived'])
  add(
    '/students',
    'Create a fee and mark it ' + status,
    'Invalid amounts are blocked and the ' + status + ' fee has no further settlement controls.',
    async (p, r) => {
      const title = 'QA ' + status + ' ' + Date.now()
      await p.getByText('View profile →').first().click()
      await p.getByText('Create fee', { exact: true }).click()
      await p.getByLabel('Title', { exact: true }).fill(title)
      const amount = p.getByLabel('Amount', { exact: true })
      await amount.fill('-1')
      expect(await amount.evaluate((el: HTMLInputElement) => el.checkValidity())).toBe(false)
      await amount.fill('125.50')
      await p.getByLabel('Due date').fill('2025-01-01')
      await p.getByText('Save fee').click()
      await expect(p.getByText(title)).toBeVisible({ timeout: 20000 })
      await r.visit('/management/fees?filter=overdue&q=' + encodeURIComponent(title), 'admin')
      const row = p.locator('article').filter({ hasText: title })
      if (status === 'paid') await row.getByLabel('Payment method').selectOption('Cash')
      p.once('dialog', (d) => d.accept())
      await row.getByText(status === 'paid' ? 'Record payment' : 'Waive', { exact: true }).click()
      await expect(row).toHaveCount(0, { timeout: 20000 })
      await r.visit(
        '/management/fees?filter=' + status + '&q=' + encodeURIComponent(title),
        'admin',
      )
      await expect(row.locator('small')).toHaveText(status)
      await expect(row.locator('button')).toHaveCount(0)
    },
    true,
  )
add(
  '/attendance',
  'Inspect sessions, leave and attendance',
  'The status chart filters records and pagination works when available.',
  async (p) => {
    await expect(p.getByText('Recent sessions')).toBeVisible()
    await expect(p.getByText(/Leave requests ·/)).toBeVisible()
    await p.locator('.bar').first().click()
    await expect(p).toHaveURL(/filter=present/)
    if (await p.locator('footer a').count()) {
      await p.locator('footer a').last().click()
      await expect(p).toHaveURL(/page=2/)
    }
  },
)
for (const width of [390, 768, 1440])
  add(
    '',
    'Check layout at ' + width + 'px',
    'Navigation, keyboard focus and theme control work at ' +
      width +
      'px without horizontal overflow.',
    async (p) => {
      await p.setViewportSize({ width, height: 900 })
      if (width < 901) await p.getByLabel('Menu', { exact: true }).click()
      else {
        await p.getByLabel('Collapse sidebar').click()
        await p.getByLabel('Expand sidebar').click()
      }
      await expect(p.getByRole('navigation', { name: 'Management' })).toBeVisible()
      if (width < 901) await p.getByLabel('Menu', { exact: true }).click()
      const toggle = p.getByLabel('Toggle Dark and Light Mode')
      const before = await toggle.getAttribute('title')
      await toggle.focus()
      await p.keyboard.press('Enter')
      await expect(toggle).not.toHaveAttribute('title', before!)
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      ).toBeTruthy()
    },
  )
add(
  '/account',
  'Verify portal boundaries',
  'Guest, coach and student cannot enter management or create a fee.',
  async (p, r) => {
    await expect(p.getByText('Manage account ↗')).toBeVisible()
    for (const role of ['guest', 'coach', 'student'] as const) {
      const other = await r.page(role)
      const res = await other.request.get('/management/fees', { maxRedirects: 0 })
      expect([303, 307, 308]).toContain(res.status())
      const denied = await other.request.post('/api/academy-fees', {
        headers: { Origin: base },
        data: {},
      })
      expect([401, 403]).toContain(denied.status())
    }
  },
  true,
)
add(
  '/account',
  'Verify sign-in destination and sign out',
  'Default sign-in opens management and sign-out protects it again.',
  async (p, r) => {
    await p.goto('/login/continue', { waitUntil: 'commit' })
    await p.waitForURL(url => url.pathname === '/management', { timeout: 90000 })
    await expect(p.locator('.mg h1')).toHaveText('Overview', { timeout: 30000 })
    await p.getByText('Sign out', { exact: true }).click()
    await expect(p).toHaveURL(/\/login/, { timeout: 60000 })
    const res = await p.request.get('/management', { maxRedirects: 0 })
    expect([303, 307, 308]).toContain(res.status())
    const login = await p.request.post('/api/users/login', {
      headers: { Origin: base },
      data: credentials('admin'),
    })
    expect(login.ok()).toBeTruthy()
    await r.visit('/management/account', 'admin')
  },
  true,
)
export const managementModule = {
  number: 64,
  title: 'Admin management dashboard',
  category: 'admin',
  role: 'admin' as const,
  checks,
}
