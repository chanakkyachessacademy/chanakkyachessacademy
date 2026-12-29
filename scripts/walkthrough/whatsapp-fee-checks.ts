import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'
import { expect } from '@playwright/test'
import { base, blocked, button, pass, verify, type Check } from './context'

const path = '/admin/whatsapp-fee-reminders'
const api = '/api/academy/whatsapp-fees'
const headers = { Origin: base }
const runCommand = promisify(execFile)

export const whatsappFeeChecks: Record<string, Check> = {
  '31-12': async (run) => {
    if (!run.fixtures.has('CLIENT_DEMO')) return blocked('Run the client demo with pnpm demo:client.')
    const page = await run.visit(path, 'admin')
    await expect(page.getByText('Simulation mode. Messages stay in this demo.')).toBeVisible()
    const response = await page.request.get(api, { headers })
    verify(response.ok(), 'Could not read the original reminder settings.')
    const { settings } = await response.json()
    const template = page.getByRole('textbox', { name: 'Template name', exact: true })
    const enabled = page.getByRole('switch', { name: 'Enable automatic reminders' })
    const overdue = page.getByRole('checkbox', { name: '3 days overdue', exact: true })
    const main = page.getByRole('heading', { name: 'WhatsApp Fee Reminders' }).locator('../..')
    try {
      await template.fill(`qa_fee_reminder_${randomBytes(4).toString('hex')}`)
      await enabled.check()
      await button(page, 'Save settings').click()
      await expect(main.getByRole('alert')).toHaveText('Verify delivery of a test message with this template before enabling reminders.')
      await overdue.uncheck()
      await enabled.uncheck()
      await button(page, 'Save settings').click()
      await expect(main.getByRole('status')).toHaveText('Reminder settings saved.')
      await page.reload()
      await expect(main.getByText(/Automatic reminders are off/)).toBeVisible()
      await expect(overdue).not.toBeChecked()
      return pass('An untested template could not be enabled. The saved off switch and disabled overdue stage persisted after reload.')
    } finally {
      const restored = await page.request.post(api, { headers, data: { action: 'save', ...settings } })
      verify(restored.ok(), 'Could not restore the original reminder settings.')
    }
  },
  '31-13': async (run) => {
    if (!run.fixtures.has('CLIENT_DEMO')) return blocked('Run the client demo with pnpm demo:client.')
    const admin = await run.page('admin')
    const created = await admin.request.post('/api/users', { headers, data: {
      name: 'WhatsApp billing test learner', email: `qa-wa-${randomBytes(6).toString('hex')}@example.test`,
      password: randomBytes(20).toString('hex'), roles: ['user'],
    } })
    verify(created.ok(), 'Could not create the disposable learner.')
    const { doc } = await created.json()
    verify(doc?.id, 'The disposable learner ID was missing.')
    const userApi = `/api/users/${doc.id}`
    try {
      const contact = { number: '+12025550144', recipient: 'guardian', optedIn: true, consentSource: 'written' }
      const record = await admin.request.patch(userApi, { headers, data: { whatsappBilling: contact } })
      verify(record.ok(), 'Could not record guardian consent.')
      verify((await record.json()).doc?.whatsappBilling?.consentedAt, 'Saving consent did not record its date.')
      const page = await run.visit(`/admin/collections/users/${doc.id}`, 'admin')
      const number = page.getByRole('textbox', { name: 'WhatsApp number with country code' })
      await expect(number).toHaveValue(contact.number)
      await expect(page.getByText('Parent or guardian', { exact: true })).toBeVisible()
      await number.fill('+12025550143')
      await button(page, 'Save').click()
      await expect.poll(async () => {
        const current = await page.request.get(userApi, { headers })
        return (await current.json()).whatsappBilling
      }).toMatchObject({ number: '+12025550143', optedIn: false, consentedAt: null })
      return pass('The admin form showed the guardian contact. Saving a replacement number cleared opt-in and its timestamp. The disposable learner was removed.')
    } finally {
      verify((await admin.request.delete(userApi, { headers })).ok(), 'Could not remove the disposable learner.')
    }
  },
  '31-14': async (run) => {
    for (const [role, destination] of [['guest', '/admin/login'], ['student', '/dashboard'], ['coach', '/coach']] as const) {
      const page = await run.visit(path, role)
      await expect(page).toHaveURL(url => url.pathname === destination, { timeout: 20000 })
      verify((await page.request.get(api, { headers })).status() === 403, `${role} could read the reminder settings or history.`)
      const test = await page.request.post(api, { headers, data: { action: 'test' } })
      verify(test.status() === 403, `${role} could make a test send.`)
    }
    return pass('Guest, Student and Coach were redirected away from the Admin page. Their direct settings reads and test sends all returned HTTP 403.')
  },
  '31-15': async (run) => {
    if (!run.fixtures.has('CLIENT_DEMO')) return blocked('Run the client demo with pnpm demo:client and local MongoDB.')
    const page = await run.visit(path, 'admin')
    await expect(page.getByText('Simulation mode. Messages stay in this demo.')).toBeVisible()
    const require = createRequire(import.meta.url)
    const vitest = join(dirname(require.resolve('vitest/package.json')), 'vitest.mjs')
    const { stdout } = await runCommand(process.execPath, [vitest, 'run', '--config', 'vitest.config.mts',
      'tests/int/whatsapp-fees.int.spec.ts', '--reporter=dot'], {
      timeout: 90_000, env: { ...process.env, FORCE_COLOR: '0', QA_CLIENT_DEMO: '', QA_WHATSAPP_SIMULATION: '',
        DATABASE_URL: `mongodb://127.0.0.1:27017/chess_qa_whatsapp_${randomBytes(6).toString('hex')}`,
        PAYLOAD_SECRET: randomBytes(32).toString('hex') },
    })
    verify(/\b4 passed\b/.test(stdout), 'Expected all four isolated WhatsApp integration checks to run and pass.')
    return pass('The Admin screen showed simulation mode. Four local integration checks verified reminder dates, paid and waived fees, concurrent runs, signed STOP, delivery updates, retry limits and uncertain sends.')
  },
}
