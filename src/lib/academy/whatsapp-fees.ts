import { createHash, randomBytes } from 'node:crypto'
import { setTimeout } from 'node:timers/promises'
import type { Payload } from 'payload'
import type { AcademyFee, User, WhatsappFeeReminder, WhatsappFeeSetting } from '@/payload-types'
import { academyConfig } from '@/config/academy.config'
import { getPortal } from '@/lib/portal'
import { academyDate } from './calendar'
import { feeReminderStages, feeTemplateSample, maskWhatsAppNumber, normalizeWhatsAppNumber, type FeeReminderStage } from './whatsapp-fee-format'
import { sendWhatsAppTemplate, whatsAppEnvironment, whatsappConfigurationKey } from './whatsapp-provider'

type Environment = NonNullable<ReturnType<typeof whatsAppEnvironment>>
type Settings = Required<Pick<WhatsappFeeSetting, 'templateName' | 'templateLanguage'>> & Record<'enabled' | FeeReminderStage, boolean>
type LogData = Pick<WhatsappFeeReminder, 'stage' | 'fee' | 'student' | 'studentName' | 'feeTitle' | 'maskedNumber' | 'scheduledFor' | 'mode' | 'configurationKey'>

export function feeReminderSettings(settings: Partial<WhatsappFeeSetting> | null): Settings {
  return {
    enabled: settings?.enabled === true, templateName: settings?.templateName || 'academy_fee_reminder',
    templateLanguage: settings?.templateLanguage || 'en', beforeDue: settings?.beforeDue !== false,
    onDue: settings?.onDue !== false, afterDue: settings?.afterDue !== false,
  }
}

export async function verifiedWhatsAppTest(payload: Payload, env: Environment, settings: Settings) {
  const statuses = env.mode === 'simulation' ? ['simulated'] : ['delivered', 'read']
  return Boolean(await payload.db.collections['whatsapp-fee-reminders'].exists({
    stage: 'test', configurationKey: whatsappConfigurationKey(env, settings), status: { $in: statuses },
  }))
}

async function claimLog(payload: Payload, id: string, data: LogData) {
  const now = new Date()
  const result = await payload.db.collections['whatsapp-fee-reminders'].updateOne({ _id: id }, {
    $setOnInsert: { ...data, status: 'sending', attempts: 0, createdAt: now, updatedAt: now },
  }, { upsert: true, timestamps: false }).catch((error: unknown) => {
    if ((error as { code?: number })?.code === 11000) return null
    throw error
  })
  return result?.upsertedCount === 1
}

async function dispatch(payload: Payload, id: string, env: Environment, settings: Settings,
  deadline: number, recipient: () => Promise<{ number: string; values: string[] } | null>) {
  const logs = payload.db.collections['whatsapp-fee-reminders']
  for (let attempt = 1; attempt <= 3; attempt++) {
    const message = await recipient()
    if (!message || Date.now() >= deadline) {
      await logs.updateOne({ _id: id, status: 'sending' }, { $set: { status: 'skipped',
        detail: message ? 'The job ended before this reminder could be submitted.' : 'The fee, billing contact, or reminder settings changed.' } })
      return 'skipped'
    }
    await logs.updateOne({ _id: id }, { $set: { attempts: attempt, maskedNumber: maskWhatsAppNumber(message.number) } })
    const result = await sendWhatsAppTemplate(env, settings, message.number, message.values, id)
    if ('messageId' in result) {
      // A delivery webhook can arrive before the API response is persisted.
      await logs.updateOne({ _id: id, status: 'sending' }, { $set: { status: result.status, providerMessageId: result.messageId } })
      return result.status
    }
    if (attempt < 3 && result.retryAfterMs && Date.now() + result.retryAfterMs + 4500 < deadline) {
      await setTimeout(result.retryAfterMs)
      continue
    }
    await logs.updateOne({ _id: id, status: 'sending' }, { $set: { status: result.status, detail: result.detail } })
    return result.status
  }
  return 'failed'
}

export async function sendFeeReminderTest(payload: Payload, env: Environment, settings: Settings) {
  const number = env.staffNumber
  if (!number) return null
  const id = randomBytes(12).toString('hex')
  const claimed = await claimLog(payload, id, { stage: 'test', studentName: 'Sample Student', feeTitle: 'January academy fee',
    maskedNumber: maskWhatsAppNumber(number), scheduledFor: academyDate(new Date()), mode: env.mode,
    configurationKey: whatsappConfigurationKey(env, settings) })
  if (!claimed) return null
  return dispatch(payload, id, env, settings, Date.now() + 20_000, async () => ({ number, values: feeTemplateSample }))
}

export function feeReminderRecipient(student: Pick<User, 'roles' | 'whatsappBilling'> | null) {
  const contact = student?.whatsappBilling
  if (getPortal(student) !== 'student' || !contact?.optedIn || !contact.consentedAt ||
      !Number.isFinite(Date.parse(contact.consentedAt)) || !contact.recipient || !contact.consentSource) return null
  return normalizeWhatsAppNumber(contact.number)
}

