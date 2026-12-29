import Stripe from 'stripe'
import { expect as playwrightExpect } from '@playwright/test'
import type { Frame, Locator, Page } from 'playwright'
import { createHmac } from 'node:crypto'
import { extensionSamples as sample } from './academy-extension-samples'
import { academySamples } from './academy-fixtures'
import { academyDate, previousAcademyMonth } from '../../src/lib/academy/maintenance'
import { base, blocked, button, partial, pass, verify, type Check, type Run } from './context'

const expect = playwrightExpect.configure({ timeout: 20000 })
const headers = { Origin: base }
const extended = (check: Check): Check => async (r) => r.fixtures.has('EXTENDED_ACADEMY')
  ? check(r) : blocked('Seed and enable disposable extended academy fixtures.')

async function find<T>(r: Run, collection: string, field: string, value: string) {
  const admin = await r.page('admin')
  const response = await admin.request.get('/api/' + collection, { headers, params: { [`where[${field}][equals]`]: value, depth: 0 } })
  verify(response.ok(), 'Fixture lookup failed for ' + collection)
  return ((await response.json()).docs ?? []) as T[]
}

async function maintenance(r: Run) {
  const admin = await r.page('admin')
  const response = await admin.request.post('/api/academy/maintenance', { headers, data: {} })
  verify(response.ok(), 'Academy maintenance did not complete.')
  return await response.json() as { academy: { feesCreated: number; reminders: number; reports: number }; externalGames: { synced: number } }
}

async function signedCheckout(r: Run, title: string) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? ''
  if (!secret || !process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_')) return false
  const [order] = await find<{ id: string; buyer: string; sessionId: string; amountMinor: number; currency: string; state: string }>(r, 'academy-checkout-orders', 'title', title)
  verify(order?.sessionId.startsWith('cs_test_walkthrough_'), 'Expected a disposable checkout order.')
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
  const admin = await r.page('admin')
  async function deliver(amount: number, signed: boolean) {
    const payload = JSON.stringify({ id: 'evt_walkthrough_' + order.id + '_' + amount, type: 'checkout.session.completed', livemode: false,
      created: Math.floor(Date.now() / 1000), data: { object: {
        id: order.sessionId, mode: 'payment', payment_status: 'paid', currency: order.currency, amount_total: amount,
        payment_intent: 'pi_walkthrough_' + order.id, metadata: { flow: 'academy-fee-tournament-v1', academyOrder: order.id, buyerId: order.buyer },
      } } })
    return admin.request.post('/api/webhooks/stripe', { data: payload,
      headers: { 'stripe-signature': signed ? stripe.webhooks.generateTestHeaderString({ payload, secret }) : 'invalid' } })
  }
  verify((await deliver(order.amountMinor, false)).status() === 400, 'An invalid gateway signature was accepted.')
  if (order.state === 'pending') {
    const invalidAmount = await deliver(order.amountMinor + 1, true)
    verify(!invalidAmount.ok() && (await invalidAmount.json()).error === 'Payment is pending reconciliation',
      'A signed event with a mismatched amount was accepted.')
    verify((await find(r, 'payments', 'orderId', order.sessionId)).length === 0,
      'The mismatched payment created a ledger entry.')
  }
  for (let attempt = 0; attempt < 2; attempt++) verify((await deliver(order.amountMinor, true)).ok(), 'Signed checkout event did not reconcile.')
  const ledger = await find(r, 'payments', 'orderId', order.sessionId)
  verify(ledger.length === 1, 'Gateway replay duplicated the payment ledger.')
  return true
}

