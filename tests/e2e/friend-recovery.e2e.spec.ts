import { test, expect, type Page, type Browser } from '@playwright/test'
import { isIPv4 } from 'node:net'
import { Chess } from 'chess.js'

// Run the probe inside each browser. Node requests would both leave this machine.
async function networkPrefix(page: Page) {
  const response = await page.goto('https://api.ipify.org/', { timeout: 20000 })
  const address = (await page.locator('body').innerText()).trim()
  if (!response?.ok() || !isIPv4(address)) throw Error('Cannot verify browser network')
  return address.split('.').slice(0, 3).join('.')
}

let remote: Browser | undefined
test.afterEach(async () => {
  await remote?.close()
  remote = undefined
})

for (const mode of ['TURN', 'WebRTC', 'server'])
  test(
    'both players keep the position after refresh and control transfers - ' + mode,
    async ({ browser, playwright }) => {
      const serverOnly = mode === 'server'
      const relayOnly = mode === 'TURN'
      const production = process.env.QA_PRODUCTION_TURN === '1'
      test.skip(
        !production && relayOnly && !process.env.CHESS_TURN_URLS,
        'Requires a configured TURN relay',
      )
      test.setTimeout(240000)
      const origin = production
        ? 'https://www.chanakkyachessacademy.in'
        : process.env.QA_TARGET_ORIGIN || 'http://localhost:3000'
      if (production) {
        const endpoint = process.env.QA_REMOTE_PLAYWRIGHT_WS
        if (!endpoint?.startsWith('wss://'))
          throw Error('A secure remote Chromium endpoint is required')
        remote = await playwright.chromium.connect(endpoint, { timeout: 30000 })
      } else test.skip(!/^http:\/\/(localhost|127\.0\.0\.1):/.test(origin))
      const white = await (await browser.newContext()).newPage(),
        black = await (await (remote ?? browser).newContext()).newPage()
      if (production) {
        const [a, b] = await Promise.all([networkPrefix(white), networkPrefix(black)])
        if (a === b) throw Error('Both browsers use the same public IPv4 network')
      }
      if (relayOnly)
        for (const page of [white, black]) {
          await page.context().addInitScript(() => {
            const Native = window.RTCPeerConnection
            window.RTCPeerConnection = class extends Native {
              constructor(config?: RTCConfiguration) {
                super({ ...config, iceTransportPolicy: 'relay' })
                Object.assign(window, { chessPeer: this })
              }
            }
          })
        }
      if (serverOnly)
        for (const page of [white, black])
          await page.context().addInitScript(() => {
            Object.defineProperty(window, 'RTCPeerConnection', { value: undefined })
          })
      function observe(p: Page, label: string) {
        p.on('pageerror', (e) => console.log('page error', label, e.stack?.slice(0, 400)))
        p.on('response', async (res) => {
          if (!process.env.DEBUG_RECOVERY || !res.url().endsWith('/signal')) return
          const { action } = res.request().postDataJSON()
          const state = await res.json().catch(() => ({}))
          console.log(
            label,
            action,
            res.status(),
            state.other?.slice(0, 6),
            !!state.sdp,
            state.active,
          )
        })
      }
      observe(white, 'white')
      observe(black, 'black')
      const created = await white.request.post(origin + '/api/play/create', {
        data: { hostColor: 'white', timeControl: '10+0' },
        timeout: 90000,
      })
      expect(created.ok(), await created.text()).toBe(true)
      const url = origin + '/play/' + (await created.json()).roomId
      const host = url + '?host=true'
      const board = new Chess()
      async function check(page: Page) {
        await expect(
          page.getByText(serverOnly ? /Playing via server/ : /^Opponent Connected$/),
        ).toBeVisible({
          timeout: 75000,
        })
        if (relayOnly) {
          await expect
            .poll(
              () =>
                page.evaluate(async () => {
                  const pc = (window as Window & { chessPeer?: RTCPeerConnection }).chessPeer
                  if (!pc) return []
                  const stats = await pc.getStats()
                  const candidates: string[] = []
                  stats.forEach((item) => {
                    if (item.type !== 'transport' || !item.selectedCandidatePairId) return
                    const pair = stats.get(item.selectedCandidatePairId)
                    candidates.push(
                      stats.get(pair.localCandidateId).candidateType,
                      stats.get(pair.remoteCandidateId).candidateType,
                    )
                  })
                  return candidates
                }),
              { timeout: 15000 },
            )
            .toEqual(['relay', 'relay'])
        }
        await expect(page.getByTestId('chessboard')).toHaveAttribute('data-position', board.fen(), {
          timeout: 15000,
        })
        await expect(page.getByText(/waiting for opponent/i)).toHaveCount(0)
      }
      async function move(page: Page, from: string, to: string) {
        await page
          .locator('[data-square="' + from + '"]')
          .first()
          .click()
        await page
          .locator('[data-square="' + to + '"]')
          .first()
          .click()
        board.move({ from, to })
        await Promise.all([check(white), check(black)])
      }
      await white.goto(host, { waitUntil: 'domcontentloaded', timeout: 90000 })
      await black.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
      await Promise.all([check(white), check(black)])
      await move(white, 'e2', 'e4')
      for (const shortcut of ['F5', 'Control+r', 'Control+Shift+r', 'Meta+r']) {
        await white.evaluate(() => {
          delete document.body.dataset.refreshBlocked
          window.addEventListener('keydown', function inspect(event) {
            if (['Control', 'Shift', 'Meta'].includes(event.key)) return
            window.removeEventListener('keydown', inspect)
            document.body.dataset.refreshBlocked = String(event.defaultPrevented)
          })
        })
        await white.keyboard.press(shortcut)
        await expect(white.locator('body')).toHaveAttribute('data-refresh-blocked', 'true')
      }
      const warning = white.waitForEvent('dialog', { timeout: 10000 })
      const cancelReload = white.evaluate(() => location.reload())
      const dialog = await warning
      expect(dialog.type()).toBe('beforeunload')
      await dialog.dismiss()
      await cancelReload
      await check(white)
      await black.reload()
      await Promise.all([check(black), check(white)])
      await move(black, 'c7', 'c5')
      await Promise.all(
        [white, black].map(async (page) => {
          page.once('dialog', (d) => d.accept())
          await page.reload()
        }),
      )
      await Promise.all([check(white), check(black)])
      await move(white, 'g1', 'f3')
      await move(black, 'b8', 'c6')
      const replacement = await white.context().newPage()
      observe(replacement, 'replacement')
      await replacement.goto(url)
      await check(replacement)
      await expect(white.getByText('Game resumed on another device')).toBeVisible({
        timeout: 12000,
      })
      await check(black)
      replacement.once('dialog', (dialog) => dialog.accept())
      const saved = replacement.waitForResponse((r) => r.url().endsWith('/sync'))
      await replacement
        .getByRole('button', { name: /Resign/ })
        .first()
        .click()
      expect((await saved).ok()).toBeTruthy()
      // Wait for the peer's automatic finish navigation before checking persistence.
      await expect(black.getByText(/Resignation.*BLACK Wins/i)).toBeVisible({ timeout: 30000 })
      await black.reload()
      await expect(black.getByText(/Resignation.*BLACK Wins/i)).toBeVisible()
      await white.context().close()
      await black.context().close()
    },
  )