export function whatsappOptOutId(number: string) {
  return createHash('sha256').update(`whatsapp-opt-out:${number}`).digest('hex').slice(0, 24)
}

async function consentWasRevoked(payload: Payload, number: string, consentedAt: string) {
  return Boolean(await payload.db.collections['whatsapp-fee-opt-outs'].exists({
    _id: whatsappOptOutId(number), stoppedAt: { $gte: new Date(consentedAt) },
  }))
}

const relationshipId = (item: AcademyFee['student']) => typeof item === 'string' ? item : item.id

export async function runWhatsAppFeeReminders(payload: Payload, now: Date) {
  const env = whatsAppEnvironment()
  const initial = feeReminderSettings(await payload.findGlobal({ slug: 'whatsapp-fee-settings', depth: 0 }))
  if (!env || !initial.enabled || !await verifiedWhatsAppTest(payload, env, initial)) return { processed: 0 }

  const logs = payload.db.collections['whatsapp-fee-reminders']
  await logs.updateMany({ status: 'sending', updatedAt: { $lt: new Date(Date.now() - 10 * 60_000) } },
    { $set: { status: 'uncertain', detail: 'The previous job ended before the outcome was confirmed.' } })
  const today = academyDate(now)
  const endOfDay = Date.parse(`${today}T00:00:00+05:30`) + 86_400_000
  const deadline = Math.min(endOfDay, Date.now() + 65_000)
  const { displayName } = await payload.findGlobal({ slug: 'academy-branding', depth: 0 })
  const academyName = displayName || academyConfig.name
  const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' })
  const configKey = whatsappConfigurationKey(env, initial)
  let processed = 0
  let timeLimitReached = false

  for (const stage of feeReminderStages.filter(({ id }) => initial[id])) {
    const dueOn = academyDate(new Date(now.getTime() - stage.days * 86_400_000))
    let afterId: string | undefined
    do {
      const { docs } = await payload.find({ collection: 'academy-fees', depth: 0, limit: 15, pagination: false, sort: 'id', where: {
        status: { equals: 'outstanding' }, dueOn: { equals: dueOn }, ...(afterId ? { id: { greater_than: afterId } } : {}),
      } })
      for (let start = 0; start < docs.length; start += 5) {
        if (Date.now() + 5000 >= deadline) return { processed, timeLimitReached: true }
        const results = await Promise.all(docs.slice(start, start + 5).map(async fee => {
          const studentId = relationshipId(fee.student)
          const student = await payload.findByID({ collection: 'users', id: studentId, depth: 0, disableErrors: true })
          const number = feeReminderRecipient(student)
          const consentedAt = student?.whatsappBilling?.consentedAt
          if (!number || !consentedAt || await consentWasRevoked(payload, number, consentedAt)) return false
          const id = createHash('sha256').update(`whatsapp-fee:${fee.id}:${stage.id}`).digest('hex').slice(0, 24)
          if (!await claimLog(payload, id, { stage: stage.id, fee: fee.id, student: studentId,
            studentName: student?.name || 'Student', feeTitle: fee.title, maskedNumber: maskWhatsAppNumber(number),
            scheduledFor: today, mode: env.mode })) return false

          await dispatch(payload, id, env, initial, deadline, async () => {
            const [currentFee, currentStudent, settings] = await Promise.all([
              payload.findByID({ collection: 'academy-fees', id: fee.id, depth: 0, disableErrors: true }),
              payload.findByID({ collection: 'users', id: studentId, depth: 0, disableErrors: true }),
              payload.findGlobal({ slug: 'whatsapp-fee-settings', depth: 0 }).then(feeReminderSettings),
            ])
            const currentNumber = feeReminderRecipient(currentStudent)
            if (!settings.enabled || !settings[stage.id] || whatsappConfigurationKey(env, settings) !== configKey ||
                !currentFee || currentFee.status !== 'outstanding' || currentFee.dueOn !== dueOn ||
                relationshipId(currentFee.student) !== studentId || currentNumber !== number ||
                currentStudent?.whatsappBilling?.consentedAt !== consentedAt ||
                await consentWasRevoked(payload, number, consentedAt)) return null
            const clean = (text: string) => text.replace(/\s+/g, ' ').trim()
            return { number, values: [clean(academyName) || 'Chess Academy', clean(currentStudent?.name || '') || 'Student',
              clean(currentFee.title) || 'Academy fee', `${currentFee.currency} ${currentFee.amount.toFixed(2)}`,
              dateFormat.format(new Date(dueOn + 'T12:00:00Z'))] }
          })
          return true
        }))
        processed += results.filter(Boolean).length
      }
      afterId = docs.length === 15 ? docs.at(-1)?.id : undefined
    } while (afterId && Date.now() + 5000 < deadline)
    if (afterId) timeLimitReached = true
  }
  return { processed, timeLimitReached }
}