async function sandboxCheckout(r: Run, title: string, pay: Locator) {
  const key = process.env.STRIPE_SECRET_KEY
  if (process.env.QA_HOSTED_STRIPE !== '1' || !r.fixtures.has('HOSTED_STRIPE') ||
    !key?.startsWith('sk_test_') || !process.env.STRIPE_WEBHOOK_SECRET) {
    return blocked('Set up the disposable hosted Stripe fixtures, a sandbox key and a Stripe CLI webhook listener.')
  }
  const page = await r.page('student')
  const checkoutResponse = page.waitForResponse((response) =>
    new URL(response.url()).pathname === '/api/academy/checkout' && response.request().method() === 'POST')
  await pay.click()
  const response = await checkoutResponse
  verify(response.ok(), 'The app could not create a Stripe Checkout Session (HTTP ' + response.status() + ').')
  await page.waitForURL((url) => url.origin === 'https://checkout.stripe.com' && /^\/(?:c|g)\/pay\/cs_test_/.test(url.pathname),
    { waitUntil: 'commit', timeout: 40000 })
  const checkoutUrl = new URL(page.url())
  const [order] = await find<{ sessionId: string; amountMinor: number; currency: string }>(r, 'academy-checkout-orders', 'title', title)
  const stripe = new Stripe(key)
  const session = await stripe.checkout.sessions.retrieve(order.sessionId)
  verify(!session.livemode && session.amount_total === order.amountMinor && session.currency === order.currency &&
    checkoutUrl.pathname.endsWith('/' + session.id), 'The hosted Stripe session did not match the disposable order.')
  await submitStripeTestCard(page, checkoutUrl, sample.hostedBuyerEmail)
  await expect.poll(async () => {
    const provider = await stripe.checkout.sessions.retrieve(session.id)
    const ledger = await find(r, 'payments', 'orderId', session.id)
    return { status: provider.payment_status, ledger: ledger.length }
  }, { timeout: 40000 }).toEqual({ status: 'paid', ledger: 1 })
  return pass('Stripe hosted the test-card payment and sent the completed event. Checkout returned to the site and created one ledger entry.')
}

export async function submitStripeTestCard(page: Page, checkoutUrl: URL, emailAddress: string) {
  verify(checkoutUrl.origin === 'https://checkout.stripe.com' && /^\/(?:c|g)\/pay\/cs_test_/.test(checkoutUrl.pathname),
    'The browser did not reach an identified Stripe sandbox checkout.')
  const form = checkoutUrl.pathname.startsWith('/g/')
    ? page.frameLocator('iframe[src^="https://js.stripe.com/v3/elements-inner-habanero-"]')
    : page
  const card = form.locator('#cardNumber, #payment-numberInput')
  const cardChoice = form.getByText('Card', { exact: true }).first()
  await expect(card.or(cardChoice).first()).toBeVisible({ timeout: 35000 })
  if (!await card.isVisible()) await cardChoice.click()
  await expect(card).toBeVisible({ timeout: 35000 }).catch(() => verify(false, 'Stripe opened its sandbox page, but the card form was unavailable.'))
  await card.fill('4242424242424242')
  await form.locator('#cardExpiry, #payment-expiryInput').fill('1234')
  await form.locator('#cardCvc, #payment-cvcInput').fill('123')
  const billingName = form.locator('#billingName, #payment-nameInput, #billingAddress-nameInput').filter({ visible: true }).first()
  await billingName.fill('Academy Sandbox Buyer')
  const email = form.locator('#linkAuthentication-emailInput, #email')
  if (await email.isVisible() && !(await email.inputValue())) await email.fill(emailAddress)
  const country = form.locator('select#billingCountry, select#billingAddress-countryInput').filter({ visible: true }).first()
  if (await country.isVisible()) await country.selectOption('US')
  const manualAddress = form.getByText(/enter address manually/i).first()
  if (await manualAddress.isVisible()) await manualAddress.click()
  for (const [selector, value] of [
    ['#billingAddress-addressLine1Input', '350 Fifth Avenue'],
    ['#billingAddress-localityInput', 'New York'],
  ]) {
    const field = form.locator(selector)
    if (await field.isVisible()) await field.fill(value)
  }
  const state = form.locator('select#billingAddress-administrativeAreaInput, select[name="administrativeArea"]').filter({ visible: true }).first()
  if (await state.isVisible()) await state.selectOption('NY')
  const postal = form.locator('#billingPostalCode, #billingAddress-postalCodeInput').filter({ visible: true }).first()
  if (await postal.isVisible()) await postal.fill('10001')
  const returned = page.waitForURL((url) => url.origin === base && url.searchParams.get('payment') === 'processing',
    { waitUntil: 'commit', timeout: 60000 })
  await form.getByRole('button', { name: /^Pay(?:$| [₹$€£])/ }).click()
  await returned
}

