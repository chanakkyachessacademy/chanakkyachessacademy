// @vitest-environment node
import { createHmac, randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { POST as webhook } from '@/app/api/webhooks/whatsapp/route'
import { feeReminderSettings, runWhatsAppFeeReminders, sendFeeReminderTest } from '@/lib/academy/whatsapp-fees'
import { normalizeWhatsAppNumber } from '@/lib/academy/whatsapp-fee-format'
import { sendWhatsAppTemplate, whatsAppEnvironment } from '@/lib/academy/whatsapp-provider'

const disposable = /^mongodb:\/\/127\.0\.0\.1:27017\/chess_qa_whatsapp(?:_[a-z0-9]+)?$/.test(process.env.DATABASE_URL || '')
const phoneNumber = '+12025550144'

function fakeLiveEnv() {
  vi.stubEnv('QA_WHATSAPP_SIMULATION', '')
  vi.stubEnv('WHATSAPP_ACCESS_TOKEN', 'synthetic-token')
  vi.stubEnv('WHATSAPP_BUSINESS_ACCOUNT_ID', '1001')
  vi.stubEnv('WHATSAPP_PHONE_NUMBER_ID', '1002')
  vi.stubEnv('WHATSAPP_APP_SECRET', 'synthetic-signature-secret')
  vi.stubEnv('WHATSAPP_WEBHOOK_VERIFY_TOKEN', 'synthetic-verify-secret')
  vi.stubEnv('WHATSAPP_TEST_NUMBER', '+12025550123')
  return whatsAppEnvironment()!
}

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })

it('uses a country code and classifies rejection, acceptance and ambiguous transport outcomes', async () => {
  expect(normalizeWhatsAppNumber('2025550144')).toBeNull()
  expect(normalizeWhatsAppNumber('+1 (202) 555-0144')).toBe(phoneNumber)
  const env = fakeLiveEnv()
  const request = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ error: { code: 130429 } }, { status: 429, headers: { 'Retry-After': '2' } }))
    .mockResolvedValueOnce(Response.json({ messages: [{ id: 'wamid.test' }] }))
    .mockRejectedValueOnce(new Error('timeout'))
    .mockResolvedValueOnce(Response.json({ error: { code: 132000 } }, { status: 400 }))
  vi.stubGlobal('fetch', request)
  const send = () => sendWhatsAppTemplate(env, feeReminderSettings(null), phoneNumber, ['Sample fee'], 'sample-log')
  await expect(send()).resolves.toMatchObject({ status: 'failed', retryAfterMs: 2000 })
  await expect(send()).resolves.toMatchObject({ status: 'accepted', messageId: 'wamid.test' })
  await expect(send()).resolves.toMatchObject({ status: 'uncertain' })
  await expect(send()).resolves.toEqual({ status: 'failed', detail: 'Meta rejected the message (132000).', retryAfterMs: undefined })
  const [url, options] = request.mock.calls[0]
  expect(url).toMatch(/^https:\/\/graph\.facebook\.com\/v\d+\.\d+\/1002\/messages$/)
  expect(JSON.parse(String(options?.body))).toMatchObject({ to: '12025550144', biz_opaque_callback_data: 'sample-log', type: 'template' })
})

