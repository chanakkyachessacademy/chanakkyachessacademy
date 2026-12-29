import { expect } from '@playwright/test'
import type { Page } from 'playwright'
import { academyDate } from '../../src/lib/academy/calendar'
import type { GuideCheck } from './expanded-guide'
import { base, blocked, pass, verify, type Role } from './context'

const report = '/admin/student-memberships'
const heading = (page: Page) => page.getByRole('heading', { name: 'Student Memberships & Fees', exact: true })
const headers = { Origin: base }
const password = 'WalkthroughRoster@2026'
const checks: GuideCheck[] = []

type FixtureInput = {
  name?: string
  roles?: ('user' | 'admin' | 'coach')[]
  plan?: 'none' | 'beginner' | 'intermediate' | 'advanced'
  academyEnrollmentStatus?: 'current' | 'discontinued'
  subscriptionExpiresAt?: string
}

function check(title: string, action: string, expected: string, run: GuideCheck['run'], role: Role = 'admin', route = report) {
  checks.push({
    id: `62-${checks.length + 1}`, title, role, route, action, expected,
    evidence: 'Record the visible status, count, destination, or redirect for the check.',
    run,
  })
}

function routeWith(query: Record<string, string>) {
  return `${report}?${new URLSearchParams(query)}`
}

function table(page: Page) {
  return page.getByRole('region', { name: 'Student memberships and fees results' })
}

function row(page: Page, student: { name: string }) {
  return table(page).getByRole('row').filter({ has: page.getByRole('rowheader', { name: new RegExp(student.name) }) })
}

function shortcut(page: Page, name: string) {
  return page.getByRole('navigation', { name: 'Student report shortcuts' }).getByRole('link', { name: new RegExp(name) })
}

function fixture(page: Page, name: string) {
  const prefix = `QA ${name.replace(/[^a-z0-9-]/gi, '').slice(0, 24)} ${crypto.randomUUID().slice(0, 8)}`
  const resources: string[] = []
  let number = 0

  async function create(collection: 'users' | 'academy-fees' | 'payments', data: Record<string, unknown>) {
    const response = await page.request.post(`/api/${collection}`, { headers, data })
    verify(response.ok(), `The disposable ${collection} fixture returned HTTP ${response.status()}.`)
    const { doc } = await response.json() as { doc: { id: string } }
    resources.push(`/api/${collection}/${doc.id}`)
    return doc.id
  }

  return {
    prefix,
    async student(input: FixtureInput = {}) {
      const suffix = String(++number).padStart(2, '0')
      const name = `${prefix} ${input.name ?? suffix}`
      const email = `${prefix.toLowerCase().replaceAll(' ', '-')}-${suffix}@example.test`
      const id = await create('users', { roles: ['user'], ...input, name, email, password })
      return { id, name, email }
    },
    fee(student: string, status: 'paid' | 'outstanding' | 'waived', title: string, dayOffset = -1) {
      return create('academy-fees', {
        student, status, title, currency: 'INR', amount: 1250,
        dueOn: academyDate(new Date(Date.now() + dayOffset * 86_400_000)),
      })
    },
    payment(user: string, status: 'successful' | 'refunded' | 'pending', amount: number,
      bookingType: 'subscription' | 'tournament_entry' = 'subscription') {
      return create('payments', {
        user, status, amount, bookingType, currency: 'USD', gateway: 'stripe',
        orderId: `walkthrough-${crypto.randomUUID()}`,
      })
    },
    async cleanup() {
      const failures = []
      for (const resource of resources.reverse()) {
        const response = await page.request.delete(resource, { headers })
        if (!response.ok() && response.status() !== 404) failures.push(response.status())
      }
      verify(!failures.length, `Could not remove disposable report data (HTTP ${failures.join(', ')}).`)
    },
  }
}

function scenario(
  title: string, action: string, expected: string,
  observe: (page: Page, data: ReturnType<typeof fixture>, open: (query?: Record<string, string>) => Promise<Page>) => Promise<void>,
) {
  check(title, action, expected, async run => {
    if (!run.fixtures.has('CLIENT_DEMO') || !run.fixtures.has('DISPOSABLE_DATA')) {
      return blocked('This check requires the disposable local client demo.')
    }
    const page = await run.page('admin')
    await page.setViewportSize({ width: 1440, height: 900 })
    const data = fixture(page, run.name)
    try {
      await observe(page, data, query => run.visit(routeWith({ q: data.prefix, ...query }), 'admin'))
      return pass(expected)
    } finally {
      await data.cleanup()
    }
  })
}