async function mediaStats(frame: Frame) {
  return frame.evaluate(async () => {
    const connections = (window as Window & { qaClassroomConnections?: Set<RTCPeerConnection> }).qaClassroomConnections ?? []
    const inbound = new Set<string>()
    const outbound = new Set<string>()
    const ice = new Set<string>()
    for (const connection of connections) {
      ice.add(connection.iceConnectionState)
      const stats = await connection.getStats()
      stats.forEach((report) => {
        const mediaKind = report.kind ?? report.mediaType
        if (report.type === 'inbound-rtp' && report.bytesReceived > 0 &&
          (mediaKind === 'audio' || (mediaKind === 'video' && report.framesDecoded > 0))) inbound.add(mediaKind)
        if (report.type === 'outbound-rtp' && report.bytesSent > 0 && mediaKind) outbound.add(mediaKind)
      })
    }
    return { inbound: [...inbound].sort(), outbound: [...outbound].sort(),
      ice: [...ice].join('/') || 'unobserved' }
  })
}

export const academyExtensionChecks: Record<string, Check> = {
  '18-1': async (r) => {
    const p = await r.visit('/play/computer')
    await p.getByLabel('Opponent').selectOption('human')
    await p.getByLabel('Play as').selectOption('black')
    await p.getByLabel('Human-style level').selectOption('12')
    await button(p, 'Start game').click()
    await expect(p.getByTestId('chessboard')).toHaveAttribute('data-position', / b /)
    await expect(p.getByRole('status').filter({ hasText: 'Your move.' })).toBeVisible()
    if (!(process.env.MAIA_ENGINE_BINARY && process.env.MAIA_NETWORK_FILE)) {
      return partial('The local human-style opponent made a legal opening. Testing Maia requires its configured binary and network.')
    }
    const student = await r.visit('/play/computer', 'student')
    await student.getByLabel('Opponent').selectOption('maia')
    await student.getByLabel('Play as').selectOption('black')
    await button(student, 'Start game').click()
    await expect(student.getByTestId('chessboard')).toHaveAttribute('data-position', / b /)
    return pass('Both the local human-style opponent and the configured Maia neural network made legal opening moves in the browser.')
  },
  '18-2': extended(async (r) => {
    const started = Date.now()
    const refreshed = await maintenance(r)
    const owner = await r.page('student')
    const free = await r.page('free')
    const counts = new Map<string, number>()
    const refreshedProfiles = new Set<string>()
    for (const provider of ['chess-com', 'lichess'] as const) {
      const url = '/api/games/external?' + new URLSearchParams({ provider, username: sample.externalProfiles[provider], history: '1' })
      const first = await owner.request.get(url, { headers })
      const history = (await first.json()).games as { id: string }[] | undefined
      verify(first.ok() && history?.length && new Set(history.map(({ id }) => id)).size === history.length,
        `The ${provider} archive was empty or contained duplicates after maintenance.`)
      counts.set(provider, history!.length)
      const archives = await owner.request.get('/api/external-game-archives', { headers, params: {
        'where[provider][equals]': provider, 'where[username][equals]': sample.externalProfiles[provider], depth: 0,
      } })
      if (archives.ok() && (await archives.json()).docs.some((archive: { syncedAt?: string }) =>
        archive.syncedAt && Date.parse(archive.syncedAt) >= started,
      )) refreshedProfiles.add(provider)
      const other = await free.request.get(url, { headers })
      verify(other.ok() && !(await other.json()).games.length, `Another account could read the ${provider} archive.`)
    }
    const student = await r.visit('/games/external', 'student')
    for (const provider of ['chess-com', 'lichess'] as const) {
      await student.getByLabel('Provider').selectOption(provider)
      await expect(student.getByLabel('Public username')).toHaveValue(sample.externalProfiles[provider])
      await button(student, 'Saved game history').click()
      await expect(student.getByText(`Loaded ${counts.get(provider)} saved games.`)).toBeVisible()
      if (r.id === '29-10') {
        await student.getByRole('button', { pressed: false, name: / · \d+ moves$/ }).first().click()
        const previous = button(student, 'Previous move')
        await expect(previous).toBeDisabled()
        await button(student, 'Next move').click()
        await expect(previous).toBeEnabled()
        await previous.click()
        await expect(previous).toBeDisabled()
      }
    }
    const replay = r.id === '29-10' ? ' The student replayed a move from each archive.' : ''
    const observation = `The student opened both private archives without duplicates (Chess.com ${counts.get('chess-com')}, Lichess ${counts.get('lichess')}). The unlinked account had no history for either profile.${replay}`
    return refreshed.externalGames.synced >= 2 && refreshedProfiles.size === 2
      ? pass('Maintenance refreshed both profiles. ' + observation)
      : partial('A fresh run is needed to verify both background imports. ' + observation)
  }),
  '18-3': extended(async (r) => {
    const secret = process.env.CLASSROOM_VIDEO_SECRET
    if (!secret || !process.env.CLASSROOM_VIDEO_ORIGIN) return blocked('Configure a test Jitsi origin, app ID and signing secret.')
    const [room] = await find<{ id: string }>(r, 'classrooms', 'title', academySamples.classroom)
    verify(room, 'Sample classroom missing.')
    const p = await r.visit('/classrooms/' + room.id, 'student')
    const endpoint = '/api/classrooms/' + room.id + '/video'
    async function moderator(role: 'student' | 'coach') {
      const page = await r.page(role)
      const response = await page.request.get(endpoint, { headers })
      verify(response.ok(), 'Classroom video token unavailable for enrolled participant.')
      const url = new URL((await response.json()).url)
      const [head, claims, signature] = url.searchParams.get('jwt')!.split('.')
      verify(url.origin === process.env.CLASSROOM_VIDEO_ORIGIN &&
        createHmac('sha256', secret!).update(head + '.' + claims).digest('base64url') === signature,
        'Room URL or JWT signature did not match configured video.')
      const data = JSON.parse(Buffer.from(claims, 'base64url').toString())
      verify(data.room === 'academy-' + room.id && data.exp > Math.floor(Date.now() / 1000), 'Token was not scoped to the active room.')
      return data.context.user.moderator
    }
    verify(await moderator('coach') && !(await moderator('student')), 'Moderator rights did not match classroom membership.')
    await button(p, 'Join video here').click()
    await expect(p.getByTitle('Classroom video call')).toBeVisible()
    await button(p, 'Leave video').click()
    await expect(p.getByTitle('Classroom video call')).toHaveCount(0)
    const free = await r.page('free')
    verify((await free.request.get(endpoint, { headers })).status() === 404, 'An unrelated user received a video token.')
    return pass('The embedded frame opened and closed. Room-scoped JWTs matched the coach and student roles, and an unrelated account was denied. Media transport was outside this fixture.')
  }),
  '18-4': extended(async (r) => {
    if (!process.env.FIDE_PAIRINGS_BINARY) return blocked('Configure the BBP Pairings 6 executable.')
    const [event] = await find<{ slug: string; competitionRounds?: unknown[] }>(r, 'tournaments', 'name', sample.fideEvent)
    verify(event, 'FIDE sample event missing.')
    const p = await r.visit('/coach/tournaments/' + event.slug, 'coach')
    if (!event.competitionRounds?.length) {
      await expect(p.getByRole('heading', { name: 'Preview round 1' })).toBeVisible()
      await button(p, 'Publish round').click()
    }
    const boards = p.getByRole('combobox', { name: /Board \d result/ })
    await expect(boards).toHaveCount(2)
    await expect(p.getByText(/· Bye/).first()).toBeVisible()
    for (const board of await boards.all()) await board.selectOption('1-0')
    await button(p, 'Save results').click()
    await expect(p.getByRole('heading', { name: 'Preview round 2' })).toBeVisible()
    return pass('BBP Pairings 6 paired a five-player field with one bye, and generated the next Dutch round after recorded results.')
  }),
  '18-5': extended(async (r) => {
    const p = await r.visit('/coach/schedule/branches', 'manager')
    await expect(p.getByRole('heading', { name: academySamples.branch })).toBeVisible()
    await expect(p.getByRole('heading', { name: sample.secondBranch })).toHaveCount(0)
    const schedule = p.locator('form').filter({ hasText: academySamples.cohort })
    await schedule.getByLabel('saturday', { exact: true }).check()
    await schedule.getByLabel('Start (IST)').fill('12:30')
    await schedule.getByLabel('End (IST)').fill('14:00')
    await schedule.getByRole('button', { name: 'Save schedule' }).click()
    await expect(p.getByText('A coach already has an overlapping batch.')).toBeVisible()
    await schedule.getByLabel('Start (IST)').fill('10:00')
    await schedule.getByLabel('End (IST)').fill('11:30')
    await schedule.getByRole('button', { name: 'Save schedule' }).click()
    await expect(p.getByText('Schedule saved.')).toBeVisible()
    return pass('The assigned manager saw one branch, received a conflict for a coach teaching at a different branch, and saved a clear time.')
  }),
  '18-6': extended(async (r) => {
    await maintenance(r)
    await maintenance(r)
    const p = await r.visit('/fees', 'student')
    await expect(p.getByText(`${sample.feeSchedule} (${academyDate(new Date()).slice(0, 7)})`, { exact: true })).toHaveCount(1)
    const notifications = button(p, 'Notifications')
    await expect(notifications).toBeInViewport()
    await notifications.click()
    await expect(p.getByRole('link', { name: new RegExp(`^${sample.reminderFee} is due `) })).toBeVisible()
    const notices = await p.request.get('/api/notifications', { headers, params: {
      'where[message][contains]': sample.reminderFee, depth: 0,
    } })
    verify(notices.ok() && (await notices.json()).totalDocs === 1, 'A repeated run created a duplicate or missing reminder.')
    return pass('Two maintenance runs produced one monthly charge and one in-app reminder for the sample due fee.')
  }),
  '18-7': extended(async (r) => {
    await maintenance(r)
    const student = await r.page('student')
    const { user } = await (await student.request.get('/api/users/me', { headers })).json()
    const guardian = await r.visit('/dashboard/guardian', 'guardian')
    const learner = guardian.getByRole('button', { name: user.name, exact: true })
    if (await learner.isVisible()) await learner.click()
    const report = guardian.locator('main section').filter({ hasText: academySamples.guardianNote })
    await expect(report.getByRole('heading', { name: 'Monthly reports' })).toBeVisible()
    const month = previousAcademyMonth(new Date()).month
    const monthly = report.getByText(new Date(month + '-01T00:00:00Z').toLocaleDateString('en-IN', {month:'long', year:'numeric',timeZone:'UTC'}), { exact: true }).locator('../..')
    await expect(monthly).toBeVisible()
    await expect(monthly.getByText('Rating 1412', { exact: true })).toBeVisible()
    await expect(monthly.getByText(/^1\s*Puzzles$/i)).toBeVisible()
    const other = await r.visit('/dashboard/guardian', 'free')
    await expect(other.getByRole('heading', { name: 'Monthly reports' })).toHaveCount(0)
    return pass('A period report appeared for the linked guardian and remained unavailable to the unlinked account.')
  }),
  '18-8': extended(async (r) => {
    const p = await r.visit('/fees', 'student')
    const row = p.getByRole('listitem').filter({ hasText: sample.academyFee })
    if (!(await row.getByText('paid', { exact: true }).count())) await expect(row.getByRole('button', { name: 'Pay fee' })).toBeVisible()
    if (!await signedCheckout(r, sample.academyFee)) return blocked('Set a disposable Stripe signing secret and test key.')
    await r.visit('/fees', 'student')
    await expect(row.getByText('paid', { exact: true })).toBeVisible()
    await expect(row.getByRole('button', { name: 'Pay fee' })).toHaveCount(0)
    return pass('A signed synthetic Stripe event marked the sample fee paid and hid its checkout button. Replaying the event left one payment row.')
  }),
  '18-9': extended(async (r) => {
    const [event] = await find<{ slug: string }>(r, 'tournaments', 'name', sample.tournament)
    verify(event, 'Sample tournament missing.')
    const p = await r.visit('/tournaments/' + event.slug, 'student')
    await expect(button(p, 'Register and pay')).toBeVisible()
    const other = await r.visit('/tournaments/' + event.slug)
    await expect(other.getByRole('status').filter({ hasText: 'All remaining tournament seats are held or registered.' })).toBeVisible()
    if (!await signedCheckout(r, sample.tournament)) return blocked('Set a disposable Stripe signing secret and test key.')
    const [checked] = await find<{ players?: object[]; checkoutHolds?: object[] }>(r, 'tournaments', 'name', sample.tournament)
    verify(checked.players?.length === 1 && !checked.checkoutHolds?.length, 'Payment did not convert the held seat into exactly one registration.')
    await p.reload()
    await expect(p.getByRole('status').filter({ hasText: 'You are registered for this tournament.' })).toBeVisible()
    return pass('The paid-entry control appeared. The signed synthetic event converted the held seat into a registration and gateway replay created no duplicate.')
  }),
  '18-10': extended(async (r) => {
    const verified = process.env.ACADEMY_VERIFIED_HOSTS?.split(',').some(host => host.trim() === sample.canonical)
    const branding = '/api/globals/academy-branding'
    const admin = await r.page('admin')
    const existing = await admin.request.get(branding, { headers })
    verify(existing.ok(), 'Could not load the original academy branding.')
    const original: string | null = (await existing.json()).canonicalHost ?? null
    const shouldEdit = verified && original !== sample.canonical
    try {
      if (shouldEdit) {
        await r.visit('/admin/globals/academy-branding', 'admin')
        await admin.locator('#field-canonicalHost').fill(sample.canonical)
        await admin.getByRole('button', { name: 'Save', exact: true }).click()
        await expect.poll(async () => (await (await admin.request.get(branding, { headers })).json()).canonicalHost)
          .toBe(sample.canonical)
      }

      const p = await r.visit('/guardian', 'guardian')
      const brand = p.getByRole('link', { name: sample.brand }).first()
      await expect(brand.locator('img')).toBeVisible()
      await expect(p.locator('main').getByText(new RegExp(`^${sample.brand} · Progress`))).toBeVisible()
      expect(await p.locator('#academy-brand-theme').textContent()).toContain('153.62')
      if (!verified) return partial('The logo, name and accent appeared. Configure the fixture canonical host to verify the page metadata.')
      await expect(p.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://' + sample.canonical)
      return pass('The configured academy logo, accent, and name appeared in the guardian portal. The canonical metadata matched the verified test hostname.')
    } finally {
      if (shouldEdit) {
        const restored = await admin.request.post(branding, { headers, data: { canonicalHost: original } })
        verify(restored.ok(), 'Could not restore the original academy hostname.')
        await expect.poll(async () => (await (await admin.request.get(branding, { headers })).json()).canonicalHost ?? null)
          .toBe(original)
      }
    }
  }),
  '18-11': extended(async (r) => {
    const origin = process.env.CLASSROOM_VIDEO_ORIGIN
    if (process.env.QA_LIVE_CLASSROOM !== '1' || !origin || new URL(origin).hostname.endsWith('.invalid')) {
      return blocked('Configure a disposable JWT-enabled Jitsi host and set QA_LIVE_CLASSROOM=1.')
    }
    const [room] = await find<{ id: string }>(r, 'classrooms', 'title', academySamples.classroom)
    verify(room, 'Sample classroom missing.')
    const frames: Frame[] = []
    for (const role of ['coach', 'student'] as const) {
      const page = await r.page(role)
      await page.context().grantPermissions(['camera', 'microphone'], { origin })
      await page.addInitScript(videoOrigin => {
        if (location.origin !== videoOrigin || typeof RTCPeerConnection !== 'function') return
        const connections = new Set<RTCPeerConnection>()
        const scope = window as Window & { qaClassroomConnections?: Set<RTCPeerConnection> }
        scope.qaClassroomConnections = connections
        const NativePeerConnection = RTCPeerConnection
        window.RTCPeerConnection = class extends NativePeerConnection {
          constructor(configuration?: RTCConfiguration) {
            super(configuration)
            connections.add(this)
          }
        }
      }, origin)
    }
    for (const role of ['coach', 'student'] as const) {
      const portal = role === 'coach' ? '/coach' : '/dashboard'
      const page = await r.visit(portal + '/classrooms/' + room.id, role)
      let stage = 'open the embedded room'
      try {
        await button(page, 'Join video here').click()
        const iframe = page.getByTitle('Classroom video call')
        const frame = await (await iframe.elementHandle())?.contentFrame()
        verify(frame, 'The video iframe did not load.')
        const join = frame.getByRole('button', { name: /^(Join meeting|Join)$/i })
        const microphone = frame.getByRole('button', { name: /^Unmute\b/i })
        const camera = frame.getByRole('button', { name: /^(Start camera|Start video|Turn on camera)\b/i })
        const leave = frame.getByRole('button', { name: /^Leave the meeting$/i })
        const bounds = await iframe.boundingBox()
        if (bounds) await iframe.hover({ position: { x: bounds.width / 2, y: bounds.height - 35 } })
        await expect(join.or(leave).first()).toBeVisible({ timeout: 45000 })
        stage = 'enable the test microphone and camera'
        const activeMic = frame.getByRole('button', { name: /^Mute\b/i })
        await expect(microphone.or(activeMic).first()).toBeVisible({ timeout: 30000 })
        if (await microphone.isVisible()) await microphone.click()
        if (await camera.isVisible()) await camera.click()
        stage = 'join the Jitsi call'
        if (await join.isVisible()) await join.click()
        await expect(join).toBeHidden({ timeout: 30000 })
        stage = 'enable media in the call'
        if (bounds) await iframe.hover({ position: { x: bounds.width / 2, y: bounds.height - 35 } })
        if (await microphone.isVisible()) await microphone.click()
        if (await camera.isVisible()) await camera.click()
        frames.push(frame)
      } catch {
        verify(false, 'The ' + role + ' could not ' + stage + '.')
      }
    }
    let media: Awaited<ReturnType<typeof mediaStats>>[] = []
    await expect.poll(async () => {
      media = await Promise.all(frames.map(mediaStats))
      return media.map(({ inbound }) => inbound)
    }, { timeout: 45000 }).toEqual([['audio', 'video'], ['audio', 'video']]).catch(() => {
      const describe = (stats: (typeof media)[number] | undefined) => stats
        ? 'received ' + (stats.inbound.join('/') || 'none') + ', sent ' + (stats.outbound.join('/') || 'none') +
          ', ICE ' + stats.ice
        : 'stats unavailable'
      verify(false, 'Both participants joined. Coach ' + describe(media[0]) + '; student ' + describe(media[1]) + '.')
    })
    for (const role of ['student', 'coach'] as const) {
      const page = await r.page(role)
      await button(page, 'Leave video').click()
      await expect(page.getByTitle('Classroom video call')).toHaveCount(0)
    }
    return pass('The enrolled coach and student joined the same embedded Jitsi room and each received the other participant’s WebRTC audio and decoded video. Both left via the academy controls.')
  }),
  '18-12': extended(async (r) => {
    const page = await r.visit('/dashboard/fees', 'student')
    const fee = page.getByRole('listitem').filter({ hasText: sample.academyFee })
    const paid = fee.getByText('paid', { exact: true })
    await expect(fee).toBeVisible()
    const result = await paid.isVisible() && r.fixtures.has('HOSTED_STRIPE')
      ? pass('The sandbox fee was already settled on a prior attempt.')
      : await sandboxCheckout(r, sample.academyFee, fee.getByRole('button', { name: 'Pay fee' }))
    if (result.outcome !== 'Pass') return result
    await r.visit('/dashboard/fees', 'student')
    await expect(paid).toBeVisible()
    if (r.id === '28-6') {
      const [payment] = await find<{ id: string; amount: number; currency: string; paymentId: string; status: string; orderId: string }>(
        r, 'payments', 'planName', sample.academyFee,
      )
      const [record] = await find<{ amount: number; currency: string; status: string }>(r, 'academy-fees', 'title', sample.academyFee)
      verify(payment?.paymentId && payment.status === 'successful' &&
        record?.status === 'paid' && record.amount === payment.amount && record.currency === payment.currency,
      'Admin payment, fee balance and receipt reference did not reconcile.')
      const key = process.env.STRIPE_SECRET_KEY
      if (!key?.startsWith('sk_test_')) return blocked('The Stripe test key is required to verify the provider settlement.')
      const provider = await new Stripe(key).checkout.sessions.retrieve(payment.orderId)
      verify(!provider.livemode && provider.payment_status === 'paid', 'Stripe did not confirm the sandbox fee payment.')
      await expect(fee.getByText(payment.paymentId, { exact: true })).toBeVisible()
      const ledger = await r.visit('/admin/collections/payments/' + payment.id, 'admin')
      await expect(ledger.locator('#field-paymentId')).toHaveValue(payment.paymentId)
      return pass('Stripe settled the fee once. The Student paid history and Admin ledger showed the same payment reference, and the amount and currency matched the saved fee.')
    }
    return pass(result.evidence + ' The student saw the fee marked paid.')
  }),
  '18-13': extended(async (r) => {
    const [event] = await find<{
      id: string
      slug: string
      checkoutHolds?: unknown[]
      players?: { userRef?: string }[]
    }>(r, 'tournaments', 'name', sample.tournament)
    verify(event, 'Sample tournament missing.')
    const page = await r.visit('/tournaments/' + event.slug, 'student')
    if (process.env.QA_HOSTED_STRIPE === '1' && r.fixtures.has('HOSTED_STRIPE')) {
      const account = await page.request.get('/api/users/me', { headers })
      verify(account.ok(), 'Could not read the signed-in buyer.')
      const buyer: string = (await account.json()).user.id
      const settled = (await find<{ buyer: string; state: string; sessionId?: string }>(
        r, 'academy-checkout-orders', 'target', event.id,
      )).filter((order) => order.buyer === buyer && order.state === 'paid')
      if (settled.length > 0) {
        const sessionId = settled[0]?.sessionId
        verify(settled.length === 1 && sessionId?.startsWith('cs_test_') &&
          event.players?.filter((player) => player.userRef === buyer).length === 1 && !event.checkoutHolds?.length,
        'The paid buyer must have exactly one settled sandbox order and one seat without a pending hold.')
        const ledger = await find<{ id: string; status: string }>(r, 'payments', 'orderId', sessionId!)
        verify(ledger.length === 1 && ledger[0]?.status === 'successful', 'The tournament payment did not reconcile once.')
        await page.reload({ waitUntil: 'domcontentloaded' })
        await expect(button(page, 'Register and pay')).toHaveCount(0)
        const admin = await r.visit('/admin/collections/payments/' + ledger[0]!.id, 'admin')
        await expect(admin.locator('#field-orderId')).toHaveValue(sessionId!)
        const guest = await r.visit('/tournaments/' + event.slug)
        await expect(guest.getByRole('heading', { name: sample.tournament })).toBeVisible()
        return pass('The hosted Stripe payment left one settled order, one Admin ledger entry and one entrant. The buyer could not pay for another seat after reload, and the public tournament page opened.')
      }
    }
    const result = await sandboxCheckout(r, sample.tournament, button(page, 'Register and pay'))
    if (result.outcome !== 'Pass') return result
    const [updated] = await find<{ checkoutHolds?: unknown[]; players?: unknown[] }>(r, 'tournaments', 'name', sample.tournament)
    verify(updated.players?.length === 1 && !updated.checkoutHolds?.length, 'The host payment did not settle the tournament seat.')
    return pass(result.evidence + ' The paid seat became one tournament registration.')
  }),
}
