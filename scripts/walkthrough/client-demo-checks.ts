import { expect } from '@playwright/test'
import { Chess } from 'chess.js'
import type { Page } from 'playwright'
import { base, blocked, button, pass, verify, type Check } from './context'
import { whatsappFeeChecks } from './whatsapp-fee-checks'

const headers = { Origin: base }
const samplePgn = '1. e4 e5 2. Nf3 Nc6 *'
const board = (page: Page) => page.getByTestId('chessboard').first()

export const clientDemoChecks: Record<string, Check> = {
  ...whatsappFeeChecks,
  '31-2': async (run) => {
    const page = await run.visit('/fen-converter')
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base })
    const input = page.getByLabel('Game notation (PGN)')
    const initial = await board(page).getAttribute('data-position')
    await input.fill('1. e5')
    await button(page, 'Load PGN').click()
    await expect(page.getByRole('alert').filter({ hasText: 'Invalid PGN' })).toBeVisible()
    verify(initial, 'The studio board did not expose a position.')
    await expect(board(page)).toHaveAttribute('data-position', initial)
    const game = new Chess()
    game.loadPgn(samplePgn)
    await input.fill(samplePgn)
    await button(page, 'Load PGN').click()
    await expect(board(page)).toHaveAttribute('data-position', game.fen())
    await expect(page.getByText('Invalid PGN', { exact: true })).toHaveCount(0)
    await button(page, 'Copy FEN').click()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(game.fen())
    for (const [name, segment] of [['Lichess Analysis', 'analysis'], ['Lichess Editor', 'editor']]) {
      await expect(page.getByRole('link', { name })).toHaveAttribute('href', `https://lichess.org/${segment}/${game.fen().replace(/ /g, '_')}`)
    }
    return pass('Malformed PGN left the board unchanged. The valid PGN loaded its final position, matched the copied FEN, and populated both Lichess links.')
  },
  '31-3': async (run) => {
    const page = await run.visit('/games')
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base })
    await page.locator('main a[href^="/games/"]').filter({ visible: true }).and(page.locator('a[href^="/games/"]:not([href="/games/external"])')).first().click()
    await button(page, 'Next move').click()
    const displayedFen = await board(page).getAttribute('data-position')
    verify(displayedFen, 'The game position did not render after advancing a move.')
    await button(page, 'Copy FEN').click()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(displayedFen)
    await button(page, 'Copy PGN').click()
    await expect(button(page, 'PGN Copied!')).toBeVisible()
    const fullGame = new Chess()
    fullGame.loadPgn(await page.evaluate(() => navigator.clipboard.readText()))
    const gameId = new URL(page.url()).pathname.split('/').at(-1)
    const gameResponse = await page.request.get('/api/games/' + gameId)
    verify(gameResponse.ok(), 'Could not read the public source game.')
    const published = new Chess()
    published.loadPgn((await gameResponse.json()).pgn)
    verify(fullGame.history().length > 0 && fullGame.history().join(' ') === published.history().join(' '),
      'The copied PGN did not match the full published game.')
    return pass('After stepping a move, Copy FEN returned the displayed position and Copy PGN returned a playable full game.')
  },
  '31-4': async (run) => {
    if (!run.fixtures.has('DISPOSABLE_DATA')) return blocked('Use a disposable free account to test removing saved profiles.')
    const page = await run.visit('/games/external', 'free')
    const provider = page.getByLabel('Provider')
    const username = page.getByLabel('Public username')
    for (const choice of ['chess-com', 'lichess']) {
      await provider.selectOption(choice)
      if (await username.inputValue()) return blocked('Use a free fixture account without saved external profiles.')
    }
    try {
      for (const [id, handle] of [['chess-com', 'hikaru'], ['lichess', 'drnykterstein']]) {
        await provider.selectOption(id)
        await username.fill(handle)
        await button(page, 'Save profile').click()
        await expect(page.getByText('Profile saved.', { exact: true })).toBeVisible()
      }
      await provider.selectOption('chess-com')
      await button(page, 'Remove saved profile').click()
      await expect(page.getByText('Saved profile removed.', { exact: true })).toBeVisible()
      await page.reload()
      await provider.selectOption('chess-com')
      await expect(username).toHaveValue('')
      await expect(button(page, 'Saved game history')).toHaveCount(0)
      await provider.selectOption('lichess')
      await expect(username).toHaveValue('drnykterstein')
      await expect(button(page, 'Saved game history')).toBeVisible()
      return pass('Removing the Chess.com profile stayed removed after reload. Lichess and its history control remained available.')
    } finally {
      for (const choice of ['chess-com', 'lichess']) {
        await provider.selectOption(choice)
        const remove = button(page, 'Remove saved profile')
        if (await remove.count()) {
          await remove.click()
          await expect(remove).toHaveCount(0)
        }
      }
    }
  },
  '31-5': async (run) => {
    const page = await run.visit('/plans', 'free')
    const settings = await page.request.get('/routes/payment-settings')
    const rates = (await settings.json()).perClassRates
    verify(rates, 'The class rates were unavailable.')
    await button(page, 'Pay-Per-Class Sessions').click()
    for (const [action, name, amount] of [
      ['Book 1 Class', 'Single 1-on-1 Class', rates.single],
      ['Book 5-Class Pack', '5-Class Coaching Pack', rates.pack5],
      ['Book 10-Class Pack', '10-Class Master Pack', rates.pack10],
    ] as const) {
      await button(page, action).click()
      const dialog = page.getByRole('dialog')
      await expect(dialog.getByRole('heading', { name })).toBeVisible()
      await expect(dialog.getByText('₹' + amount, { exact: true }).first()).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }
    return pass('The single class, five-class pack and ten-class pack each opened the matching checkout summary with the configured price. No checkout was submitted.')
  },
  '31-6': async (run) => {
    if (!run.fixtures.has('DISPOSABLE_DATA')) return blocked('Use a disposable academy for the manual bank transfer check.')
    const page = await run.visit('/plans', 'free')
    const before = (await (await page.request.get('/api/users/me', { headers })).json()).user
    verify(before, 'The student session was unavailable before starting the transfer.')
    const settings = await (await page.request.get('/routes/payment-settings')).json()
    if (!settings.enableBankTransfer) return blocked('Enable the bank transfer option on the demo academy.')
    await page.evaluate(() => {
      window.open = (url) => {
        document.documentElement.dataset.testHandoff = String(url)
        return null
      }
    })
    await button(page, 'Monthly Billing').click()
    await button(page, 'Enroll in Intermediate').click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Payment region').selectOption('india')
    await dialog.getByRole('button', { name: /Bank \/ UPI/ }).click()
    const submitted = page.waitForResponse(response => response.url().endsWith('/routes/record-bank-transfer') && response.request().method() === 'POST')
    await dialog.getByRole('button', { name: 'Confirm & Send Message on WhatsApp' }).click()
    const response = await submitted
    verify(response.ok(), `Pending transfer request returned HTTP ${response.status()}.`)
    const { refId, paymentId } = await response.json()
    const admin = await run.page('admin')
    const record = '/api/payments/' + paymentId
    try {
      await expect(page.locator('html')).toHaveAttribute('data-test-handoff', /^https:\/\/wa\.me\//)
      const handoff = new URL((await page.locator('html').getAttribute('data-test-handoff'))!)
      verify(handoff.searchParams.get('text')?.includes(refId), 'The WhatsApp draft omitted its payment reference.')
      const ledger = await admin.request.get(record, { headers })
      verify(ledger.ok(), `Admin could not read the demo transfer. HTTP ${ledger.status()}.`)
      const entry = await ledger.json()
      verify(entry.orderId === refId && entry.status === 'pending' && entry.gateway === 'bank_transfer' && entry.amount === 199,
        `The payment ledger did not match the transfer. Reference matched ${entry.orderId === refId}, status ${entry.status}, gateway ${entry.gateway}, amount ${entry.amount}.`)
      const after = (await (await page.request.get('/api/users/me', { headers })).json()).user
      verify(after, 'The student session was unavailable after closing the transfer.')
      verify(after.plan === before.plan && after.isPremium === before.isPremium &&
        after.subscriptionExpiresAt === before.subscriptionExpiresAt, 'The pending transfer changed the membership.')
      return pass('A pending ₹199 transfer matched the reference in the WhatsApp draft. Membership did not change. The browser captured the external handoff locally.')
    } finally {
      verify((await admin.request.delete(record, { headers })).ok(), 'Could not remove the disposable pending transfer.')
    }
  },
  '31-7': async (run) => {
    if (!run.fixtures.has('CLIENT_DEMO')) return blocked('Start the seeded client demo with pnpm demo:client.')
    const admin = await run.page('admin')
    const counts: string[] = []
    for (const [route, collection, minimum] of [
      ['/courses', 'courses', 3], ['/video-classes', 'video-classes', 6], ['/games', 'games', 10],
      ['/tournaments', 'tournaments', 3], ['/posts', 'posts', 3], ['/achievements', 'achievements', 4],
    ] as const) {
      const response = await admin.request.get(`/api/${collection}?limit=1&depth=0`)
      verify(response.ok(), `Could not load demo collection ${collection}.`)
      const { totalDocs } = await response.json()
      verify(totalDocs >= minimum, `${collection} contained only ${totalDocs} demo records.`)
      const guest = await run.visit(route)
      await expect(guest.getByRole('heading', { level: 1 }).first()).toBeVisible()
      counts.push(`${collection} ${totalDocs}`)
    }
    const guest = await run.visit('/video-classes')
    await guest.getByPlaceholder('What would you like to learn today?').fill('Board setup')
    await guest.getByRole('link', { name: /Board setup · Playback demo/ }).first().click()
    const video = guest.locator('video')
    await expect(video).toBeVisible({ timeout: 20_000 })
    await video.evaluate(async el => {
      const player = el as HTMLVideoElement
      player.muted = true
      await player.play()
    })
    await expect.poll(() => video.evaluate(el => (el as HTMLVideoElement).currentTime)).toBeGreaterThan(0.2)
    const event = await run.visit('/tournaments/riverside-junior-rapid', 'student')
    await expect(event.getByRole('heading', { name: 'Riverside Junior Rapid' })).toBeVisible()
    await expect(button(event, 'Register for free')).toBeVisible()
    return pass('All six demo catalogs opened signed out, the free sample video played, and Student saw free tournament registration. Collection totals were ' + counts.join(', ') + '.')
  },
  '31-8': async (run) => {
    if (!run.fixtures.has('CLIENT_DEMO')) return blocked('Start the seeded client demo and configure the demo Guardian login.')
    const coach = await run.visit('/coach/students', 'coach')
    await coach.getByRole('textbox', { name: 'Search student roster' }).fill('student@yourchessacademy.com')
    await expect(coach.getByText('student@yourchessacademy.com', { exact: true }).filter({ visible: true })).toBeVisible({ timeout: 15_000 })
    await run.visit('/coach/exhibitions', 'coach')
    await expect(coach.getByText('Riverside Coach Challenge', { exact: true }).first()).toBeVisible()
    const classes = await run.visit('/dashboard/classrooms', 'student')
    await expect(classes.getByText('Forks and double attacks', { exact: true }).first()).toBeVisible()
    const quizzes = await run.visit('/dashboard/quizzes', 'student')
    await expect(quizzes.getByText('Forks and double attacks quiz', { exact: true }).first()).toBeVisible()
    const fees = await run.visit('/dashboard/fees', 'student')
    await expect(fees.getByText('Saturday Tactics Club academy fee')).toBeVisible()
    const guardian = await run.visit('/dashboard/guardian', 'guardian')
    const aarav = guardian.getByRole('button', { name: 'Aarav Mehta', exact: true })
    if (await aarav.isVisible()) await aarav.click()
    await expect(guardian.getByRole('heading', { name: 'Aarav Mehta', exact: true })).toBeVisible()
    await expect(guardian.getByText(/Aarav is spotting forks consistently/)).toBeVisible()
    const admin = await run.visit('/admin/collections/branches', 'admin')
    await expect(admin.getByText('Riverside Chess Centre', { exact: true }).first()).toBeVisible()
    return pass('Coach, Student, Guardian and Admin opened the connected roster, exhibition, classroom, quiz, fee, guardian note and branch.')
  },
  '31-10': async (run) => {
    const page = await run.visit('/puzzles')
    await button(page, 'Mute board sound effects').filter({ visible: true }).first().click()
    await expect(button(page, 'Enable board sound effects').filter({ visible: true }).first()).toBeVisible()
    await run.visit('/fen-converter')
    await expect(button(page, 'Enable board sound effects').filter({ visible: true }).first()).toBeVisible()
    await page.reload()
    await expect(button(page, 'Enable board sound effects').filter({ visible: true }).first()).toBeVisible()
    await button(page, 'Enable board sound effects').filter({ visible: true }).first().click()
    await run.visit('/puzzles')
    await expect(button(page, 'Mute board sound effects').filter({ visible: true }).first()).toBeVisible()
    return pass('Muted board sound persisted from Puzzles to FEN Studio and through reload. Enabling sound in FEN Studio restored it in Puzzles.')
  },
  '31-11': async (run) => {
    if (!run.fixtures.has('CLIENT_DEMO')) return blocked('Run the client demo with pnpm demo:client.')
    const page = await run.visit('/admin/whatsapp-fee-reminders', 'admin')
    await expect(page.getByText('Simulation mode. Messages stay in this demo.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Message preview' })).toBeVisible()
    for (const name of ['3 days before', 'On the due date', '3 days overdue']) {
      await expect(page.getByRole('checkbox', { name, exact: true })).toBeVisible()
    }
    const feedback = page.locator('[aria-live="polite"]').getByRole('status')
    await button(page, 'Check connection').click()
    await expect(feedback).toHaveText('Simulation is ready.')
    await button(page, 'Send test message').click()
    await expect(feedback).toHaveText('Test message simulated. No WhatsApp message was sent.')
    await page.getByRole('searchbox', { name: 'Search by student or fee' }).fill('Saturday Tactics Club academy fee')
    await button(page, 'Search').click()
    const row = page.getByRole('row').filter({ hasText: 'Saturday Tactics Club academy fee' }).first()
    await expect(row).toContainText('Simulated')
    await expect(row).toContainText(/•••• \d{4}/)
    return pass('Admin previewed the template and three stages, ran a test, and found a masked Simulated result in delivery history.')
  },
}