check('Admin can find the student fee report from the dashboard and sidebar',
  'Open Admin, find Student Memberships & Fees in Management shortcuts and Academy operations, and open the report.',
  'Both links point to the same report and the report opens.', async run => {
    const page = await run.visit('/admin', 'admin')
    await page.setViewportSize({ width: 1440, height: 900 })
    const quick = page.getByRole('navigation', { name: 'Management shortcuts' }).getByRole('link', { name: 'Student Memberships & Fees' })
    const sidebar = page.getByRole('navigation', { name: 'Academy operations' }).getByRole('link', { name: 'Student Memberships & Fees' })
    await expect(quick).toHaveAttribute('href', report)
    await expect(sidebar).toHaveAttribute('href', report)
    await quick.click()
    await expect(heading(page)).toBeVisible({ timeout: 20000 })
    return pass('Both navigation links point to the report and the dashboard shortcut opened it.')
  }, 'admin', '/admin')

scenario('An active plan and two fee states can appear together',
  'Open an active Intermediate student who has one paid fee and one outstanding fee.',
  'The row shows Intermediate, Active plan, one paid fee and one outstanding fee.', async (page, data, open) => {
    const student = await data.student({ plan: 'intermediate', subscriptionExpiresAt: '2099-12-31T00:00:00.000Z' })
    await data.fee(student.id, 'paid', 'Paid term fee')
    await data.fee(student.id, 'outstanding', 'Outstanding term fee', 7)
    await open()
    const result = row(page, student)
    await expect(result).toContainText('Intermediate')
    await expect(result).toContainText('Active plan')
    await expect(result).toContainText('1 paid · 1 outstanding')
  })

scenario('An email search can be submitted from the keyboard',
  'Enter a student’s full email and press Enter in the search field.',
  'The email search keeps its value and shows the matching student only.', async (page, data, open) => {
    const student = await data.student({ name: 'First Student' })
    const other = await data.student({ name: 'Second Student' })
    await open()
    const search = page.getByRole('searchbox', { name: 'Student search' })
    await search.fill(student.email)
    await search.press('Enter')
    await expect(page).toHaveURL(url => url.searchParams.get('q') === student.email, { timeout: 15000 })
    await expect(search).toHaveValue(student.email)
    await expect(row(page, student)).toBeVisible()
    await expect(row(page, other)).toHaveCount(0)
  })

scenario('The paid fee link opens the matching ledger record',
  'Select a paid academy fee from the student result.',
  'The link points to the same student fee record in Payload.', async (page, data, open) => {
    const student = await data.student()
    const fee = await data.fee(student.id, 'paid', 'Confirmed academy invoice')
    await open()
    const link = row(page, student).getByRole('link', { name: /Confirmed academy invoice/ })
    await expect(link).toHaveAttribute('href', `/admin/collections/academy-fees/${fee}`)
    await link.click()
    await expect(page).toHaveURL(url => url.pathname === `/admin/collections/academy-fees/${fee}`, { timeout: 20000 })
  })

scenario('A fee due today is outstanding without being overdue',
  'Compare a fee due today, tomorrow, and yesterday using the academy date.',
  'All three are outstanding and only yesterday’s fee is overdue.', async (page, data, open) => {
    const student = await data.student()
    for (const offset of [-1, 0, 1]) await data.fee(student.id, 'outstanding', `Term fee offset ${offset}`, offset)
    await open({ fee: 'overdue' })
    await expect(row(page, student)).toContainText('0 paid · 3 outstanding')
    await expect(row(page, student).getByText('1 overdue', { exact: true })).toBeVisible()
  })

scenario('A waived fee does not add a payment or a balance',
  'Open a student whose only fee was waived, then choose Has paid fees.',
  'The waived record is excluded from the fee totals and the paid filter.', async (page, data, open) => {
    const student = await data.student()
    await data.fee(student.id, 'waived', 'Waived academy invoice')
    await open()
    await expect(row(page, student)).toContainText('No paid or outstanding fees')
    await open({ fee: 'paid' })
    await expect(page.getByText('No students match these filters.')).toBeVisible()
  })