describe.runIf(disposable)('WhatsApp reminders on a disposable MongoDB database', () => {
  let payload: Payload
  let admin: { id: string; roles: 'admin'[]; collection: 'users' }

  beforeAll(async () => {
    payload = await getPayload({ config })
    const user = await payload.create({ collection: 'users', data: { name: 'Test Admin',
      email: `${randomUUID()}@example.test`, password: 'Testing@12345', roles: ['admin'] } })
    admin = { id: user.id, roles: ['admin'], collection: 'users' }
  }, 30_000)

  afterAll(async () => { await payload?.destroy() })

  async function student(name: string, number = phoneNumber) {
    const doc = await payload.create({ collection: 'users', data: { name, email: `${randomUUID()}@example.test`,
      password: 'Testing@12345', roles: ['user'] } })
    return payload.update({ collection: 'users', id: doc.id, user: admin, overrideAccess: false,
      data: { whatsappBilling: { number, optedIn: true, recipient: 'guardian', consentSource: 'written' } } })
  }

  async function fee(studentId: string, title: string, status: 'outstanding' | 'paid' | 'waived' = 'outstanding') {
    return payload.create({ collection: 'academy-fees', data: {
      student: studentId, title, dueOn: '2026-01-20', amount: 1500, currency: 'INR', status,
    } })
  }

  const jobDate = (day: number) => new Date(`2026-01-${day}T03:00:00Z`)

  it('sends the three stages once, checking consent, stage settings, and current fee status', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.stubEnv('QA_DISPOSABLE_DATA', '1')
    vi.stubEnv('QA_WHATSAPP_SIMULATION', '1')
    try {
      vi.setSystemTime(jobDate(17))
      const settings = feeReminderSettings({ enabled: true })
      await payload.updateGlobal({ slug: 'whatsapp-fee-settings', data: settings })
      const optedIn = await student('Eligible Student')
      expect(optedIn.whatsappBilling?.consentedAt).toBeTruthy()
      const withoutOptIn = await student('Number Changed')
      const changed = await payload.update({ collection: 'users', id: withoutOptIn.id, user: admin, overrideAccess: false,
        data: { whatsappBilling: { number: '+12025550143', optedIn: true } } })
      expect(changed.whatsappBilling).toMatchObject({ optedIn: false, consentedAt: null, consentSource: null })
      await expect(payload.update({ collection: 'users', id: withoutOptIn.id, user: admin, overrideAccess: false,
        data: { whatsappBilling: { number: '12345' } } })).rejects.toThrow()
      const due = await fee(optedIn.id, 'Outstanding fee')
      const laterPaid = await fee(optedIn.id, 'Pay before next reminder')
      const skip = await Promise.all([fee(optedIn.id, 'Already paid', 'paid'), fee(optedIn.id, 'Waived', 'waived'),
        fee(withoutOptIn.id, 'No consent')])
      await expect(runWhatsAppFeeReminders(payload, jobDate(17))).resolves.toMatchObject({ processed: 0 })
      expect(await sendFeeReminderTest(payload, whatsAppEnvironment()!, settings)).toBe('simulated')
      const concurrent = await Promise.all([runWhatsAppFeeReminders(payload, jobDate(17)), runWhatsAppFeeReminders(payload, jobDate(17))])
      expect(concurrent.reduce((sum, run) => sum + run.processed, 0)).toBe(2)
      await payload.update({ collection: 'academy-fees', id: laterPaid.id, data: { status: 'paid' } })
      vi.setSystemTime(jobDate(20))
      await expect(runWhatsAppFeeReminders(payload, jobDate(20))).resolves.toMatchObject({ processed: 1 })
      vi.setSystemTime(jobDate(23))
      await payload.updateGlobal({ slug: 'whatsapp-fee-settings', data: { afterDue: false } })
      await expect(runWhatsAppFeeReminders(payload, jobDate(23))).resolves.toMatchObject({ processed: 0 })
      await payload.updateGlobal({ slug: 'whatsapp-fee-settings', data: { afterDue: true } })
      await expect(runWhatsAppFeeReminders(payload, jobDate(23))).resolves.toMatchObject({ processed: 1 })
      const { docs } = await payload.find({ collection: 'whatsapp-fee-reminders', depth: 0,
        where: { fee: { in: [due.id, laterPaid.id, ...skip.map(record => record.id)] } } })
      expect(docs.filter(log => log.fee === due.id).map(log => log.stage).sort()).toEqual(['afterDue', 'beforeDue', 'onDue'])
      expect(docs.filter(log => log.fee === laterPaid.id)).toHaveLength(1)
      expect(docs).toHaveLength(4)
      expect(docs.every(log => log.status === 'simulated' && log.maskedNumber === '•••• 0144')).toBe(true)
      const self = { ...optedIn, collection: 'users' as const }
      const ownDoc = await payload.findByID({ collection: 'users', id: self.id, user: self, overrideAccess: false })
      expect(ownDoc.whatsappBilling).toBeUndefined()
      await payload.update({ collection: 'users', id: self.id, user: self, overrideAccess: false,
        data: { whatsappBilling: { number: '+12025550111', optedIn: false } } })
      const reloaded = await payload.findByID({ collection: 'users', id: self.id, user: admin, overrideAccess: false })
      expect(reloaded.whatsappBilling).toMatchObject({ optedIn: true, number: phoneNumber })
    } finally { vi.useRealTimers() }
  }, 30_000)

  it('honors signed STOP callbacks for a shared number and records test delivery without status regression', async () => {
    const env = fakeLiveEnv()
    const contactA = await student('Sibling One', '+12025550111')
    const contactB = await student('Sibling Two', '+12025550111')
    const unaffected = await student('Different Contact', '+12025550112')
    const fakeFetch = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ messages: [{ id: 'wamid.delivery.test' }] }))
    vi.stubGlobal('fetch', fakeFetch)
    const settings = feeReminderSettings(null)
    expect(await sendFeeReminderTest(payload, env, settings)).toBe('accepted')

    const signed = async (value: Record<string, unknown>, valid = true) => {
      const body = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: '1001', changes: [{ field: 'messages',
        value: { metadata: { phone_number_id: '1002' }, ...value } }] }] })
      const signature = createHmac('sha256', 'synthetic-signature-secret').update(body).digest('hex')
      return webhook(new Request('https://academy.example.test/api/webhooks/whatsapp', { method: 'POST', body,
        headers: { 'X-Hub-Signature-256': 'sha256=' + (valid ? signature : 'invalid') } }))
    }
    const stop = { messages: [{ from: '12025550111', type: 'text', text: { body: 'stop' }, timestamp: String(Math.ceil(Date.now() / 1000)) }] }
    expect((await signed(stop, false)).status).toBe(403)
    expect((await signed(stop)).status).toBe(200)
    for (const doc of [contactA, contactB, unaffected]) {
      const retrieved = await payload.findByID({ collection: 'users', id: doc.id })
      expect(retrieved.whatsappBilling?.optedIn).toBe(doc.id === unaffected.id)
    }
    await signed({ statuses: [{ id: 'wamid.delivery.test', status: 'delivered' }, { id: 'wamid.delivery.test', status: 'sent' }] })
    const { docs } = await payload.find({ collection: 'whatsapp-fee-reminders', where: { providerMessageId: { equals: 'wamid.delivery.test' } } })
    expect(docs[0]?.status).toBe('delivered')
  }, 30_000)

  it('retries explicit throttling twice and leaves an ambiguous attempt for review', async () => {
    const env = fakeLiveEnv()
    const request = vi.fn<typeof fetch>()
      .mockImplementationOnce(async () => Response.json({ error: { code: 130429 } }, { status: 429 }))
      .mockImplementationOnce(async () => Response.json({ error: { code: 130429 } }, { status: 429 }))
      .mockResolvedValueOnce(Response.json({ messages: [{ id: 'wamid.after-retry' }] }))
      .mockRejectedValueOnce(new Error('timeout'))
    vi.stubGlobal('fetch', request)
    const settings = feeReminderSettings(null)
    expect(await sendFeeReminderTest(payload, env, settings)).toBe('accepted')
    expect(await sendFeeReminderTest(payload, env, settings)).toBe('uncertain')
    expect(request).toHaveBeenCalledTimes(4)
    const history = await payload.find({ collection: 'whatsapp-fee-reminders', where: {
      or: [{ providerMessageId: { equals: 'wamid.after-retry' } }, { status: { equals: 'uncertain' } }],
    } })
    expect(history.docs).toEqual(expect.arrayContaining([
      expect.objectContaining({ status: 'accepted', attempts: 3 }),
      expect.objectContaining({ status: 'uncertain', attempts: 1 }),
    ]))
  }, 15_000)
})
