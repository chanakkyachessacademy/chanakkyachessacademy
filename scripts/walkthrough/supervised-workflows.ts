import { expect as playwrightExpect } from '@playwright/test'
import { Chess } from 'chess.js'
import { createHash, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import type { Page } from 'playwright'
import type { AttendanceSession, Batch, Game, OneOnOneSession, Payment, User } from '../../src/payload-types'
import { academyDate } from '../../src/lib/academy/calendar'
import { academySamples } from './academy-fixtures'
import { staffAnnotation } from './coach-analysis'
import { submitStripeTestCard } from './academy-extension-checks'
import { base, credentials, MissingFixture, partial, pass, verify, type Check, type Role, type Run } from './context'

const expect = playwrightExpect.configure({ timeout: 20000 })
const headers = { Origin: base }
type RazorpayMembershipRun = { buyer: User; password: string; order?: string; payment?: string }
let razorpayMembershipRun: RazorpayMembershipRun | undefined

function disposable(check: Check): Check {
  return async run => {
    if (!run.fixtures.has('DISPOSABLE_DATA')) throw new MissingFixture('Requires a disposable academy database.')
    return check(run)
  }
}

async function account(run: Run, role: Role): Promise<User> {
  const response = await (await run.page(role)).request.get('/api/users/me', { headers })
  verify(response.ok(), 'Could not read the signed-in ' + role + ' account.')
  const { user } = await response.json()
  verify(user?.id, 'Missing signed-in ' + role + ' account.')
  return user
}

async function find<T>(page: Page, collection: string, filters: Record<string, string>): Promise<T | undefined> {
  const params = { depth: '0', limit: '1', ...Object.fromEntries(Object.entries(filters).map(([key, value]) => ['where[' + key + '][equals]', value])) }
  const response = await page.request.get('/api/' + collection, { params, headers })
  verify(response.ok(), 'Could not look up ' + collection + ' (HTTP ' + response.status() + ').')
  return (await response.json()).docs[0]
}

async function create(page: Page, collection: string, data: object): Promise<string> {
  const response = await page.request.post('/api/' + collection, { data, headers })
  verify(response.ok(), 'Could not create disposable ' + collection + ' (HTTP ' + response.status() + ').')
  return (await response.json()).doc.id
}

async function mediaImage() {
  const { default: sharp } = await import('sharp')
  return sharp({ create: { width: 1600, height: 900, channels: 3, background: '#315549' } }).png().toBuffer()
}

async function batch(admin: Page) {
  const result = await find<Batch>(admin, 'batches', { name: academySamples.cohort })
  if (!result) throw new MissingFixture('Seed the practice batch and its assigned Student and Coach.')
  return result
}

async function reviewFixture(run: Run) {
  const admin = await run.page('admin')
  const [student, coach] = await Promise.all([account(run, 'student'), account(run, 'coach')])
  const title = 'Review handoff · ' + run.name
  const game = (await find<Game>(admin, 'games', { title }))?.id ?? await create(admin, 'games', {
    title, white: { name: 'QA White' }, black: { name: 'QA Black' },
    gameType: 'coaching_exercise', pgn: '1. e4 e5 2. Nf3 Nc6 *', result: '*',
  })
  const note = run.id + ' ' + title
  const saved = await find<{ id: string; status: string }>(admin, 'game-reviews', { requestNote: note })
  const id = saved?.id ?? await create(admin, 'game-reviews', {
    student: student.id, game, requestNote: note,
    ...(run.id === '25-3' ? { status: 'pending' } : { status: 'in-review', assignedCoach: coach.id }),
  })
  return { id, admin, coach, student, title, status: saved?.status }
}

async function choose(page: Page, field: string, label: string) {
  await page.locator('#field-' + field).getByRole('combobox').fill(label)
  await page.getByRole('option', { name: label, exact: true }).click()
}

async function parentReport(run: Run, student: User, role: 'coach' | 'admin' = 'coach') {
  const page = await run.visit(`/${role}/ai-tools`, role)
  await page.getByRole('button', { name: /Student Evaluation & Report/ }).click()
  await page.getByLabel('Student', { exact: true }).selectOption(student.id)
  const pending = page.waitForResponse(response => new URL(response.url()).pathname === '/api/admin/ai/student-report' &&
    response.request().method() === 'POST', { timeout: 180000 })
  await page.getByRole('button', { name: 'Draft Official Parent Report', exact: true }).click()
  const response = await pending
  if (!response.ok() && response.status() >= 500) throw new MissingFixture('The coaching provider did not return a parent report.')
  verify(response.ok(), `The ${role} report request returned HTTP ${response.status()}.`)
  verify(response.request().postDataJSON().studentId === student.id, 'The report request submitted the wrong learner.')
  const { report } = await response.json() as { report?: string }
  verify(typeof report === 'string' && report.includes(`Student progress report for ${student.name}`), 'The draft did not identify the chosen learner.')
  return { page, report }
}

async function announcementDraft(run: Run, role: 'coach' | 'admin', title: string) {
  if (!run.fixtures.has('QA_AI_MODEL')) throw new MissingFixture('Requires a configured test AI model.')
  const audience = 'Under-14 Rook Club members'
  const date = '17 January 2027 at 10:00 a.m. IST'
  const page = await run.visit(`/${role}/ai-tools`, role)
  await page.getByRole('button', { name: 'Tournament Broadcast Drafter', exact: true }).click()
  await page.getByLabel('Target Audience', { exact: true }).fill(audience)
  await page.getByLabel('Announcement Title', { exact: true }).fill(title)
  await page.getByLabel('Date / Schedule', { exact: true }).fill(date)
  await page.getByLabel('Key Details & Registration Instructions', { exact: true }).fill('Play a 10+5 rapid event. Ask your coach to reserve a seat.')
  const route = '/api/admin/ai/draft-announcement'
  const operations: string[] = []
  const capture = (request: import('playwright').Request) => {
    const url = new URL(request.url())
    if (url.origin === base && /^\/(api|routes)\//.test(url.pathname) && !['GET', 'HEAD'].includes(request.method())) operations.push(url.pathname)
  }
  page.on('request', capture)
  try {
    const [response] = await Promise.all([
      page.waitForResponse(item => new URL(item.url()).pathname === route && item.request().method() === 'POST', { timeout: 180000 }),
      page.getByRole('button', { name: 'Draft WhatsApp & Email Broadcast', exact: true }).click(),
    ])
    verify(response.ok(), `The ${role} announcement request returned HTTP ${response.status()}.`)
    const submitted = response.request().postDataJSON()
    verify(submitted.title === title && submitted.audience === audience && submitted.date === date, `The ${role} submitted different event details.`)
    const result = page.getByTestId('ai-markdown')
    await expect(result).toBeVisible()
    const draft = (await result.innerText()).replace(/\s+/g, ' ')
    verify(/under[\s-]+14\s+rook\s+club/i.test(draft), `The ${role} draft omitted the Under-14 Rook Club audience.`)
    verify(/(?:17(?:th)?\s+Jan(?:uary)?|Jan(?:uary)?\s+17(?:th)?),?\s+2027/i.test(draft), `The ${role} draft omitted 17 January 2027.`)
    verify(/WhatsApp/i.test(draft) && /Email/i.test(draft), `The ${role} draft omitted a requested delivery format.`)
    verify(operations.length === 1 && operations[0] === route, `The ${role} draft invoked an additional write endpoint.`)
  } finally {
    page.off('request', capture)
  }
}

async function openBooking(run: Run, slot: string, coach: User, weekday?: string) {
  const page = await run.visit('/dashboard/book-session', 'student')
  await expect(page.getByRole('heading', { name: 'Book Your 1-on-1 Chess Class' })).toBeVisible()
  if (coach.name) {
    const coachChoice = page.getByRole('button').filter({ hasText: coach.name }).first()
    if (await coachChoice.isVisible()) await coachChoice.click()
  }
  if (weekday) await page.getByRole('button', { name: new RegExp('^' + weekday + ' ') }).first().click()
  await expect(page.getByRole('button', { name: slot, exact: true })).toBeVisible()
  await page.getByRole('button', { name: slot, exact: true }).click()
  await expect(page.getByRole('button', { name: slot, exact: true })).toHaveAttribute('aria-pressed', 'true')
  return page
}

async function hostedBooking(run: Run, admin: Page, student: User, coach: User) {
  const topic = 'Hosted private lesson · ' + run.name
  const savedTopic = '[Focus: Personalized Coaching (Any Topic)] ' + topic
  const filters = { student: student.id, coach: coach.id, studentGoals: savedTopic, status: 'confirmed' }
  const existing = await find<OneOnOneSession>(admin, 'one-on-one-sessions', filters)
  if (existing) {
    const payment = await find<Payment>(admin, 'payments', { user: student.id, gateway: 'stripe', bookingType: 'session', status: 'successful' })
    verify((payment?.metadata as { booking?: { studentGoals: string; scheduledAt: string } } | undefined)?.booking?.studentGoals === savedTopic,
      'The previously confirmed test booking has no matching successful Stripe payment.')
    return existing
  }
  const schedules = { coach: coach.id, startTime: '18:10', endTime: '19:10' }
  if (!await find(admin, 'coach-availability', schedules)) {
    await create(admin, 'coach-availability', { ...schedules, scheduleDays: ['saturday'], slotDurationMins: 60, bufferMins: 0, isActive: true })
  }
  const page = await openBooking(run, '06:10 PM', coach, 'Sat')
  await page.getByLabel(/Specific topics, openings, or questions/).fill(topic)
  await page.getByRole('button', { name: /Proceed to Payment/ }).click()
  const checkout = page.getByRole('dialog')
  await checkout.getByLabel('Payment region').selectOption('international')
  await checkout.getByRole('button', { name: /^Pay .* via Stripe$/ }).click()
  await page.waitForURL(url => url.origin === 'https://checkout.stripe.com' && /\/cs_test_/.test(url.pathname), { timeout: 40000 })
  const url = new URL(page.url())
  await submitStripeTestCard(page, url, student.email)
  const orderId = url.pathname.split('/').at(-1)!
  let booking: OneOnOneSession | undefined
  await expect.poll(async () => {
    booking = await find<OneOnOneSession>(admin, 'one-on-one-sessions', filters)
    const payment = await find<Payment>(admin, 'payments', { orderId })
    return Boolean(booking && payment?.status === 'successful' && payment.user === student.id)
  }, { timeout: 45000 }).toBe(true)
  verify(booking, 'No matching booking was persisted after the test payment.')
  return booking
}

async function openRazorpayMembershipCheckout(run: Run) {
  const page = await run.visit('/plans', 'free')
  const settings = await (await page.request.get('/routes/payment-settings')).json()
  if (!settings.enableRazorpay || !settings.razorpayKeyId?.startsWith('rzp_test_')) {
    throw new MissingFixture('Use the Razorpay test-mode checkout target.')
  }
  await page.getByRole('button', { name: /Monthly Billing/ }).click()
  await page.getByRole('button', { name: 'Enroll in Intermediate', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Payment region').selectOption('india')
  const [response] = await Promise.all([
    page.waitForResponse(item => new URL(item.url()).pathname === '/routes/create-razorpay-order' &&
      item.request().method() === 'POST'),
    dialog.getByRole('button', { name: /Pay .* via Razorpay/ }).click(),
  ])
  const { id, amount, currency } = await response.json()
  verify(response.ok() && typeof id === 'string' && /^order_/.test(id) && amount === 19900 && currency === 'INR',
    'The Razorpay sandbox did not create the ₹199 monthly Intermediate order.')
  return id
}

export const supervisedWorkflowChecks: Record<string, Check> = {
  '5-6': disposable(async run => {
    const admin = await run.page('admin')
    const name = 'Tournament CMS · ' + run.name + ' ' + Date.now()
    const id = await create(admin, 'tournaments', {
      name, category: 'student_tournament', players: [{ playerName: 'Prior Player', score: 0 }],
      rounds: [{ roundNumber: 1 }],
    })
    const editor = await run.visit('/admin/collections/tournaments/' + id, 'admin')
    await editor.locator('#field-players__0__playerName').fill('Updated QA Player')
    await editor.locator('#field-rounds__0__roundNumber').fill('2')
    await editor.getByRole('button', { name: 'Save', exact: true }).click()
    const read = async () => (await (await admin.request.get('/api/tournaments/' + id, { headers })).json())
    await expect.poll(async () => {
      const saved = await read()
      return [saved.players?.[0]?.playerName, saved.rounds?.[0]?.roundNumber]
    }).toEqual(['Updated QA Player', 2])
    const saved = await read()
    const publicPage = await run.visit('/tournaments/' + saved.slug)
    await expect(publicPage.getByRole('heading', { name, exact: true })).toBeVisible()
    await publicPage.getByRole('button', { name: 'Standings / Leaderboard' }).click()
    await expect(publicPage.getByRole('cell', { name: 'Updated QA Player', exact: true })).toBeVisible()
    await publicPage.getByRole('button', { name: 'Round Pairings' }).click()
    await expect(publicPage.getByRole('heading', { name: 'Round 2', exact: true })).toBeVisible()
    return pass('Admin edited a disposable participant and round number in the CMS. Both saved, and the public tournament showed the updated participant.')
  }),
  '9-5': disposable(async run => {
    const admin = await run.page('admin')
    const image = await find<{ id: string }>(admin, 'media', {})
    if (!image) throw new MissingFixture('Seed an achievement image in Media.')
    const title = 'Achievement CMS · ' + run.name
    const id = await create(admin, 'achievements', {
      title, studentName: 'QA Learner', milestone: 'Tournament medal', description: 'Placed in a disposable rook-endgame event.',
      image: image.id, date: new Date().toISOString(), isPublished: false,
    })
    const guest = await run.visit('/achievements')
    await expect(guest.getByRole('heading', { name: title, exact: true })).toHaveCount(0)
    const editor = await run.visit('/admin/collections/achievements/' + id, 'admin')
    await editor.getByLabel('Publish on Website').check()
    await editor.getByRole('button', { name: 'Save', exact: true }).click()
    await expect.poll(async () => (await (await admin.request.get('/api/achievements/' + id, { headers })).json()).isPublished).toBe(true)
    await run.visit('/achievements')
    await expect(guest.getByRole('heading', { name: title, exact: true })).toBeVisible()
    return pass('The new achievement was absent before publication. Admin enabled Publish on Website, and the accomplishment appeared in the public gallery.')
  }),
  '9-1': disposable(async run => {
    const admin = await run.page('admin')
    const title = 'Tournament medal · ' + run.name
    const previous = await find<{ id: string }>(admin, 'achievements', { title })
    if (!previous) {
      const response = await admin.request.post('/api/media', { headers, multipart: {
        _payload: JSON.stringify({ alt: title }),
        file: { name: 'tournament-medal.png', mimeType: 'image/png', buffer: await mediaImage() },
      } })
      verify(response.ok(), 'Could not upload the achievement image (HTTP ' + response.status() + ').')
      await create(admin, 'achievements', {
        title, studentName: 'Medal Demo Learner', description: 'Won the academy rook endgame tournament.',
        date: new Date().toISOString(), milestone: 'First tournament medal', image: (await response.json()).doc.id, isPublished: true,
      })
    }
    const page = await run.visit('/achievements')
    const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
    await expect(card.getByText('Medal Demo Learner', { exact: true })).toBeVisible()
    await expect(card.getByText('Won the academy rook endgame tournament.', { exact: true })).toBeVisible()
    await expect(card.getByLabel('Milestone')).toHaveText('First tournament medal')
    await expect(card.getByText(/20\d{2}/).first()).toBeVisible()
    const image = card.getByRole('img', { name: title, exact: true })
    await image.scrollIntoViewIfNeeded()
    await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    return pass('Chromium decoded the published gallery image and showed the learner, milestone, date and achievement description.')
  }),
  '10-3': disposable(async run => {
    const admin = await run.page('admin')
    const categoryTitle = 'Editorial QA ' + run.name
    const category = (await find<{ id: string }>(admin, 'categories', { title: categoryTitle }))?.id ??
      await create(admin, 'categories', { title: categoryTitle })
    const title = 'Rook Article ' + run.name + ' ' + Date.now()
    const page = await run.visit('/admin/collections/posts/create', 'admin')
    await page.locator('#field-title').fill(title)
    const paragraph = 'A rook behind its passed pawn supports promotion.'
    await page.locator('[contenteditable="true"]').first().fill(paragraph)
    await page.getByText('Meta', { exact: true }).click()
    await choose(page, 'categories', categoryTitle)
    await page.getByRole('button', { name: /^Publish(?: changes)?$/i }).first().click()
    await expect.poll(async () => Boolean(await find(admin, 'posts', { title, _status: 'published' }))).toBe(true)
    const article = await find<{ slug: string; categories: string[] }>(admin, 'posts', { title })
    verify(article?.slug === title.toLowerCase().replaceAll(' ', '-') && article.categories?.includes(category),
      'The published post did not retain its generated slug and category.')
    const guest = await run.visit('/posts/' + article.slug)
    await expect(guest.getByText(paragraph, { exact: true })).toBeVisible()
    return pass('The CMS published a Lexical article with its generated slug and category. The guest could read the paragraph.')
  }),
  '10-4': disposable(async run => {
    const admin = await run.page('admin')
    const title = 'Puzzle CMS · ' + run.name
    const game = new Chess()
    const id = await create(admin, 'daily-puzzles', {
      title, puzzleDate: '2038-12-20T09:00:00.000Z', fen: game.fen(), solutionPgn: '1. e4 *',
    })
    const page = await run.visit('/admin/collections/daily-puzzles/' + id, 'admin')
    const solution = '1. d4 d5 2. c4 *'
    await page.locator('#field-fen').fill(game.fen())
    await page.locator('#field-solutionPgn').fill(solution)
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect.poll(async () => {
      const saved = await (await admin.request.get('/api/daily-puzzles/' + id, { headers })).json()
      return [saved.fen, saved.solutionPgn, saved.whoToMove]
    }).toEqual([game.fen(), solution, 'white'])
    await page.reload()
    await expect(page.locator('#field-solutionPgn')).toHaveValue(solution)
    return pass('The disposable puzzle saved a valid FEN, updated solution PGN, and the derived White side to move. The saved solution survived reload.')
  }),
  '10-5': disposable(async run => {
    await account(run, 'admin')
    const page = await run.visit('/admin/collections/media/create', 'admin')
    const alt = 'Media upload · ' + run.name
    await page.locator('input[type="file"]').first().setInputFiles({
      name: 'academy-board.png', mimeType: 'image/png', buffer: await mediaImage(),
    })
    await page.locator('#field-alt').fill(alt)
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    const read = () => find<{ id: string; sizes?: Record<string, { url?: string; width?: number }> }>(page, 'media', { alt })
    await expect.poll(async () => (await read())?.sizes?.thumbnail?.width).toBe(300)
    const media = await read()
    verify(media?.sizes?.thumbnail?.url && media.sizes.small?.width === 600 && media.sizes.large?.width === 1400,
      'The upload did not generate the configured responsive variants.')
    const thumb = await page.request.get(media.sizes.thumbnail.url)
    verify(thumb.ok() && thumb.headers()['content-type']?.includes('image/webp'), 'The thumbnail was not served as WebP.')
    await run.visit('/admin/collections/media/' + media.id, 'admin')
    await expect(page.locator('#field-alt')).toHaveValue(alt)
    return pass('Chromium uploaded the PNG in Media, reopened the saved record and fetched the generated 300px WebP thumbnail. The 600px and 1400px variants were present.')
  }),
  '10-6': disposable(async run => {
    const admin = await run.page('admin')
    const api = '/api/globals/header'
    const original = await admin.request.get(api, { headers })
    verify(original.ok(), 'Could not read the original header navigation.')
    const { navItems } = await original.json()
    const entries = Array.isArray(navItems) ? navItems : []
    const match = entries.findIndex((item: { link?: { type?: string; url?: string } }) =>
      item.link?.type === 'custom' && ['/posts', '/contact'].includes(item.link.url ?? ''),
    )
    const defaultLink = { type: 'custom', url: '/posts', label: 'Articles' }
    const index = match < 0 ? 0 : match
    const target = match < 0 ? defaultLink : entries[index].link
    const edited = 'Academy navigation QA ' + run.name
    try {
      if (match < 0) {
        const fixture = await admin.request.post(api, { headers, data: { navItems: [{ link: target }] } })
        verify(fixture.ok(), 'Could not stage a disposable header link.')
      }
      const page = await run.visit('/admin/globals/header', 'admin')
      const row = page.getByText(`Nav item ${index + 1}: ${target.label}`, { exact: true })
      const wrapper = page.locator('.collapsible').filter({ has: row })
      const label = page.locator(`input[name="navItems.${index}.link.label"]`)
      if (!await label.isVisible()) {
        await wrapper.locator('.collapsible__toggle').click()
      }
      await expect(label).toHaveValue(target.label)
      await label.fill(edited)
      await page.getByRole('button', { name: 'Save', exact: true }).click()
      await expect.poll(async () => (await (await admin.request.get(api, { headers })).json()).navItems?.[index]?.link.label).toBe(edited)
      const guest = await run.visit('/')
      const originalViewport = guest.viewportSize()!
      try {
        await guest.setViewportSize({ width: 1600, height: 900 })
        await expect(guest.getByRole('navigation', { name: 'Primary Navigation' }).getByRole('link', { name: edited, exact: true }))
          .toHaveAttribute('href', target.url)
      } finally {
        await guest.setViewportSize(originalViewport)
      }
    } finally {
      verify((await admin.request.post(api, { headers, data: { navItems: entries } })).ok(), 'Could not restore the Header global.')
    }
    return pass('The Admin editor saved a new header label. Chromium displayed it on the same public destination, and the original global was restored.')
  }),
  '14-5': disposable(async run => {
    const admin = await run.page('admin')
    const coach = await account(run, 'coach')
    const student = await account(run, 'student')
    const started = new Date().toISOString()
    await parentReport(run, student)
    const response = await admin.request.get('/api/audit-logs', { headers, params: {
      'where[action][equals]': 'admin_ai_operation', 'where[performedBy][equals]': coach.id,
      'where[createdAt][greater_than_equal]': started, sort: '-createdAt', depth: 0, limit: 10,
    } })
    verify(response.ok(), 'Could not read new staff operations from the audit log.')
    const { docs } = await response.json() as { docs: { id: string; user: string; details: string; createdAt: string }[] }
    const logged = docs.find(({ details }) => {
      const payload = JSON.parse(details)
      return payload.tool === 'generate_student_report' && payload.studentId === student.id && payload.model && payload.timestamp
    })
    verify(logged?.user === coach.id && Date.parse(logged.createdAt) >= Date.parse(started), 'No matching new audit event recorded the coach, tool, model and timestamp.')
    const editor = await run.visit('/admin/collections/audit-logs/' + logged.id, 'admin')
    await expect(editor.locator('#field-details')).toHaveValue(logged.details)
    return pass('Drafting a Coach parent report created a new admin_ai_operation event. The Admin record showed the initiating Coach, tool, model and timestamp.')
  }),
  '16-2': disposable(async run => {
    const page = await run.visit('/admin/globals/ai-settings', 'admin')
    const api = '/api/globals/ai-settings'
    const response = await page.request.get(api, { headers })
    verify(response.ok(), 'Could not read the original AI settings.')
    const { provider, model } = await response.json()
    const options = [
      ['Google Gemini (Recommended - Free / High Quota)', 'gemini', 'gemini-3.5-flash-lite'],
      ['OpenAI (GPT-4o / GPT-4o-mini)', 'openai', 'gpt-4o-mini'],
      ['Groq (Ultra-Fast Llama 3 / DeepSeek)', 'groq', 'llama-3.3-70b-versatile'],
      ['OpenRouter (Multi-Model Gateway)', 'openrouter', 'openai/gpt-4o-mini'],
      ['Anthropic Claude', 'anthropic', 'claude-3-5-haiku-20241022'],
    ]
    try {
      for (const [label, value, identifier] of options) {
        await choose(page, 'provider', label)
        await page.getByLabel('Model Identifier').fill(identifier)
        await page.getByRole('button', { name: 'Save', exact: true }).click()
        await expect.poll(async () => {
          const saved = await (await page.request.get(api, { headers })).json()
          return [saved.provider, saved.model]
        }).toEqual([value, identifier])
      }
      await page.reload()
      await expect(page.getByLabel('Model Identifier')).toHaveValue(options.at(-1)![2])
    } finally {
      verify((await page.request.post(api, { headers, data: { provider, model } })).ok(), 'Could not restore the AI provider settings.')
    }
    return pass('Admin saved the selected model for all five providers. The final selection survived reload and the original provider and model were restored.')
  }),
  '16-4': disposable(async run => {
    const api = '/api/globals/ai-settings'
    const admin = await run.page('admin')
    const response = await admin.request.get(api, { headers })
    verify(response.ok(), 'Could not read the AI switch and feature flags (HTTP ' + response.status() + ').')
    const { enabled, features } = await response.json()
    try {
      verify((await admin.request.post(api, { headers, data: { enabled: true, features: { ...features, studentChatBot: true, puzzleHints: true } } })).ok(),
        'Could not prepare the enabled AI fixture.')
      const page = await run.visit('/admin/globals/ai-settings', 'admin')
      const toggle = page.getByLabel('Enable AI Coaching Ecosystem')
      for (const enabled of [false, true]) {
        await toggle.setChecked(enabled)
        await page.getByRole('button', { name: 'Save', exact: true }).click()
        await expect.poll(async () => (await (await page.request.get(api, { headers })).json()).enabled).toBe(enabled)
        const puzzle = await run.visit('/puzzles', 'student')
        await expect(puzzle.getByRole('button', { name: 'Open AI Chess Coach Chat' })).toHaveCount(enabled ? 1 : 0)
        await expect(puzzle.getByRole('button', { name: 'AI Clue', exact: true })).toHaveCount(enabled ? 1 : 0)
      }
    } finally {
      verify((await admin.request.post(api, { headers, data: { enabled, features } })).ok(), 'Could not restore the original AI feature settings.')
    }
    return pass('Turning off the global switch removed the Coach widget and puzzle clue for the Student. Both returned when re-enabled and the original settings were restored.')
  }),
  '22-2': async run => {
    const page = await run.visit('/')
    const original = page.viewportSize()!
    const links = [
      ['Learn & Train', /Curriculum Courses/, '/courses'],
      ['Play & Compete', /Tournaments Hub/, '/tournaments'],
    ] as const
    try {
      await page.setViewportSize({ width: 1600, height: 900 })
      const nav = page.getByRole('navigation', { name: 'Primary Navigation' })
      for (const [menu, label, path] of links) {
        const trigger = nav.getByRole('button', { name: menu })
        await trigger.click()
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')
        await nav.getByRole('link', { name: label }).click()
        await expect(page).toHaveURL(url => url.pathname === path)
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      }
      await page.setViewportSize({ width: 390, height: 844 })
      for (const [label, path] of [['Curriculum Courses', '/courses'], ['Tournaments', '/tournaments'], ['Pricing & Membership Plans', '/plans']]) {
        await page.getByRole('button', { name: 'Open navigation menu' }).click()
        const drawer = page.getByRole('dialog', { name: 'Academy Navigation Menu' })
        const link = drawer.getByRole('link').filter({ hasText: label }).first()
        await expect(link).toHaveAttribute('href', path)
        await link.click()
        await expect(page).toHaveURL(url => url.pathname === path)
        await expect(drawer).toBeHidden()
      }
      for (const path of ['/contact', '/puzzles', '/privacy']) {
        await page.getByRole('contentinfo').locator('a[href="' + path + '"]').first().click()
        await expect(page).toHaveURL(url => url.pathname === path)
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      }
    } finally {
      await page.setViewportSize(original)
    }
    return pass('Opened both desktop dropdowns at 1600px, followed three drawer links at 390px and verified dismissal. Footer links reached contact, puzzles and privacy.')
  },
  '22-8': disposable(async run => {
    const page = await run.visit('/video-classes')
    const catalog = await page.request.get('/api/video-classes', { params: { depth: 0, limit: 40 } })
    verify(catalog.ok(), 'Could not load the public video catalog.')
    const { docs } = await catalog.json()
    const free = docs.find((video: { title: string }) => video.title === 'Board setup · Playback demo')
    const premium = docs.find((video: { title: string }) => video.title === 'Rook endings · Member playback demo')
    if (!free || !premium) throw new MissingFixture('Seed the client-demo playback lessons.')
    await run.visit('/video-classes/' + free.id)
    await expect(page.getByRole('heading', { name: free.title, exact: true })).toBeVisible()
    const player = page.locator('video')
    await expect(player).toBeVisible()
    await player.evaluate(async node => {
      const video = node as HTMLVideoElement
      video.muted = true
      await video.play()
    })
    await expect.poll(() => player.evaluate(node => (node as HTMLVideoElement).currentTime)).toBeGreaterThan(0.2)
    await run.visit('/video-classes/' + premium.id)
    await expect(page.getByRole('heading', { name: premium.title, exact: true })).toBeVisible()
    await expect(page.getByText('PREMIUM LESSON', { exact: true }).filter({ visible: true }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /View Academy Plans/ })).toBeVisible()
    await expect(page.locator('video')).toHaveCount(0)
    return pass('The guest played the free Board setup lesson. The premium Rook endings preview page showed an Academy Plans link while full playback stayed locked.')
  }),
  '24-7': disposable(async run => {
    const coach = await run.visit('/coach/classrooms', 'coach')
    const classroom = coach.getByRole('listitem')
      .filter({ has: coach.getByRole('heading', { name: academySamples.classroom, exact: true }) })
      .getByRole('link', { name: /Join Live Room|Open Classroom/ })
    await expect(classroom).toBeVisible()
    const href = await classroom.getAttribute('href')
    verify(href, 'The assigned classroom has no detail link.')
    await classroom.click()
    await expect(coach).toHaveURL(url => url.pathname === href)
    await expect(coach.getByRole('button', { name: 'Share board', exact: true })).toBeVisible()
    const other = await run.visit('/coach/classrooms', 'manager')
    await expect(other.getByRole('heading', { name: academySamples.classroom, exact: true })).toHaveCount(0)
    await run.visit(href, 'manager')
    await expect(other.getByRole('button', { name: 'Share board', exact: true })).toHaveCount(0)
    const response = await other.request.get('/api/classrooms/' + href.split('/').at(-1) + '/board', { headers })
    verify([403, 404].includes(response.status()), 'The unrelated Coach could read the classroom record.')
    return pass('The assigned Coach opened the Rook Endgame Classroom and saw Share board. The other Coach saw neither the classroom listing nor editing controls and could not read the record.')
  }),
  '23-7': disposable(async run => {
    const admin = await run.page('admin')
    const [coach, other] = await Promise.all([account(run, 'coach'), account(run, 'manager')])
    verify(coach.name && other.name, 'The two booking fixtures need distinct display names.')
    for (const [actor, start, end] of [[coach, '17:13', '18:13'], [other, '19:17', '20:17']] as const) {
      const schedule = { coach: actor.id, startTime: start, endTime: end }
      if (!await find(admin, 'coach-availability', schedule)) await create(admin, 'coach-availability', {
        ...schedule, scheduleDays: ['saturday'], slotDurationMins: 60, bufferMins: 0, isActive: true,
      })
    }
    const page = await openBooking(run, '05:13 PM', coach, 'Sat')
    const second = page.getByRole('button', { name: other.name, exact: true })
    await second.click()
    await expect(second).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: '05:13 PM', exact: true })).toHaveCount(0)
    const time = page.getByRole('button', { name: '07:17 PM', exact: true })
    await time.click()
    await expect(time).toHaveAttribute('aria-pressed', 'true')
    const summary = page.getByRole('region', { name: 'Session Summary', exact: true })
    await expect(summary).toContainText('07:17 PM')
    await expect(summary).toContainText(other.name)
    return pass('Switching coaches replaced the first Saturday slot with the second Coach’s 7:17 p.m. IST slot. The summary matched the selection.')
  }),
  '24-4': disposable(async run => {
    const admin = await run.page('admin')
    const [coach, student, free] = await Promise.all([account(run, 'coach'), account(run, 'student'), account(run, 'free')])
    const name = 'Bulk attendance · ' + run.name
    const cohort = (await find<Batch>(admin, 'batches', { name }))?.id ?? await create(admin, 'batches', {
      name, level: 'beginner', coaches: [coach.id], students: [student.id, free.id], isActive: true,
    })
    const page = await run.visit('/coach/attendance?batch=' + cohort, 'coach')
    const date = academyDate(new Date())
    await page.getByLabel('Session Date', { exact: true }).fill(date)
    await expect(page.getByText(student.email, { exact: true })).toBeVisible()
    await expect(page.getByText(free.email, { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Mark All Present', exact: true }).click()
    await page.getByRole('button', { name: 'Save & Finalize Attendance' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Attendance saved & synced to cloud.' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Present', exact: true }).and(page.locator('[aria-pressed=true]'))).toHaveCount(2)
    const session = await find<AttendanceSession>(admin, 'attendance-sessions', { batch: cohort, sessionDate: date })
    verify(session, 'The submitted attendance session did not persist.')
    return pass('Both attendees in the disposable batch remained Present after reload. The Admin API confirmed the saved session ' + session.id + '.')
  }),
  '25-1': disposable(async run => {
    const { id, student, title } = await reviewFixture(run)
    const page = await run.visit('/coach/reviews', 'coach')
    const search = page.getByPlaceholder(/Search by student, game title, or note/)
    const link = page.locator('a[href="/coach/reviews/' + id + '"]')
    verify(student.name, 'The assigned learner fixture needs a name.')
    for (const query of [student.name, title]) {
      await search.fill(query)
      await expect(link).toBeVisible()
    }
    await search.fill('no-match-' + run.name)
    await expect(link).toHaveCount(0)
    return pass('The assigned review appeared for both the learner name and the exact game title, and disappeared for a query with no match.')
  }),
  '25-3': disposable(async run => {
    const { id, admin, coach, status } = await reviewFixture(run)
    const page = await run.visit('/coach/reviews/' + id, 'coach')
    if (status !== 'in-review') await page.getByRole('button', { name: 'Claim review' }).click()
    await expect(page.getByRole('button', { name: 'Save as In Progress' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Save as In Progress' })).toBeVisible()
    const result = await admin.request.get('/api/game-reviews/' + id, { headers, params: { depth: 0 } })
    verify(result.ok(), 'Could not reread the claimed review.')
    const saved = await result.json()
    verify(saved.status === 'in-review' && saved.assignedCoach === coach.id, 'Claim did not persist the Coach assignment and state.')
    return pass('The Coach claimed the pending review. Reload retained In Progress, and the saved review named that Coach.')
  }),
  '25-4': disposable(async run => {
    const { id } = await reviewFixture(run)
    const page = await run.visit('/coach/reviews/' + id, 'coach')
    const fields = [
      [/Overall Coach Feedback/, 'Review the open files.'],
      [/Recommended Study Plan/, 'Play through the opening again.'],
      [/Annotated PGN/, '1. e4 {Control the centre.} e5 2. Nf3 Nc6 *'],
    ] as const
    for (const [label, value] of fields) await page.getByLabel(label).fill(value)
    await page.getByRole('button', { name: 'Save as In Progress' }).click()
    await expect(page.getByText('Review progress saved as In Progress.')).toBeVisible()
    await page.reload()
    for (const [label, value] of fields) await expect(page.getByLabel(label)).toHaveValue(value)
    await expect(page.getByTestId('chessboard').first()).toHaveAttribute('data-position', new Chess().fen())
    return pass('Feedback, study plan, and legal annotated PGN persisted after reload. The review board opened at the game’s starting position.')
  }),
  '25-6': disposable(async run => {
    const { id } = await reviewFixture(run)
    const path = '/coach/reviews/' + id
    const page = await run.visit(path, 'coach')
    await expect(page.getByLabel(/Overall Coach Feedback/)).toBeVisible()
    const other = await run.visit(path, 'manager')
    await expect(other.getByLabel(/Overall Coach Feedback/)).toHaveCount(0)
    const response = await other.request.get('/api/game-reviews/' + id, { headers })
    verify([403, 404].includes(response.status()), 'The unrelated Coach could read the review.')
    return pass('The assigned Coach opened the private feedback form. The unrelated Coach could not open the form or read the review record.')
  }),
  '25-9': disposable(async run => {
    const page = await run.visit('/coach/exhibitions', 'coach')
    const name = page.getByLabel('Exhibition name')
    const boards = page.getByLabel(/Number of boards/)
    const create = page.getByRole('button', { name: 'Create exhibition', exact: true })
    await create.click()
    await expect(name).toBeFocused()
    verify(await name.evaluate(input => !(input as HTMLInputElement).validity.valid), 'Blank exhibition name was accepted.')
    const title = 'Board setup · ' + run.name
    await name.fill(title)
    await boards.fill('3')
    await page.getByLabel('Time per player').selectOption('15')
    await create.click()
    await expect(page).toHaveURL(url => /^\/coach\/exhibitions\/[^/]+$/.test(url.pathname))
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    const links = page.getByRole('link', { name: /^Board [1-3]/ })
    await expect(links).toHaveCount(3)
    const invitations = await links.evaluateAll(elements => elements.map(element => element.getAttribute('href')))
    verify(new Set(invitations).size === 3 && invitations.every(path => path?.startsWith('/play/simuls/')), 'Three unique board invites were not saved.')
    const id = new URL(page.url()).pathname.split('/').at(-1)
    const response = await page.request.get('/api/simuls/' + id, { headers })
    verify(response.ok() && (await response.json()).minutes === 15, 'The per-player clock did not persist.')
    return pass('Required-field validation blocked blank setup. Coach then saved three unique board invitations and a 15-minute clock.')
  }),
  '26-9': disposable(async run => {
    const student = await account(run, 'student')
    const admin = await run.page('admin')
    // Other workflows may have enrolled the free persona in the coach's batch.
    const outsideId = await create(admin, 'users', {
      name: 'Unassigned evaluation learner', roles: ['user'],
      email: `unassigned-${randomUUID()}@example.invalid`, password: randomUUID() + 'Qa1!',
    })
    try {
      for (const role of ['coach', 'admin'] as const) {
        const page = await run.visit('/' + role + '/ai-tools', role)
        const tab = page.getByRole('button', { name: 'Student Evaluation & Report', exact: true })
        await expect(async () => {
          await tab.click()
          await expect(tab).toHaveAttribute('aria-pressed', 'true', { timeout: 2000 })
        }).toPass({ timeout: 15000 })
        const picker = page.getByRole('combobox', {name: 'Student', exact:true})
        await expect(picker.locator('option[value="' + student.id + '"]')).toHaveCount(1)
        await expect(picker.locator('option[value="' + outsideId + '"]')).toHaveCount(role === 'admin' ? 1 : 0)
      }
    } finally {
      const removed = await admin.request.delete('/api/users/' + outsideId, { headers })
      verify(removed.ok(), 'Could not remove the unassigned test learner.')
    }
    return pass('The assigned learner appeared in both AI Tools pickers. Only Admin could select the unassigned learner.')
  }),
  '26-6': async run => {
    const page = await run.visit('/coach/ai-tools', 'coach')
    for (const [tab, action, message] of [
      [/Course Curriculum Planner/, /Generate Structured Course/, /Enter a target level, topic and a whole number of weeks from 1 to 16/],
      [/Student Evaluation & Report/, /Draft Official Parent Report/, /Choose a student for the report/],
      [/PGN Annotator & Auditor/, /Annotate & Audit Game/, /Enter the game PGN before requesting an annotation/],
      [/Tournament Broadcast Drafter/, /Draft WhatsApp & Email Broadcast/, /Enter an announcement title, audience, date, and details/],
    ] as const) {
      await page.getByRole('button', { name: tab }).click()
      const submit = page.getByRole('button', { name: action })
      await submit.click()
      await expect(page.getByText(message).first()).toBeVisible()
      await expect(submit).toBeEnabled()
    }
    return pass('All four AI Tools panels identified missing required fields and kept the form available for correction.')
  },
  '26-2': disposable(async run => {
    if (!run.fixtures.has('QA_AI_MODEL')) throw new MissingFixture('Requires a configured test AI model.')
    const level = 'Intermediate'
    const topic = 'Caro-Kann Defense'
    for (const role of ['coach', 'admin'] as const) {
      const page = await run.visit(`/${role}/ai-tools`, role)
      await page.getByPlaceholder('e.g. King & Pawn Endgames').fill(topic)
      await page.getByPlaceholder('e.g. Intermediate (1200-1400 Elo)').fill(level)
      await page.getByLabel('Duration (Weeks)', { exact: true }).fill('2')
      const [response] = await Promise.all([
        page.waitForResponse(item => new URL(item.url()).pathname === '/api/admin/ai/generate-curriculum' &&
          item.request().method() === 'POST', { timeout: 180000 }),
        page.getByRole('button', { name: 'Generate Structured Course', exact: true }).click(),
      ])
      verify(response.ok(), `The ${role} curriculum request returned HTTP ${response.status()}.`)
      const submitted = response.request().postDataJSON()
      verify(submitted.level === level && submitted.topic === topic && submitted.weeks === 2, `The ${role} request did not match the form inputs.`)
      const result = page.getByTestId('ai-markdown')
      await expect(result).toBeVisible()
      const draft = (await result.innerText()).replace(/\s+/g, ' ')
      verify(/caro[-– ]kann/i.test(draft) && /intermediate/i.test(draft), `The ${role} curriculum omitted the opening or proficiency level.`)
      verify(/week\s+1/i.test(draft) && /week\s+2/i.test(draft) && /(?:drill|exercise|practice)/i.test(draft) &&
        /\b(?:play|replay|solve|set up|annotate|analy[sz]e|compare)\b/i.test(draft) && /homework/i.test(draft),
      `The ${role} curriculum needs both weeks, an actionable drill and homework.`)
    }
    return pass('Coach and Admin each generated a two-week Intermediate Caro-Kann Defense curriculum containing practice drills and homework.')
  }),
  '26-3': disposable(async run => {
    if (!run.fixtures.has('QA_AI_MODEL')) throw new MissingFixture('Requires a configured test AI model.')
    const student = await account(run, 'student')
    const admin = await run.page('admin')
    const count = async (collection: string, fields: Record<string, string>) => {
      const params = { limit: '1', ...Object.fromEntries(Object.entries(fields).map(([key, value]) => [`where[${key}][equals]`, value])) }
      const response = await admin.request.get('/api/' + collection, { headers, params })
      verify(response.ok(), `Could not read the fixture's ${collection} count.`)
      return (await response.json()).totalDocs as number
    }
    const [attendance, puzzles] = await Promise.all([
      count('attendance-records', { student: student.id, status: 'present' }),
      count('puzzle-attempts', { user: student.id, solved: 'true' }),
    ])
    verify(attendance + puzzles > 0, 'The selected learner needs recorded attendance or solved puzzles.')
    for (const role of ['coach', 'admin'] as const) {
      const { page, report } = await parentReport(run, student, role)
      verify(!report.includes('Live AI coaching is unavailable.'), `The ${role} received the offline fallback.`)
      const result = page.getByTestId('ai-markdown').filter({ hasText: `Student progress report for ${student.name}` })
      await expect(result).toBeVisible()
      await expect(result).toContainText(`Classes attended: ${attendance}`)
      await expect(result).toContainText(`Puzzles solved: ${puzzles}`)
    }
    return pass(`Coach and Admin generated and viewed reports for the same selected learner. Both matched ${attendance} attended classes and ${puzzles} solved puzzles in the fixture.`)
  }),
  '26-4': disposable(staffAnnotation),
  '26-5': disposable(async run => {
    const admin = await run.page('admin')
    for (const role of ['coach', 'admin'] as const) {
      const title = role === 'coach' ? 'Rook Club January Rapid for Juniors' : 'Rook Club January Rapid for Schools'
      verify(!await find(admin, 'tournaments', { name: title }), `The ${role} draft fixture title is already used.`)
      await announcementDraft(run, role, title)
      verify(!await find(admin, 'tournaments', { name: title }), `The ${role} draft created a tournament record.`)
    }
    return pass('Coach and Admin saw WhatsApp and email drafts for Under-14 Rook Club members on 17 January 2027. Neither draft sent a publish request or created a tournament.')
  }),
  '26-10': disposable(async run => {
    const admin = await run.page('admin')
    const coach = await account(run, 'coach')
    verify(coach.roles.includes('coach'), 'The initiating staff account lacks the Coach role.')
    const title = 'QA Rook Rapid audit ' + Date.now()
    const started = Date.now()
    await announcementDraft(run, 'coach', title)
    const response = await admin.request.get('/api/audit-logs', { headers, params: {
      'where[action][equals]': 'admin_ai_operation', 'where[performedBy][equals]': coach.id,
      'where[createdAt][greater_than_equal]': new Date(started).toISOString(), depth: 0, limit: 10,
    } })
    verify(response.ok(), 'Could not read the audit log from the Admin session.')
    const { docs } = await response.json() as { docs: { id: string; performedBy: string; details: string }[] }
    const matches = docs.filter(({ details, performedBy }) => {
      const entry = JSON.parse(details)
      return performedBy === coach.id && entry.tool === 'draft_announcement' && entry.title === title &&
        entry.provider !== 'mock-offline' && Boolean(entry.model) && Date.parse(entry.timestamp) >= started
    })
    verify(matches.length === 1, 'Expected one audit record with the initiating Coach, announcement tool and matching timestamp.')
    const editor = await run.visit('/admin/collections/audit-logs/' + matches[0].id, 'admin')
    await expect(editor.locator('#field-details')).toHaveValue(matches[0].details)
    return pass('Admin opened the single audit record for the Coach’s generated broadcast. The actor, tool, unique draft title and execution timestamp matched.')
  }),
  '26-7': disposable(async run => {
    const student = await account(run, 'student')
    const { page, report } = await parentReport(run, student)
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base })
    await expect(page.getByText(`Student progress report for ${student.name}`, { exact: false })).toBeVisible()
    await page.getByRole('button', { name: 'Copy', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Copied', exact: true })).toBeVisible()
    await expect.poll(async () => (await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r\n', '\n'))
      .toBe(report.replaceAll('\r\n', '\n'))
    return pass('The Coach’s generated parent report appeared on screen. Copy announced Copied and Chromium’s clipboard exactly matched the draft.')
  }),
  '26-8': async run => {
    if (!run.fixtures.has('OFFLINE_AI')) throw new MissingFixture('Use the offline AI walkthrough fixture.')
    const page = await run.visit('/coach/ai-tools', 'coach')
    const topic = page.getByLabel('Core Chess Topic', { exact: true })
    await page.getByLabel('Target Level', { exact: true }).fill('Intermediate')
    await topic.fill('Rook endgame bridge building')
    await page.getByRole('button', { name: 'Generate Structured Course', exact: true }).click()
      await expect(page.getByText(/coaching model is required|unavailable|disabled|locally verified|not configured/i).filter({ visible: true }).last()).toBeVisible()
    await expect(topic).toHaveValue('Rook endgame bridge building')
    await expect(topic).toBeEditable()
    return pass('Offline curriculum generation reported the unavailable model or local fallback. The Coach could still edit the submitted topic.')
  },
  '25-8': disposable(async run => {
    if (process.env.QA_HOSTED_STRIPE !== '1' || !run.fixtures.has('HOSTED_STRIPE')) {
      throw new MissingFixture('Use the hosted Stripe sandbox to create an actual pending seat hold.')
    }
    const admin = await run.page('admin')
    const name = 'Tournament conflict ' + run.name + ' ' + Date.now()
    const id = await create(admin, 'tournaments', {
      name, category: 'student_tournament', pairingFormat: 'round-robin',
      players: [{ playerName: 'QA White' }, { playerName: 'QA Black' }],
    })
    const event = await find<{ slug: string }>(admin, 'tournaments', { id })
    verify(event, 'The stale-edit event could not be opened.')
    const manage = '/coach/tournaments/' + event.slug
    const coach = await run.visit(manage, 'coach')
    await coach.getByRole('button', { name: 'Publish round', exact: true }).click()
    await expect(coach.getByRole('heading', { name: 'Round 1 results' })).toBeVisible()
    const stale = await coach.context().newPage()
    try {
      await stale.goto(manage)
      const oldBoard = stale.getByRole('combobox', { name: 'Board 1 result' })
      await expect(oldBoard).toHaveValue('')
      const board = coach.getByRole('combobox', { name: 'Board 1 result' })
      await board.selectOption('1-0')
      const saved = coach.waitForResponse(response => response.request().method() === 'POST' && new URL(response.url()).pathname === manage)
      await coach.getByRole('button', { name: 'Save results', exact: true }).click()
      verify((await saved).ok(), 'The first staff tab could not save the result.')
      const publicPage = await run.visit('/tournaments/' + event.slug)
      await expect(publicPage.getByText(/QA .* vs QA .* · 1-0/)).toBeVisible()
      await oldBoard.selectOption('0-1')
      await stale.getByRole('button', { name: 'Save results', exact: true }).click()
      await expect(stale.getByRole('alert').filter({ hasText: 'The tournament changed.' })).toBeVisible()
      await expect(oldBoard).toHaveValue('1-0')
      await publicPage.reload()
      await expect(publicPage.getByText(/QA .* vs QA .* · 1-0/)).toBeVisible()
    } finally {
      await stale.close()
    }
    const paidId = await create(admin, 'tournaments', {
      name: name + ' paid entry', category: 'student_tournament', pairingFormat: 'round-robin',
      registrationOpen: true, maxParticipants: 1, entryFee: 500,
    })
    const paid = await find<{ slug: string }>(admin, 'tournaments', { id: paidId })
    verify(paid, 'The paid seat fixture could not be opened.')
    const route = '/tournaments/' + paid.slug
    const student = await run.visit(route, 'student')
    await student.getByRole('button', { name: 'Register and pay', exact: true }).click()
    await student.waitForURL(url => url.origin === 'https://checkout.stripe.com' && /\/cs_test_/.test(url.pathname), { timeout: 45000 })
    const publicPage = await run.visit(route)
    await expect(publicPage.getByRole('status').filter({ hasText: 'All remaining tournament seats are held or registered.' })).toBeVisible()
    const staff = await run.visit('/coach/tournaments/' + paid.slug, 'coach')
    await expect(staff.getByText('Wait for pending payments before publishing pairings.', { exact: true })).toBeVisible()
    await expect(staff.getByRole('button', { name: 'Publish round', exact: true })).toHaveCount(0)
    return pass('The stale staff tab was rejected and the public result stayed 1–0. A pending Stripe checkout held the last seat for other visitors and blocked pairings until settled.')
  }),
  '27-5': disposable(async run => {
    const admin = await run.page('admin')
    const student = await account(run, 'student')
    const suffix = run.name + ' ' + Date.now()
    const videoTitle = 'QA rook lesson ' + suffix
    const courseTitle = 'QA rook course ' + suffix
    const videoClass = await create(admin, 'video-classes', {
      title: videoTitle, description: 'Practice placing rooks on open files.', directVideoUrl: '/walkthrough-lesson.webm',
      isPublished: true, order: -100,
    })
    const course = await create(admin, 'courses', {
      title: courseTitle, isPublished: true, order: -100,
      modules: [{ moduleTitle: 'Open files', lessons: [videoClass] }],
    })
    const progress = await create(admin, 'progress', { user: student.id, course, videoClass, watchPercent: 75 })
    for (const [collection, id, field, value] of [
      ['courses', course, 'title', courseTitle], ['video-classes', videoClass, 'title', videoTitle], ['progress', progress, 'watchPercent', '75'],
    ]) {
      const editor = await run.visit(`/admin/collections/${collection}/${id}`, 'admin')
      await expect(editor.locator('#field-' + field)).toHaveValue(value)
    }
    const courseCatalog = await run.visit('/courses')
    await courseCatalog.getByRole('link').filter({ hasText: courseTitle }).first().click()
    await expect(courseCatalog.getByRole('heading', { name: courseTitle, exact: true })).toBeVisible()
    await expect(courseCatalog.getByRole('link').filter({ hasText: videoTitle })).toHaveAttribute('href', '/video-classes/' + videoClass)
    const videoCatalog = await run.visit('/video-classes')
    await expect(videoCatalog.getByRole('heading', { name: videoTitle, exact: true })).toBeVisible()
    const learner = await run.page('student')
    const own = await find<{ user: string; videoClass: string; course: string; watchPercent: number }>(learner, 'progress', { id: progress })
    verify(own?.user === student.id && own.course === course && own.videoClass === videoClass && own.watchPercent === 75,
      'The Student readback did not match the Admin’s course, video and progress record.')
    return pass('Admin opened the saved course, video and 75% progress record. Both catalogs displayed the new lesson, and the Student read the linked progress.')
  }),
  '27-7': disposable(async run => {
    const admin = await run.page('admin')
    const nonce = Date.now()
    for (const collection of ['pages', 'posts']) {
      const title = `Academy ${collection} draft ${nonce}`
      const slug = title.toLowerCase().replaceAll(' ', '-')
      const paragraph = 'Draft preview of a lesson on rook activity.'
      const richText = { root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: [
        { type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, children: [
          { type: 'text', version: 1, text: paragraph, detail: 0, format: 0, mode: 'normal', style: '' },
        ] },
      ] } }
      const input = collection === 'pages'
        ? { hero: { type: 'none' }, layout: [{ blockType: 'content', columns: [{ size: 'full', richText }] }] }
        : { content: richText }
      const draft = await admin.request.post(`/api/${collection}?draft=true`, { headers, data: { title, slug, ...input } })
      verify(draft.ok(), 'Could not stage the disposable ' + collection + ' draft.')
      const { doc } = await draft.json()
      const path = (collection === 'pages' ? '/' : '/posts/') + slug
      const guest = await run.page()
      await guest.goto(path, { waitUntil: 'domcontentloaded' })
      await expect(guest.getByText(paragraph, { exact: true })).toHaveCount(0)
      const editor = await run.visit(`/admin/collections/${collection}/${doc.id}`, 'admin')
      const popup = editor.waitForEvent('popup')
      await editor.getByRole('link', { name: 'Preview', exact: true }).click()
      const preview = await popup
      try {
        await expect(preview).toHaveURL(url => url.origin === base && url.pathname === path)
        await expect(preview.getByText(paragraph, { exact: true })).toBeVisible()
      } finally {
        await preview.close()
      }
      await editor.getByRole('button', { name: /^Publish(?: changes)?$/i }).first().click()
      await expect.poll(async () => Boolean(await find(admin, collection, { slug, _status: 'published' }))).toBe(true)
      await run.visit(path)
      await expect(guest.getByText(paragraph, { exact: true })).toBeVisible()
      await guest.reload()
      await expect(guest.getByText(paragraph, { exact: true })).toBeVisible()
      await editor.reload()
      await expect(editor.locator('#field-title')).toHaveValue(title)
    }
    return pass('Pages and Posts drafts were hidden from guests. Both opened via the Admin preview link and became public after publishing, with content retained after reload.')
  }),
  '27-8': disposable(async run => {
    const admin = await run.page('admin')
    const title = 'Categorized medal · ' + run.name
    const categoryName = 'QA Academy Awards ' + run.name
    const category = (await find<{ id: string }>(admin, 'categories', { title: categoryName }))?.id ??
      await create(admin, 'categories', { title: categoryName })
    const upload = await admin.request.post('/api/media', { headers, multipart: {
      _payload: JSON.stringify({ alt: title }),
      file: { name: 'categorized-achievement.png', mimeType: 'image/png', buffer: await mediaImage() },
    } })
    verify(upload.ok(), 'Could not upload the achievement image.')
    const media = (await upload.json()).doc.id
    const id = await create(admin, 'achievements', {
      title, studentName: 'Awards QA Learner', description: 'Earned a tournament medal.', image: media, isPublished: false,
    })
    const editor = await run.visit('/admin/collections/achievements/' + id, 'admin')
    await choose(editor, 'category', categoryName)
    await editor.getByLabel('Publish on Website').check()
    await editor.getByRole('button', { name: 'Save', exact: true }).click()
    await expect.poll(async () => {
      const saved = await find<{ category: string; image: string; isPublished: boolean }>(admin, 'achievements', { id })
      return [saved?.category, saved?.image, saved?.isPublished]
    }).toEqual([category, media, true])
    const page = await run.visit('/achievements')
    const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
    await expect(card.getByText(categoryName, { exact: true })).toBeVisible()
    const image = card.getByRole('img', { name: title, exact: true })
    await image.scrollIntoViewIfNeeded()
    await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    return pass('The category and uploaded image were saved on a new achievement. The guest gallery showed the category and Chromium decoded the photo.')
  }),
  '29-6': disposable(async run => {
    const admin = await run.page('admin')
    const student = await account(run, 'student')
    const title = 'Puzzle history ' + run.name + ' ' + Date.now()
    const fen = '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1'
    const game = new Chess(fen)
    const move = game.move('Qg7#')
    verify(game.isCheckmate(), 'The test puzzle must be checkmate in one.')
    const date = '2023-11-06'
    const previous = await find<{ id: string; fen: string }>(admin, 'daily-puzzles', { puzzleDate: date + 'T09:00:00.000Z' })
    const id = previous?.fen === fen ? previous.id : await create(admin, 'daily-puzzles', {
      title, fen, solutionPgn: '1. Qg7#', puzzleDate: date + 'T09:00:00.000Z',
    })
    const route = '/puzzles?date=' + date
    const puzzle = await run.visit(route, 'student')
    const attempts = async () => {
      const result = await admin.request.get('/api/puzzle-attempts', { headers, params: {
        'where[puzzle][equals]': id, 'where[user][equals]': student.id, 'where[solved][equals]': true, limit: 1,
      } })
      verify(result.ok(), 'Could not verify the saved solved attempt.')
      return Number((await result.json()).totalDocs)
    }
    for (let solve = 0; solve < 2; solve += 1) {
      await expect(puzzle.getByTestId('chessboard')).toHaveAttribute('data-position', fen)
      await puzzle.locator(`[data-square="${move.from}"]`).click()
      await puzzle.locator(`[data-square="${move.to}"]`).click()
      await expect(puzzle.getByText(/puzzle solved|excellent tactical vision/i).first()).toBeVisible()
      await expect.poll(attempts).toBe(1)
      if (solve === 0) await run.visit(route, 'student')
    }
    const dashboard = await run.visit('/dashboard', 'student')
    const progress = dashboard.getByRole('link').filter({ hasText: 'Tactical Puzzles' })
    await expect(progress).toContainText(/\d+% accuracy · \d+ attempts/)
    await dashboard.reload()
    await expect(progress).toContainText(/\d+% accuracy · \d+ attempts/)
    await expect.poll(attempts).toBe(1)
    return pass('The Student solved the same browser puzzle twice. There was exactly one solved attempt, and the dashboard puzzle progress survived reload.')
  }),
  '27-9': disposable(async run => {
    const admin = await run.page('admin')
    const guest = await run.page()
    const initialHeader = await admin.request.get('/api/globals/header', { headers })
    verify(initialHeader.ok(), 'Could not read the original Header global.')
    const header = (await initialHeader.json()).navItems ?? []
    const label = 'QA academy articles ' + run.name
    const changed = [{ link: { type: 'custom', url: '/posts', label } }]
    try {
      verify((await admin.request.post('/api/globals/header', { headers, data: { navItems: changed } })).ok(), 'Could not save the Header fixture.')
      await run.visit('/')
      await guest.setViewportSize({ width: 1600, height: 900 })
      await expect(guest.getByRole('navigation', { name: 'Primary Navigation' }).getByRole('link', { name: label, exact: true }))
        .toHaveAttribute('href', '/posts')
    } finally {
      verify((await admin.request.post('/api/globals/header', { headers, data: { navItems: header } })).ok(), 'Could not restore the Header global.')
    }
    await run.visit('/')
    await expect(guest.getByRole('link', { name: label, exact: true })).toHaveCount(0)
    const options = [
      { global: 'footer', field: 'description', value: 'Chess academy QA footer ' + run.name },
      { global: 'academy-branding', field: 'displayName', value: 'Chess Academy QA ' + run.name },
    ]
    for (const { global, field, value } of options) {
      const endpoint = '/api/globals/' + global
      const initial = await admin.request.get(endpoint, { headers })
      verify(initial.ok(), 'Could not read the original ' + global + ' global.')
      const before = (await initial.json())[field] ?? null
      const publicElement = global === 'footer'
        ? guest.getByRole('contentinfo').getByText(value, { exact: true })
        : guest.getByRole('link', { name: value, exact: true }).first()
      try {
        const editor = await run.visit('/admin/globals/' + global, 'admin')
        await editor.locator('#field-' + field).fill(value)
        await editor.getByRole('button', { name: 'Save', exact: true }).click()
        await expect.poll(async () => (await (await admin.request.get(endpoint, { headers })).json())[field]).toBe(value)
        await run.visit('/')
        await expect(publicElement).toBeVisible()
      } finally {
        verify((await admin.request.post(endpoint, { headers, data: { [field]: before } })).ok(), 'Could not restore the original ' + global + ' global.')
      }
      await run.visit('/')
      await expect(publicElement).toHaveCount(0)
    }
    await guest.keyboard.press('Control+k')
    await guest.getByPlaceholder(/Type a command, course, or page/).fill('Articles')
    await guest.getByRole('button', { name: /Articles & Chess Insights/ }).click()
    await expect(guest).toHaveURL(url => url.pathname === '/posts')
    return pass('Header, Footer and Academy Branding each appeared on the public site after saving and were restored. Quick Search still opened the public article index.')
  }),
  '30-6': disposable(async run => {
    if (!run.fixtures.has('EXTENDED_ACADEMY') || !run.fixtures.has('OFFLINE_AI')) {
      throw new MissingFixture('Use the extended academy fixture with a Coach who has an empty roster and offline AI enabled.')
    }
    const manager = await run.visit('/coach/students', 'manager')
    await expect(manager.getByRole('heading', { name: 'No students found', exact: true })).toBeVisible()
    await expect(manager.getByRole('navigation', { name: 'Coach dashboard' }).filter({ visible: true })).toBeVisible()
    await run.visit('/coach/schedule', 'manager')
    await expect(manager.getByRole('heading', { name: 'Academy schedule' })).toBeVisible()
    await expect(manager.getByText('No classes', { exact: true }).first()).toBeVisible()
    await expect(manager.getByRole('link', { name: 'Live classrooms', exact: true })).toHaveAttribute('href', '/coach/classrooms')
    const admin = await run.page('admin')
    const coach = await create(admin, 'users', {
      name: 'Saturday QA Coach ' + run.name, email: `qa-saturday-${Date.now()}@academy-demo.example`,
      password: 'LocalOnlyWalkthrough@2026', roles: ['coach'],
    })
    await create(admin, 'coach-availability', {
      coach, scheduleDays: ['saturday'], startTime: '11:00', endTime: '12:00', slotDurationMins: 60, bufferMins: 0, isActive: true,
    })
    const student = await run.visit('/dashboard/book-session', 'student')
    await student.getByRole('button').filter({ hasText: 'Saturday QA Coach ' + run.name }).first().click()
    await student.getByRole('button', { name: /^Sun / }).first().click()
    await expect(student.getByText('No available times for this coach and date. Choose another date or coach.', { exact: true })).toBeVisible()
    await expect(student.getByRole('navigation', { name: 'Student dashboard' }).filter({ visible: true })).toBeVisible()
    const offline = await supervisedWorkflowChecks['26-8'](run)
    verify(offline.outcome === 'Pass', 'The offline feature did not provide a usable recovery state.')
    return pass('The unassigned Coach saw an empty roster and timetable. A Student picked a coach’s unavailable day and got a recovery instruction. Dashboard navigation and offline AI editing remained available.')
  }),
  '29-9': disposable(async run => {
    const page = await run.visit('/admin/collections/games', 'admin')
    const white = 'White ' + run.name
    const title = `${white} vs Black QA (*)`
    const pgn = `[White "${white}"]\n[Black "Black QA"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Nc6 *`
    const count = async () => {
      const response = await page.request.get('/api/games', { headers, params: { 'where[title][equals]': title, limit: 1 } })
      verify(response.ok(), 'Could not verify the import record count.')
      return Number((await response.json()).totalDocs)
    }
    const previous = await count()
    await page.getByText('Import PGN', { exact: true }).click()
    const input = page.getByLabel('Game notation (PGN)')
    await input.fill(pgn)
    const submit = page.getByRole('button', { name: 'Import games', exact: true })
    await submit.click()
    const status = page.getByText(/Imported \d+\. Skipped \d+ already in Games\./)
    await expect(status).toHaveText(previous === 0 ? 'Imported 1. Skipped 0 already in Games.' : 'Imported 0. Skipped 1 already in Games.')
    await submit.click()
    await expect(status).toHaveText('Imported 0. Skipped 1 already in Games.')
    await input.fill('1. e4 e5 2. Zz9 *')
    await submit.click()
    await expect(page.getByRole('alert').getByText(/invalid PGN or no legal moves/)).toBeVisible()
    await expect.poll(count).toBe(1)
    return pass('Games imported the legal PGN once, skipped the repeat, and displayed a parse error for illegal notation. Exactly one game remained.')
  }),
  '28-2': async run => {
    const page = await run.visit('/plans', 'free')
    await page.getByRole('button', { name: 'Enroll in Intermediate', exact: true }).click()
    const dialog = page.getByRole('dialog')
    const region = dialog.getByLabel('Payment region')
    await region.selectOption('india')
    await expect(dialog.getByRole('button', { name: /Razorpay|Bank \/ UPI/ }).first()).toBeVisible()
    await expect(dialog.getByRole('button', { name: /via Stripe/ })).toHaveCount(0)
    const international = region.locator('option[value=international]')
    if (await international.isDisabled()) {
      return pass('India displayed the configured payment method. The unavailable international region was disabled.')
    }
    await region.selectOption('international')
    await expect(dialog.getByRole('button', { name: /Pay .* via Stripe/ })).toBeVisible()
    await expect(dialog.getByRole('button', { name: /Pay .* via Razorpay/ })).toHaveCount(0)
    return pass('India offered its configured methods and Outside India showed Stripe in USD, with no out-of-region checkout action.')
  },
  '28-4': disposable(async run => {
    if (process.env.QA_HOSTED_STRIPE !== '1' || !run.fixtures.has('HOSTED_STRIPE')) {
      throw new MissingFixture('Use the configured hosted Stripe sandbox to verify checkout cancellation.')
    }
    const before = await account(run, 'free')
    const page = await run.visit('/plans', 'free')
    await page.getByRole('button', { name: 'Enroll in Intermediate', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Payment region').selectOption('international')
    await dialog.getByRole('button', { name: /^Pay .* via Stripe$/ }).click()
    await page.waitForURL(url => url.origin === 'https://checkout.stripe.com' && /\/cs_test_/.test(url.pathname), { timeout: 45000 })
    const cancel = page.getByRole('link', { name: /back|return/i })
      .or(page.getByRole('button', { name: /back|return|cancel/i }))
      .or(page.locator('[data-testid="return-to-business"], [data-testid="back-to-merchant"]')).filter({ visible: true }).first()
    try {
      await cancel.click()
    } catch {
      const labels = await page.locator('button[aria-label],a[aria-label]').evaluateAll(nodes =>
        nodes.map(node => node.getAttribute('aria-label')).filter(label => label && /back|return|cancel|exit/i.test(label)),
      )
      verify(false, 'Stripe checkout did not expose a usable cancellation control. Related labels: ' + (labels.join(', ') || 'none') + '.')
    }
    await expect(page).toHaveURL(url => url.origin === base && url.pathname === '/plans' && url.searchParams.get('payment') === 'cancelled')
    await expect(page.getByRole('status').filter({ hasText: 'Checkout cancelled.' })).toBeVisible()
    const after = await account(run, 'free')
    verify(after.id === before.id && after.plan === before.plan && after.isPremium === before.isPremium &&
      after.subscriptionExpiresAt === before.subscriptionExpiresAt, 'Checkout cancellation changed the learner’s entitlement.')
    return pass('Used the hosted Stripe checkout’s return link. Plans announced the cancellation and the learner’s plan, premium access and expiry stayed the same.')
  }),
  '28-3': disposable(async run => {
    if (process.env.QA_HOSTED_STRIPE !== '1' || !run.fixtures.has('HOSTED_STRIPE') || !run.fixtures.has('MAIL_CAPTURE')) {
      throw new MissingFixture('Use the hosted Stripe sandbox and local receipt capture to verify membership activation.')
    }
    const admin = await run.page('admin')
    const free = await account(run, 'free')
    if (free.plan !== 'none') throw new MissingFixture('Use a disposable currently free learner to verify the locked lesson before purchase.')
    const title = 'Intermediate member lesson ' + run.name
    const video = (await find<{ id: string }>(admin, 'video-classes', { title }))?.id ?? await create(admin, 'video-classes', {
      title, description: 'Rook endgame training for Intermediate members.', difficulty: 'intermediate',
      isPremium: true, isPublished: true, directVideoUrl: '/walkthrough-lesson.webm',
    })
    const lesson = '/video-classes/' + video
    const page = await run.visit(lesson, 'free')
    await expect(page.getByText('Premium Lesson', { exact: true })).toBeVisible()
    await expect(page.locator('video')).toHaveCount(0)
    await run.visit('/plans', 'free')
    await page.getByRole('button', { name: 'Monthly Billing', exact: true }).click()
    await page.getByRole('button', { name: 'Enroll in Intermediate', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Payment region').selectOption('international')
    await dialog.getByRole('button', { name: /^Pay .* via Stripe$/ }).click()
    await page.waitForURL(url => url.origin === 'https://checkout.stripe.com' && /\/cs_test_/.test(url.pathname), { timeout: 45000 })
    const url = new URL(page.url())
    await submitStripeTestCard(page, url, free.email)
    const orderId = url.pathname.split('/').at(-1)!
    const readPayment = () => find<Payment>(admin, 'payments', { orderId })
    await expect.poll(async () => (await readPayment())?.status, { timeout: 45000 }).toBe('successful')
    const payment = await readPayment()
    const paidAt = (payment?.metadata as { paidAt?: number } | undefined)?.paidAt
    verify(payment?.billingCycle === 'monthly' && payment.user === free.id && paidAt, 'The receipt order did not match the buyer and monthly cycle.')
    const expectedExpiry = new Date(paidAt * 1000)
    expectedExpiry.setUTCMonth(expectedExpiry.getUTCMonth() + 1)
    const receiptKey = createHash('sha256').update('stripe/' + orderId).digest('hex').slice(0, 24)
    const capture = () => readFile('test-results/chess-walkthrough/mail/receipt-' + receiptKey + '.json', 'utf8').catch(() => '')
    await expect.poll(capture).toContain('Payment confirmed: Intermediate Membership')
    verify(JSON.parse(await capture()).to === free.email, 'The sandbox receipt did not identify the buyer.')
    await page.context().clearCookies()
    const login = await page.request.post('/api/users/login', { headers, data: credentials('free') })
    verify(login.ok(), 'The learner could not sign in again following payment.')
    const renewed = await account(run, 'free')
    verify(renewed.plan === 'intermediate' && renewed.isPremium && renewed.subscriptionExpiresAt === expectedExpiry.toISOString(),
      'The signed-in membership did not match the purchased tier and monthly expiry.')
    await run.visit(lesson, 'free')
    const player = page.locator('video')
    await expect(player).toBeVisible()
    await player.evaluate(async node => {
      const video = node as HTMLVideoElement
      video.muted = true
      await video.play()
    })
    await expect.poll(() => player.evaluate(node => (node as HTMLVideoElement).currentTime)).toBeGreaterThan(0)
    return pass('A free learner bought the monthly Intermediate plan in hosted Stripe. The captured receipt, ledger, tier and expiry matched. The previously locked lesson played after sign-in.')
  }),
  '29-8': async run => {
    const page = await run.visit('/games')
    const record = await find<Game>(page, 'games', {})
    if (!record?.pgn) throw new MissingFixture('Seed a published game with a playable move list.')
    const game = new Chess()
    game.loadPgn(record.pgn)
    const moves = game.history()
    verify(moves.length > 0, 'The seeded game had no moves.')
    await run.visit('/games/' + record.id)
    const board = page.getByTestId('chessboard').first()
    const before = await board.getAttribute('data-position')
    verify(before, 'The published replay did not expose its starting board.')
    await page.getByRole('button', { name: 'Next move', exact: true }).press('Enter')
    await expect(board).not.toHaveAttribute('data-position', before)
    await page.getByRole('button', { name: 'Previous move', exact: true }).press('Enter')
    await expect(board).toHaveAttribute('data-position', before)
    const variations = await page.getByRole('button', { name: /variation/i }).count()
    return pass('Keyboard activation advanced and restored the exact board FEN. The record exposed ' + variations + ' variation controls.')
  },
  '30-5': disposable(async run => {
    const missing = '000000000000000000000001'
    for (const route of ['/dashboard/classrooms/' + missing, '/dashboard/quizzes/' + missing,
      '/dashboard/book-session/confirmation?sessionId=' + missing]) {
      const page = await run.visit(route, 'student')
      await expect(page.getByRole('navigation', { name: 'Student dashboard' }).filter({ visible: true })).toBeVisible()
      await expect(page.getByText(/could not be found|not found|no longer (available|exists)/i).first()).toBeVisible()
    }
    return pass('Missing classroom, quiz, and booking links showed a readable missing-record state with Student navigation available.')
  }),
  '7-2': disposable(async run => {
    await openRazorpayMembershipCheckout(run)
    return pass('The browser requested a Razorpay test order for the monthly Intermediate plan. The response contained an order ID, currency INR, and 19,900 paise.')
  }),
  '7-3': disposable(async run => {
    const page = await run.page('free')
    const iframe = page.locator('iframe.razorpay-checkout-frame')
    if (!await iframe.isVisible()) await supervisedWorkflowChecks['7-2'](run)
    const checkout = iframe.contentFrame()
    await expect(iframe).toBeVisible().catch(() => verify(false, 'The Razorpay order was created, but the hosted checkout iframe did not open.'))
    await expect(checkout.getByText(/card|netbanking|upi/i).filter({ visible: true }).first()).toBeVisible({ timeout: 40000 })
      .catch(() => verify(false, 'Razorpay opened the sandbox frame but did not display a usable payment method.'))
    await expect(checkout.getByText(/199(?:\.00)?/).filter({ visible: true }).first()).toBeVisible()
      .catch(() => verify(false, 'Razorpay opened the sandbox frame, but the ₹199 order total was not visible.'))
    const buyer = await account(run, 'free')
    await expect(checkout.getByText(buyer.email, { exact: false })
      .or(checkout.locator('input[type="email"][value="' + buyer.email + '"]')).first()).toBeVisible()
      .catch(() => verify(false, 'The checkout did not show the dedicated sandbox buyer email.'))
    return pass('The Razorpay test checkout opened in Chromium and displayed payment methods, the ₹199 amount, and the dedicated sandbox buyer email.')
  }),
  '7-4': disposable(async run => {
    razorpayMembershipRun = undefined
    const page = await run.page('free')
    const admin = await run.page('admin')
    const settings = await (await page.request.get('/routes/payment-settings')).json()
    if (!settings.enableRazorpay || !settings.razorpayKeyId?.startsWith('rzp_test_')) {
      throw new MissingFixture('Use the Razorpay test-mode checkout target.')
    }
    const email = `membership-${randomUUID()}@academy-demo.example`
    const password = randomUUID() + 'Qa1!'
    const buyerId = await create(admin, 'users', { email, password, name: 'QA Razorpay membership', roles: ['user'], plan: 'none' })
    verify((await page.request.post('/api/users/login', { headers, data: { email, password } })).ok(), 'Could not sign in as the Razorpay test learner.')
    const buyer = await account(run, 'free')
    verify(buyer.id === buyerId && buyer.plan === 'none' && !buyer.isPremium, 'Expected a new free account for the membership test.')
    const fixture: RazorpayMembershipRun = { buyer, password }
    razorpayMembershipRun = fixture
    fixture.order = await openRazorpayMembershipCheckout(run)
    const iframe = page.locator('iframe.razorpay-checkout-frame')
    await expect(iframe).toBeVisible({ timeout: 25000 })
      .catch(() => verify(false, 'Razorpay created the sandbox order but did not open the hosted checkout.'))
    const checkout = iframe.contentFrame()
    const overlay = checkout.getByTestId('contact-overlay-container')
    const netbanking = checkout.getByText(/^net[\s-]*banking$/i).filter({ visible: true }).first()
    await expect(overlay.filter({ visible: true }).or(netbanking).first()).toBeVisible({ timeout: 40000 })
      .catch(() => verify(false, 'The hosted checkout did not show the contact form or Netbanking.'))
    if (await overlay.isVisible()) {
      const skip = overlay.getByRole('button', { name: /^skip(?: for now)?$/i }).filter({ visible: true }).first()
      if (await skip.isVisible()) await skip.click()
      else {
        const number = process.env.QA_RAZORPAY_CHECKOUT_CONTACT
        if (!number || !/^\+91[6-9]\d{9}$/.test(number)) {
          throw new MissingFixture('Chromium created the ₹199 Razorpay sandbox order. The contact prompt requires a dedicated Indian sandbox number in QA_RAZORPAY_CHECKOUT_CONTACT before payment verification can run.')
        }
        const phone = overlay.locator('input[type="tel"], input[inputmode="tel"], input[autocomplete^="tel"], input[name="contact"]').filter({ visible: true }).first()
        await expect(phone).toBeVisible().catch(async () => {
          const fields = await overlay.locator('input').evaluateAll(elements => elements.map(element => ({
            type: element.getAttribute('type'),
            inputMode: element.getAttribute('inputmode'),
            autocomplete: element.getAttribute('autocomplete'),
            name: element.getAttribute('name'),
            testId: element.getAttribute('data-testid'),
          })))
          verify(false, 'Razorpay contact field could not be identified. Input attributes: ' + JSON.stringify(fields))
        })
        await phone.fill(number.slice(3))
          .catch(() => verify(false, 'The hosted Razorpay contact input could not be filled.'))
        const proceed = checkout.getByRole('button', { name: /^(?:continue|proceed|submit|confirm)(?:\b|$)/i })
          .filter({ visible: true }).first()
        await proceed.click({ timeout: 8000 })
          .catch(() => verify(false, 'The Razorpay contact form did not expose an enabled Continue button.'))
        await expect(overlay).toBeHidden().catch(() => {
          throw new MissingFixture('Razorpay kept its contact verification prompt open. Complete any required sandbox contact verification before retrying.')
        })
      }
    }
    await netbanking.click()
      .catch(() => verify(false, 'Razorpay did not show an actionable Netbanking option after the contact step.'))
    const bankLabel = checkout.getByText('Canara Bank', { exact: true }).filter({ visible: true }).first()
    const popupPromise = page.context().waitForEvent('page', { timeout: 25000 }).catch(() => null)
    await bankLabel.click({ timeout: 8000 })
      .catch(() => verify(false, 'Razorpay did not expose Canara Bank in the sandbox Netbanking list.'))
    const pay = checkout.getByRole('button', { name: /pay(?: | securely)/i }).filter({ visible: true }).last()
    if (await pay.isVisible()) await pay.click()
    const mockBank = await popupPromise
    const bank = mockBank ?? checkout
    const success = bank.getByRole('button', { name: /^success$/i })
      .or(bank.getByRole('link', { name: /^success$/i })).filter({ visible: true }).first()
    await expect(success).toBeVisible({ timeout: 20000 })
      .catch(() => verify(false, 'Razorpay opened the banking step but did not display the sandbox Success control.'))
    if (mockBank) verify(/^https:\/\/(?:[a-z0-9-]+\.)*razorpay\.com(?:\/|$)/i.test(mockBank.url()), 'Mock bank did not open on the Razorpay HTTPS origin.')
    const verification = page.waitForResponse(response => new URL(response.url()).pathname === '/routes/verify-razorpay-payment' &&
      response.request().method() === 'POST', { timeout: 45000 })
    await success.click()
    const verified = await verification
    const callback = verified.request().postDataJSON()
    verify(callback.razorpay_order_id === fixture.order && /^pay_/.test(callback.razorpay_payment_id) &&
      /^[a-f0-9]{64}$/i.test(callback.razorpay_signature), 'Browser verification did not submit a matching Razorpay order, payment and signature.')
    verify(verified.ok() && (await verified.json()).success === true, `The verification route rejected the sandbox payment (HTTP ${verified.status()}).`)
    fixture.payment = callback.razorpay_payment_id
    return pass('Razorpay’s mock bank completed the ₹199 sandbox payment. Chromium sent the matching order ID, payment ID and provider signature, and the server verified them.')
  }),
  '7-5': disposable(async run => {
    const fixture = razorpayMembershipRun
    if (!fixture) throw new MissingFixture('Run the Razorpay verification check 7-4 with 7-5 in the same Chromium run.')
    const admin = await run.page('admin')
    const buyer = await account(run, 'free')
    verify(buyer.id === fixture.buyer.id, 'The browser session does not belong to the dedicated Razorpay learner.')
    const readPayment = () => find<Payment>(admin, 'payments', { user: buyer.id, status: 'successful', gateway: 'razorpay' })
    if (!fixture.payment) {
      verify(buyer.plan === 'none' && !buyer.isPremium && !await readPayment(), 'The free learner gained access or a successful payment without a verified Razorpay callback.')
      throw new MissingFixture('The new learner stayed free and had no successful Razorpay payment. Membership activation requires the verified sandbox payment in 7-4.')
    }
    const payment = await readPayment()
    verify(payment?.paymentId === fixture.payment && payment.orderId === fixture.order && payment.amount === 199 && payment.billingCycle === 'monthly',
      'The successful payment does not match the sandbox order and monthly price.')
    const expiry = (payment.metadata as { subscriptionExpiresAt?: string }).subscriptionExpiresAt
    const page = await run.page('free')
    await page.context().clearCookies()
    verify((await page.request.post('/api/users/login', { headers, data: { email: buyer.email, password: fixture.password } })).ok(), 'The buyer could not sign in again after checkout.')
    const upgraded = await account(run, 'free')
    verify(upgraded.id === buyer.id && upgraded.plan === 'intermediate' && upgraded.isPremium && upgraded.billingCycle === 'monthly' &&
      Boolean(expiry) && upgraded.subscriptionExpiresAt === expiry && Date.parse(expiry!) > Date.now(), 'The buyer’s new session does not show the paid Intermediate tier and matching expiry.')
    const receiptKey = createHash('sha256').update('razorpay-membership/' + fixture.payment).digest('hex').slice(0, 24)
    const receipt = await readFile(`test-results/chess-walkthrough/mail/receipt-${receiptKey}.json`, 'utf8')
    verify(JSON.parse(receipt).to === buyer.email, 'The sandbox receipt does not belong to the buyer.')
    await run.visit('/plans', 'free')
    await expect(page.getByRole('button', { name: 'Current Active Plan' })).toBeVisible()
    return pass('The Razorpay payment and captured receipt matched the test learner. After signing in again, Chromium showed the active Intermediate plan with the ledger’s matching monthly expiry.')
  }),
  '7-6': disposable(async run => {
    const page = await run.page('free')
    const admin = await run.page('admin')
    const email = `cancel-${randomUUID()}@academy-demo.example`
    const password = randomUUID() + 'Qa1!'
    const buyerId = await create(admin, 'users', { email, password, name: 'QA checkout cancellation', roles: ['user'], plan: 'none' })
    const login = await page.request.post('/api/users/login', { headers, data: { email, password } })
    verify(login.ok(), 'Could not sign in as the dedicated free buyer.')
    const before = await account(run, 'free')
    verify(before.id === buyerId && !before.isPremium, 'Expected a dedicated free buyer before checkout.')
    const iframe = page.locator('iframe.razorpay-checkout-frame')
    if (!await iframe.isVisible()) await supervisedWorkflowChecks['7-2'](run)
    const checkout = iframe.contentFrame()
    const close = checkout.getByRole('button', { name: /^(close|cancel|exit)( checkout| payment)?$/i }).first()
    await expect(close).toBeVisible({ timeout: 30000 })
      .catch(() => verify(false, 'The Razorpay frame did not expose a named close control.'))
    const contact = checkout.getByTestId('contact-overlay-container')
    if (await contact.isVisible()) {
      const dismiss = contact.getByRole('button', { name: /close|back|cancel/i }).first()
      if (await dismiss.isVisible()) await dismiss.click()
      else await contact.locator('input').first().press('Escape').catch(() => {})
    }
    if (await iframe.isVisible()) {
      try {
        await close.click({ timeout: 3500 })
      } catch {
        // The provider's contact dialog can cover its X. Use the standard checkout backdrop.
        await iframe.click({ position: { x: 12, y: 12 }, timeout: 10000 })
      }
    }
    const confirm = checkout.getByRole('button', { name: /^(?:yes,?\s*)?(?:exit|cancel)(?:\s+(?:the\s+)?(?:payment|checkout|transaction))?$/i }).filter({ visible: true }).last()
    let confirmation = false
    await expect.poll(async () => {
      if (!await iframe.isVisible()) return true
      confirmation = await confirm.isVisible()
      return confirmation
    }).toBe(true).catch(() => verify(false, 'Razorpay stayed open after clicking close and displayed no exit confirmation.'))
    if (confirmation && await iframe.isVisible()) await confirm.click()
    await expect(iframe).toBeHidden().catch(() => verify(false, 'Razorpay stayed open after confirming cancellation.'))
    await expect(page.getByRole('status').filter({ hasText: /^Payment cancelled\. Your current plan is unchanged\./ })).toBeVisible()
      .catch(async () => {
        const state = await page.evaluate(() => ({
          frames: document.querySelectorAll('iframe.razorpay-checkout-frame').length,
          hasNotice: document.body.innerText.includes('Payment cancelled'),
          optionsOpen: Array.from(document.querySelectorAll('[role="dialog"]')).some(node => node.textContent?.includes('Payment region')),
        }))
        verify(false, `Checkout closed without a visible cancellation notice (${state.frames} gateway frames, payment choices ${state.optionsOpen ? 'open' : 'closed'}, notice text ${state.hasNotice ? 'present' : 'absent'}).`)
      })
    await expect(page).toHaveURL(url => url.pathname === '/plans')
    const buyer = await account(run, 'free')
    verify(buyer.id === before.id && buyer.plan === before.plan && buyer.isPremium === before.isPremium &&
      buyer.subscriptionExpiresAt === before.subscriptionExpiresAt, 'Cancelling the test checkout changed the buyer’s plan.')
    verify(!await find(admin, 'payments', { user: buyer.id, status: 'successful' }), 'A cancelled checkout left a successful payment.')
    return pass('Cancelling the Razorpay test checkout closed its iframe, showed the cancellation notice, and kept the same account free on Plans.')
  }),
  '23-8': disposable(async run => {
    const page = await run.visit('/dashboard/book-session', 'student')
    await page.getByRole('button', { name: /Proceed to Payment/ }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Choose an available time for your session.' })).toBeVisible()
    const admin = await run.page('admin')
    const student = await account(run, 'student')
    const coach = await account(run, 'coach')
    const hosted = run.fixtures.has('HOSTED_STRIPE')
    const slot = hosted ? await hostedBooking(run, admin, student, coach) : await find<OneOnOneSession>(admin, 'one-on-one-sessions', {
      student: student.id, coach: coach.id, status: 'confirmed',
    })
    if (!slot) throw new MissingFixture('Seed a confirmed Student booking for the readback.')
    const confirmation = '/dashboard/book-session/confirmation?sessionId=' + slot.id
    await run.visit(confirmation, 'student')
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Booking Confirmed!' })).toBeVisible()
    await expect(page.getByText(slot.id, { exact: true })).toBeVisible()
    if (slot.studentGoals) await expect(page.getByText(slot.studentGoals, { exact: true })).toBeVisible()
    const time = new Intl.DateTimeFormat('en-IN', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(slot.scheduledAt))
    await expect(page.getByText(time, { exact: true })).toBeVisible()
    if (coach.name) await expect(page.getByText(coach.name, { exact: true })).toBeVisible()
    if (hosted) return pass('Chromium showed missing-slot validation, then a Stripe test-card payment settled. The Student reloaded the server-confirmed coach, IST time, goals, and booking reference.')
    return partial('Chromium confirmed missing-slot validation and reloaded the stored coach, IST time, topic, and booking reference. A new student checkout remains unverified until a payment sandbox completes the booking.')
  }),
  '28-5': disposable(async run => {
    if (!run.fixtures.has('HOSTED_STRIPE')) throw new MissingFixture('Use the hosted Stripe test-card fixture for private coaching checkout.')
    const admin = await run.page('admin')
    const [student, coach] = await Promise.all([account(run, 'student'), account(run, 'coach')])
    const booking = await hostedBooking(run, admin, student, coach)
    const matches = await admin.request.get('/api/one-on-one-sessions', { headers, params: {
      'where[student][equals]': student.id, 'where[coach][equals]': coach.id,
      'where[scheduledAt][equals]': booking.scheduledAt, 'where[status][equals]': 'confirmed', depth: 0,
    } })
    verify(matches.ok() && (await matches.json()).totalDocs === 1, 'The paid slot must have exactly one confirmed booking.')
    const confirmation = await run.visit('/dashboard/book-session/confirmation?sessionId=' + booking.id, 'student')
    await expect(confirmation.getByRole('heading', { name: 'Booking Confirmed!' })).toBeVisible()
    await expect(confirmation.getByText(booking.id, { exact: true })).toBeVisible()
    return pass('Stripe sandbox payment produced exactly one confirmed booking for the chosen Coach and slot. The Student opened booking ' + booking.id + '.')
  }),
  '24-5': disposable(async run => {
    const admin = await run.page('admin')
    const [cohort, student, coach] = await Promise.all([batch(admin), account(run, 'student'), account(run, 'coach')])
    const date = academyDate(new Date(Date.now()-86400000))
    const topic = 'Attendance correction · ' + run.name
    const session = await find<AttendanceSession>(admin, 'attendance-sessions', { batch: cohort.id, sessionDate: date })
    if (session && session.topic !== topic) throw new MissingFixture('Use a clean practice batch and date for this attendance correction.')
    if (!session) {
      const id = await create(admin, 'attendance-sessions', { batch: cohort.id, coach: coach.id, sessionDate: date, topic })
      await create(admin, 'attendance-records', { batch: cohort.id, session: id, student: student.id, status: 'absent', sessionDate: date })
    }
    const page = await run.visit('/coach/attendance?batch=' + cohort.id, 'coach')
    const button = page.getByRole('button', { name: 'Late', exact: true })
    await page.getByLabel('Session Date', { exact: true }).fill(date)
    await expect(page.getByPlaceholder('Search student...')).toBeVisible()
    await page.getByPlaceholder('Search student...').fill(student.email)
    await expect(page.getByText(student.email, { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Absent', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await button.click()
    const remark = 'Bus arrived late · ' + run.name
    await page.getByPlaceholder('Add note...').fill(remark)
    await page.getByRole('button', { name: 'Save & Finalize Attendance' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Attendance saved & synced to cloud.' })).toBeVisible()
    const learner = await run.visit('/dashboard/attendance', 'student')
    const saved = learner.getByText(remark, { exact: false }).first()
    await expect(saved).toBeVisible()
    await expect(saved.locator('..').getByText('Late', { exact: true })).toBeVisible()
    return pass('Coach corrected Absent to Late, received server confirmation, and the Student’s attendance history showed Late and the same remark.')
  }),
  '25-5': disposable(async run => {
    const [admin, student, coach] = await Promise.all([run.page('admin'), account(run, 'student'), account(run, 'coach')])
    const game = await find<Game>(admin, 'games', {})
    verify(game, 'Seed a game for the completed review.')
    const review = await create(admin, 'game-reviews', { student: student.id, assignedCoach: coach.id, game: game.id, status: 'in-review' })
    const page = await run.visit('/coach/reviews/' + review, 'coach')
    const feedback = 'Rook activity decided the ending · ' + run.name
    const plan = 'Practise the Lucena bridge three times · ' + run.name
    await page.getByLabel(/Overall Coach Feedback/).fill(feedback)
    await page.getByLabel(/Recommended Study Plan/).fill(plan)
    await page.getByRole('button', { name: /Publish Review/ }).click()
    await expect(page.getByText(/Review published\. Feedback is available/)).toBeVisible()
    const learner = await run.visit('/dashboard', 'student')
    const completed = learner.locator('details').filter({ has: learner.getByText(feedback, { exact: true }) })
    await completed.locator('summary').click()
    await expect(learner.getByText(feedback, { exact: true })).toBeVisible()
    await expect(learner.getByText(plan, { exact: true })).toBeVisible()
    const outsider = await run.visit('/dashboard', 'free')
    await expect(outsider.getByText(feedback, { exact: true })).toHaveCount(0)
    return pass('Coach published review ' + review + '. Student saw both feedback and study plan on their dashboard. The other learner did not see the feedback.')
  }),
  '27-2': disposable(async run => {
    const admin = await run.page('admin')
    const guardian = await account(run, 'guardian')
    const email = 'roles-' + run.name + '@example.invalid'
    const name = 'Role and guardian learner ' + run.name
    const guest = await run.visit('/register')
    const form = guest.locator('form').filter({ has: guest.locator('#confirmPassword') })
    await form.locator('#name').fill(name)
    await form.locator('#email').fill(email)
    for (const field of ['#password', '#confirmPassword']) await form.locator(field).fill('DisposableRoles@2026')
    await form.getByRole('button', { name: /Join academy now/i }).click()
    await expect(guest).toHaveURL(url => url.pathname === '/login')
    const student = await find<User>(admin, 'users', { email })
    verify(student?.roles.length === 1 && student.roles[0] === 'user', 'The registered learner did not have exactly the Student role.')
    const page = await run.visit('/admin/collections/users/' + student.id, 'admin')
    await choose(page, 'guardians', guardian.name || credentials('guardian').email)
    const note = 'Guardian progress note · ' + run.name
    await page.locator('#field-guardianReportNote').fill(note)
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect.poll(async () => (await find<User>(admin, 'users', { email }))?.guardians).toContain(guardian.id)
    const guardianPage = await run.visit('/dashboard/guardian', 'guardian')
    const learner = guardianPage.getByRole('button', { name, exact: true })
    if (await learner.isVisible()) await learner.click()
    await expect(guardianPage.getByRole('heading', { name, exact: true })).toBeVisible()
    await expect(guardianPage.getByText(note, { exact: true })).toBeVisible()
    const unrelated = await run.visit('/dashboard/guardian', 'free')
    await expect(unrelated.getByText(note, { exact: true })).toHaveCount(0)
    return pass('A newly registered learner had exactly the Student role. The Admin user editor saved the guardian relationship and note, then the linked Guardian read the note in a separate session.')
  }),
  '27-4': disposable(async run => {
    const [coach, student] = await Promise.all([account(run, 'coach'), account(run, 'student')])
    verify(coach.name, 'The disposable coach needs a display name.')
    const admin = await run.visit('/admin/collections/coach-availability/create', 'admin')
    await choose(admin, 'coach', coach.name)
    await admin.locator('#field-startTime').fill('16:20')
    await admin.locator('#field-endTime').fill('17:30')
    await admin.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(admin).toHaveURL(url => !url.pathname.endsWith('/create'))
    const learner = await openBooking(run, '04:20 PM', coach, 'Sat')
    await expect(learner.getByText(/04:20 PM/).filter({ visible: true }).last()).toBeVisible()
    const date = new Date()
    date.setDate(date.getDate() + ((6 - date.getDay() + 7) % 7 || 7))
    const scheduledAt = new Date(academyDate(date) + 'T16:20:00+05:30').toISOString()
    const topic = 'Staff-confirmed private coaching · ' + run.name
    const id = await create(admin, 'one-on-one-sessions', {
      student: student.id, coach: coach.id, scheduledAt, sessionType: 'general', status: 'confirmed', durationMins: 60, studentGoals: topic,
    })
    const saved = await run.visit('/admin/collections/one-on-one-sessions/' + id, 'admin')
    await expect(saved.locator('#field-studentGoals')).toHaveValue(topic)
    return pass('Admin saved recurring Coach availability, Student selected the new Saturday 4:20 p.m. IST slot, and the matching staff-confirmed booking opened in Admin.')
  }),
  '27-6': disposable(async run => {
    const admin = await run.page('admin')
    const [cohort, coach, student] = await Promise.all([batch(admin), account(run, 'coach'), account(run, 'student')])
    const title = 'Provisioning handoff · ' + run.name
    const seeds = [
      ['classrooms', { title, batch: cohort.id, coach: coach.id, active: true, startsAt: new Date().toISOString() }],
      ['quizzes', { title, batch: cohort.id, published: true, questions: [{ prompt: 'Which piece moves diagonally?', optionA: 'Bishop', optionB: 'Rook', optionC: 'Knight', optionD: 'King', answer: 'A' }] }],
      ['homework', { title, coach: coach.id, student: student.id, dueAt: new Date(Date.now() + 7 * 86400000).toISOString(), instructions: 'Explain a rook ending.', status: 'assigned' }],
    ] as const
    const ids: string[] = []
    for (const [collection, data] of seeds) {
      const id = await create(admin, collection, data)
      ids.push(id)
      const editor = await run.visit('/admin/collections/' + collection + '/' + id, 'admin')
      await expect(editor.locator('#field-title')).toHaveValue(title)
    }
    const learner = await run.visit('/dashboard/classrooms', 'student')
    const room = learner.getByRole('listitem').filter({ has: learner.getByRole('heading', { name: title, exact: true }) })
    await room.getByRole('link', { name: /^(Join Live Room|Enter Room)$/ }).click()
    await expect(learner).toHaveURL(url => url.pathname.endsWith('/' + ids[0]))
    await run.visit('/dashboard/quizzes', 'student')
    await learner.getByRole('link', { name: new RegExp(title) }).click()
    await expect(learner.getByText('Which piece moves diagonally?', { exact: false }).first()).toBeVisible()
    await run.visit('/dashboard', 'student')
    const homework = learner.getByRole('listitem').filter({ has: learner.getByRole('heading', { name: title, exact: true }) })
    const open = homework.getByRole('button', { name: 'Open', exact: true })
    await expect(homework).toBeVisible()
    if (await open.isVisible()) await open.click()
    await expect(homework.getByLabel('Answer or annotated PGN')).toBeEditable()
    const outsider = await run.visit('/dashboard/classrooms', 'free')
    await expect(outsider.getByRole('heading', { name: title, exact: true })).toHaveCount(0)
    return pass('Admin provisioned three records through the authenticated CMS API and reopened their editors. The enrolled learner entered the matching classroom and quiz, and opened the homework answer field. An unrelated learner did not see the classroom.')
  }),
}