scenario('A free student can have a paid academy fee',
  'Create a paid academy fee for a student with no plan and select Free and Has paid fees.',
  'The student remains Free with No plan and appears in the paid fee filter.', async (page, data, open) => {
    const student = await data.student()
    await data.fee(student.id, 'paid', 'Special class fee')
    await open({ membership: 'free', fee: 'paid' })
    const result = row(page, student)
    await expect(result).toContainText('No plan')
    await expect(result.getByText('Free', { exact: true })).toBeVisible()
    await expect(result).toContainText('1 paid · 0 outstanding')
  })

scenario('Expired and free accounts remain separate',
  'Filter a former Beginner plan with a past expiration alongside a free student.',
  'The expired filter includes the former Beginner plan and excludes the free account.', async (page, data, open) => {
    const former = await data.student({ plan: 'beginner', subscriptionExpiresAt: '2000-01-01T00:00:00.000Z' })
    const free = await data.student()
    await open({ membership: 'expired' })
    await expect(row(page, former)).toContainText('Beginner')
    await expect(row(page, former)).toContainText('Expired plan')
    await expect(row(page, free)).toHaveCount(0)
  })

scenario('An Admin enrollment edit moves the student to Discontinued',
  'Change the disposable student’s Academy Enrollment Status in the Admin user record and reopen the report.',
  'The student moves to Discontinued while retaining the recorded Advanced plan.', async (page, data, open) => {
    const student = await data.student({ plan: 'advanced', subscriptionExpiresAt: '2099-12-31T00:00:00.000Z' })
    await open({ membership: 'active' })
    await expect(row(page, student)).toBeVisible()
    await page.goto(`/admin/collections/users/${student.id}`, { waitUntil: 'domcontentloaded' })
    const control = page.locator('#field-academyEnrollmentStatus').getByRole('combobox')
    await expect(control).toBeVisible({ timeout: 20000 })
    await control.press('ArrowDown')
    await page.getByRole('option', { name: 'Discontinued', exact: true }).click()
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect.poll(async () => (await (await page.request.get(`/api/users/${student.id}`, { headers })).json()).academyEnrollmentStatus,
      { timeout: 20000 }).toBe('discontinued')
    await open({ membership: 'discontinued' })
    await expect(row(page, student)).toContainText('Discontinued')
    await expect(row(page, student)).toContainText('Advanced')
  })

scenario('The Discontinued shortcut retains the search and clears other filters',
  'Start with a matching search and conflicting plan and fee filters, then choose the Discontinued shortcut.',
  'The search remains and the discontinued student becomes visible.', async (page, data, open) => {
    const student = await data.student({ academyEnrollmentStatus: 'discontinued', plan: 'advanced' })
    await open({ plan: 'beginner', fee: 'paid' })
    await expect(page.getByText('No students match these filters.')).toBeVisible()
    await shortcut(page, 'Discontinued').click()
    await expect(page).toHaveURL(url => url.searchParams.get('q') === data.prefix &&
      url.searchParams.get('membership') === 'discontinued' && !url.searchParams.get('plan') && !url.searchParams.get('fee'))
    await expect(row(page, student)).toBeVisible()
  })

scenario('Only successful subscription payments count as membership payments',
  'Compare successful membership, refunded membership, pending membership, and successful tournament payments for the same student.',
  'The latest membership payment displays the successful subscription amount only.', async (page, data, open) => {
    const student = await data.student()
    await data.payment(student.id, 'successful', 50)
    await data.payment(student.id, 'refunded', 70)
    await data.payment(student.id, 'pending', 80)
    await data.payment(student.id, 'successful', 90, 'tournament_entry')
    await open()
    const result = row(page, student)
    await expect(result).toContainText('50.00')
    await expect(result).not.toContainText(/70\.00|80\.00|90\.00/)
  })

