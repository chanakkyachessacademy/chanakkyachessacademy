import { expect, test, type BrowserContext } from '@playwright/test'
import { localTestPersonas } from '../../src/lib/qa-personas'

const origin = 'http://localhost:3105'
const settingsPath = '/admin/whatsapp-fee-reminders'
const apiPath = '/api/academy/whatsapp-fees'

test.skip(process.env.WHATSAPP_DEMO_E2E !== '1', 'Run against pnpm demo:client with WHATSAPP_DEMO_E2E=1.')

async function session(context: BrowserContext, role: 'admin' | 'coach' | 'student') {
  const { email, password } = localTestPersonas.find(persona => persona.role === role)!
  const response = await context.request.post(`${origin}/api/users/login`, { headers: { Origin: origin }, data: { email, password } })
  expect(response.ok()).toBe(true)
}

test('admin can test, enable, search and reopen simulated reminders on desktop and mobile', async ({ context, page }) => {
  test.setTimeout(150_000)
  await session(context, 'admin')
  await page.goto(origin + settingsPath)
  await expect(page.getByRole('heading', { name: 'WhatsApp Fee Reminders' })).toBeVisible()
  await expect(page.getByText('Simulation mode. Messages stay in this demo.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Message preview' })).toBeVisible()
  const originalResponse = await context.request.get(origin + apiPath, { headers: { Origin: origin } })
  expect(originalResponse.ok()).toBe(true)
  const original = await originalResponse.json()
  const toggle = page.getByRole('switch', { name: 'Enable automatic reminders' })
  const feedback = page.getByRole('main').getByRole('status')
  try {
    await page.getByRole('button', { name: 'Check connection' }).click()
    await expect(feedback).toHaveText('Simulation is ready.')
    await page.getByRole('button', { name: 'Send test message' }).click()
    await expect(feedback).toHaveText('Test message simulated. No WhatsApp message was sent.')
    await expect(page.getByRole('row').filter({ hasText: 'Sample Student' }).first()).toContainText('Simulated')
    await expect(page.getByRole('row').filter({ hasText: 'Sample Student' }).first()).toContainText('•••• 0123')
    await toggle.check()
    await page.getByRole('button', { name: 'Save settings' }).click()
    await expect(feedback).toHaveText('Reminder settings saved.')
    await page.reload()
    await expect(toggle).toBeChecked()

    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('searchbox', { name: 'Search by student or fee' }).fill('No such reminder')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await expect(page.getByText('No reminders match this search.')).toBeVisible()
    await page.getByRole('searchbox', { name: 'Search by student or fee' }).fill('January academy fee')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await expect(page.getByRole('cell', { name: 'January academy fee' }).first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  } finally {
    const restore = await context.request.post(origin + apiPath, { headers: { Origin: origin }, data: { action: 'save', ...original.settings } })
    expect(restore.ok()).toBe(true)
  }
})

test('guest, student and coach cannot open Admin reminders or invoke the endpoints', async ({ browser }) => {
  test.setTimeout(150_000)
  for (const role of ['guest', 'student', 'coach'] as const) {
    const context = await browser.newContext()
    try {
      if (role !== 'guest') await session(context, role)
      const page = await context.newPage()
      await page.goto(origin + settingsPath)
      await expect(page).toHaveURL(url => url.pathname === ({ guest: '/admin/login', student: '/dashboard', coach: '/coach' })[role])
      expect((await context.request.get(origin + apiPath)).status()).toBe(403)
      expect((await context.request.post(origin + apiPath, { headers: { Origin: origin }, data: { action: 'test' } })).status()).toBe(403)
    } finally { await context.close() }
  }
})
