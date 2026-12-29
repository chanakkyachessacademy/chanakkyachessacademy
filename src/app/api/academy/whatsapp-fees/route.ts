import { getPayload, type Where } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'
import { feeReminderSettings, sendFeeReminderTest, verifiedWhatsAppTest } from '@/lib/academy/whatsapp-fees'
import { maskWhatsAppNumber } from '@/lib/academy/whatsapp-fee-format'
import { checkWhatsAppConnection, whatsAppEnvironment } from '@/lib/academy/whatsapp-provider'

function json(data: object, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

async function adminSession() {
  const user = await getCurrentUser()
  return user && getPortal(user) === 'admin' ? { ...user, collection: 'users' as const } : null
}

export async function GET(request: Request) {
  const user = await adminSession()
  if (!user) return json({ message: 'Admin access required.' }, 403)
  const payload = await getPayload({ config })
  const search = new URL(request.url).searchParams
  const term = search.get('q')?.trim().slice(0, 100)
  const page = Number(search.get('page')) || 1
  const where: Where | undefined = term ? { or: [{ studentName: { contains: term } }, { feeTitle: { contains: term } }] } : undefined
  const options = { user, overrideAccess: false, depth: 0 } as const
  const [global, history] = await Promise.all([
    payload.findGlobal({ ...options, slug: 'whatsapp-fee-settings' }),
    payload.find({ ...options, collection: 'whatsapp-fee-reminders', where, page: Math.min(1000, Math.max(1, Math.floor(page))),
      limit: 15, sort: '-createdAt', select: { studentName: true, feeTitle: true, maskedNumber: true,
        stage: true, status: true, detail: true, mode: true, scheduledFor: true } }),
  ])
  const settings = feeReminderSettings(global)
  const env = whatsAppEnvironment()
  return json({ settings, history: { docs: history.docs, page: history.page, totalPages: history.totalPages },
    mode: env?.mode ?? 'unconfigured', staffNumber: env?.staffNumber ? maskWhatsAppNumber(env.staffNumber) : null,
    testVerified: env ? await verifiedWhatsAppTest(payload, env, settings) : false })
}

export async function POST(request: Request) {
  const user = await adminSession()
  if (request.headers.get('origin') !== new URL(request.url).origin || !user) return json({ message: 'Admin access required.' }, 403)
  const input = await request.json().catch(() => null)
  if (!input || typeof input !== 'object') return json({ message: 'Invalid request.' }, 400)
  const payload = await getPayload({ config })
  const options = { user, overrideAccess: false, depth: 0 } as const
  const saved = feeReminderSettings(await payload.findGlobal({ ...options, slug: 'whatsapp-fee-settings' }))
  const env = whatsAppEnvironment()

  if (input.action === 'save') {
    if (typeof input.templateName !== 'string' || !/^[a-z0-9_]{1,100}$/.test(input.templateName) ||
        typeof input.templateLanguage !== 'string' || !/^[a-z]{2,3}(?:_[A-Z]{2,3})?$/.test(input.templateLanguage) ||
        [input.enabled, input.beforeDue, input.onDue, input.afterDue].some(value => typeof value !== 'boolean')) {
      return json({ message: 'Enter a valid template name and language code, such as academy_fee_reminder and en.' }, 400)
    }
    const { enabled, templateName, templateLanguage, beforeDue, onDue, afterDue } = input
    const settings = { enabled, templateName, templateLanguage, beforeDue, onDue, afterDue }
    if (enabled && (!env || !await verifiedWhatsAppTest(payload, env, settings))) {
      return json({ message: 'Verify delivery of a test message with this template before enabling reminders.' }, 409)
    }
    if (enabled && !beforeDue && !onDue && !afterDue) return json({ message: 'Select at least one reminder stage.' }, 400)
    await payload.updateGlobal({ ...options, slug: 'whatsapp-fee-settings', data: settings, context: { whatsappFeeSettings: true } })
    return json({ message: 'Reminder settings saved.' })
  }

  if (input.action !== 'check' && input.action !== 'test') return json({ message: 'Unknown action.' }, 400)
  if (!env) return json({ message: 'WhatsApp is not configured. Add the server credentials listed in setup.' }, 409)
  const connection = await checkWhatsAppConnection(env, saved)
  const ready = connection === 'Simulation is ready.' || connection.startsWith('Connected.')
  if (input.action === 'check' || !ready) return json({ message: connection }, ready ? 200 : 409)
  if (!env.staffNumber) return json({ message: 'Configure a staff test number on the server first.' }, 409)
  const status = await sendFeeReminderTest(payload, env, saved)
  if (status === 'simulated') return json({ message: 'Test message simulated. No WhatsApp message was sent.' })
  if (status === 'accepted') return json({ message: 'Meta accepted the test message. Refresh history to confirm delivery.' })
  return json({ message: 'The test message could not be confirmed. Check the delivery history for details.' }, 502)
}