scenario('The latest successful membership payment links to its receipt record',
  'Create two successful subscription payments and open the latest one from the report.',
  'The row links to the newer payment record.', async (page, data, open) => {
    const student = await data.student()
    await data.payment(student.id, 'successful', 35)
    const latest = await data.payment(student.id, 'successful', 55)
    await open()
    const link = row(page, student).getByRole('link', { name: /55\.00/ })
    await expect(link).toHaveAttribute('href', `/admin/collections/payments/${latest}`)
    await link.click()
    await expect(page).toHaveURL(url => url.pathname === `/admin/collections/payments/${latest}`, { timeout: 20000 })
  })

scenario('Clear filters resets the form and result URL',
  'Open a result with a search and conflicting filters, then choose Clear filters.',
  'The results return with blank search, all plans, and all fee statuses.', async (page, data, open) => {
    await data.student()
    await open({ plan: 'advanced', fee: 'paid' })
    await expect(page.getByText('No students match these filters.')).toBeVisible()
    await page.getByRole('link', { name: 'Clear filters', exact: true }).click()
    await expect(page).toHaveURL(new URL(report, base).href)
    await expect(page.getByRole('searchbox', { name: 'Student search' })).toHaveValue('')
    await expect(page.getByLabel('Plan', { exact: true })).toHaveValue('')
    await expect(page.getByLabel('Academy fees', { exact: true })).toHaveValue('')
  })

scenario('Pagination retains the search and membership filter',
  'Scope the report to 26 disposable free students and move between both result pages.',
  'Page one shows 25 results, page two shows the remaining student, and the filters persist.', async (page, data, open) => {
    for (let count = 0; count < 26; count += 4) {
      await Promise.allSettled(Array.from({ length: Math.min(4, 26 - count) }, () => data.student())).then(results => {
        for (const result of results) if (result.status === 'rejected') throw result.reason
      })
    }
    await open({ membership: 'free' })
    await expect(page.getByText('Showing 1–25 of 26 students')).toBeVisible()
    await page.getByRole('link', { name: 'Next page' }).click({ timeout: 60000 })
    await expect(page).toHaveURL(url => url.searchParams.get('page') === '2' &&
      url.searchParams.get('q') === data.prefix && url.searchParams.get('membership') === 'free')
    await expect(page.getByText('Showing 26–26 of 26 students')).toBeVisible()
    await page.getByRole('link', { name: 'Previous page' }).click({ timeout: 60000 })
    await expect(page.getByText('Showing 1–25 of 26 students')).toBeVisible()
  })

scenario('The mobile report keeps the document within the viewport',
  'At 390px wide, focus and scroll the report results to reach the last column.',
  'The document fits the viewport and the membership payment column is reachable by keyboard.', async (page, data, open) => {
    const student = await data.student()
    await data.payment(student.id, 'successful', 55)
    await page.setViewportSize({ width: 390, height: 850 })
    await open()
    const results = table(page)
    await results.focus()
    await expect(results).toBeFocused()
    verify(await page.evaluate(() => document.documentElement.scrollWidth <= 391), 'The report widens the mobile document.')
    await page.keyboard.press('End')
    const payment = row(page, student).getByRole('link', { name: /55\.00/ })
    await payment.focus()
    await expect(payment).toBeFocused()
    await expect(payment).toBeInViewport()
  })

for (const [role, destination] of [['guest', '/admin/login'], ['student', '/dashboard'], ['coach', '/coach']] as const) {
  check(`${role === 'guest' ? 'Guest' : role === 'student' ? 'Student' : 'Coach'} access to the report is restricted`,
    'Open the Student Memberships & Fees URL with the designated account role.',
    `The browser redirects to ${destination} before rendering the private report.`, async run => {
      const page = await run.visit(routeWith({ membership: 'discontinued' }), role)
      await expect(page).toHaveURL(url => url.pathname === destination, { timeout: 20000 })
      await expect(heading(page)).toHaveCount(0)
      if (role === 'guest') {
        verify(new URL(page.url()).searchParams.get('redirect') === `${report}?membership=discontinued`,
          'The Admin sign-in URL did not preserve the requested report filter.')
      }
      return pass(`Chromium redirected to ${destination} without rendering the report.`)
    }, role)
}

export const membershipReportModule = { number: 62, title: 'Admin student membership and fee audit', category: 'admin', role: 'admin' as const, checks }
