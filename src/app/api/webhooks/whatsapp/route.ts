import { createHmac, timingSafeEqual } from 'node:crypto'
import { getPayload } from 'payload'
import config from '@payload-config'
import { whatsAppEnvironment } from '@/lib/academy/whatsapp-provider'
import { normalizeWhatsAppNumber } from '@/lib/academy/whatsapp-fee-format'
import { whatsappOptOutId } from '@/lib/academy/whatsapp-fees'

function matches(supplied: string | null, expected: string) {
  const first = Buffer.from(supplied ?? '')
  const second = Buffer.from(expected)
  return first.length === second.length && timingSafeEqual(first, second)
}

export async function GET(request: Request) {
  const env = whatsAppEnvironment()
  const query = new URL(request.url).searchParams
  if (env?.mode !== 'live' || query.get('hub.mode') !== 'subscribe' ||
      !matches(query.get('hub.verify_token'), env.webhookToken)) return new Response(null, { status: 403 })
  return new Response(query.get('hub.challenge') || '', { headers: { 'Content-Type': 'text/plain' } })
}

const previousStatuses = {
  sent: ['sending', 'uncertain', 'accepted'],
  delivered: ['sending', 'uncertain', 'accepted', 'sent'],
  read: ['sending', 'uncertain', 'accepted', 'sent', 'delivered'],
  failed: ['sending', 'uncertain', 'accepted', 'sent'],
} as const

type Webhook = { object?: string; entry?: Array<{ id?: string; changes?: Array<{ field?: string; value?: {
  metadata?: { phone_number_id?: string }
  messages?: Array<{ from?: string; timestamp?: string; type?: string; text?: { body?: string } }>
  statuses?: Array<{ status?: string; id?: string; biz_opaque_callback_data?: string }>
} }> }> }

export async function POST(request: Request) {
  const env = whatsAppEnvironment()
  if (env?.mode !== 'live') return new Response(null, { status: 403 })
  const body = Buffer.from(await request.arrayBuffer())
  if (body.length > 1_000_000) return new Response(null, { status: 413 })
  const signature = 'sha256=' + createHmac('sha256', env.appSecret).update(body).digest('hex')
  if (!matches(request.headers.get('x-hub-signature-256'), signature)) return new Response(null, { status: 403 })
  let event: Webhook
  try { event = JSON.parse(body.toString()) } catch { return new Response(null, { status: 400 }) }
  if (event?.object !== 'whatsapp_business_account') return new Response(null, { status: 200 })

  const { db: { collections } } = await getPayload({ config })
  for (const entry of event.entry ?? []) {
    if (entry.id !== env.account) continue
    for (const change of entry.changes ?? []) {
      const value = change.value
      if (change.field !== 'messages' || value?.metadata?.phone_number_id !== env.sender) continue
      for (const message of value.messages ?? []) {
        if (message.type !== 'text' || message.text?.body?.trim().toUpperCase() !== 'STOP') continue
        const number = normalizeWhatsAppNumber(`+${message.from ?? ''}`)
        const sentAt = new Date(Number(message.timestamp) * 1000 + 999)
        if (!number || !/^\d{10}$/.test(message.timestamp ?? '') || !Number.isFinite(sentAt.getTime())) continue
        const optOuts = collections['whatsapp-fee-opt-outs']
        const id = whatsappOptOutId(number)
        await optOuts.updateOne({ _id: id }, { $max: { stoppedAt: sentAt } }, { upsert: true }).catch((error: unknown) => {
          if ((error as { code?: number })?.code !== 11000) throw error
          return optOuts.updateOne({ _id: id }, { $max: { stoppedAt: sentAt } })
        })
        await collections.users.updateMany({ 'whatsappBilling.number': number, 'whatsappBilling.optedIn': true,
          'whatsappBilling.consentedAt': { $lte: sentAt } }, { $set: { 'whatsappBilling.optedIn': false,
          'whatsappBilling.consentedAt': null, 'whatsappBilling.consentSource': null } })
      }
      for (const status of value.statuses ?? []) {
        const state = status.status
        const messageId = status.id
        if (!messageId || !state || !Object.hasOwn(previousStatuses, state)) continue
        const callback = status.biz_opaque_callback_data
        const callbackMatches = callback && /^[a-f0-9]{24}$/.test(callback)
        await collections['whatsapp-fee-reminders'].updateOne({ mode: 'live',
          status: { $in: previousStatuses[state as keyof typeof previousStatuses] },
          $or: [{ providerMessageId: messageId }, ...(callbackMatches ? [{ _id: callback, providerMessageId: null }] : [])],
        }, { $set: { status: state, providerMessageId: messageId,
          detail: state === 'failed' ? 'Meta reported a delivery failure.' : null } })
      }
    }
  }
  return new Response(null, { status: 200 })
}
