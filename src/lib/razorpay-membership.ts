import { createHash } from 'node:crypto'
import { link, mkdir, unlink, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type { Payload } from 'payload'
import type { BillingCycle } from './plans'
import { plans } from './plans'
import { qaMailCaptureEnabled } from '../utilities/qaMailCapture'

type Capture = {
  paymentId: string
  orderId: string
  userId: string
  planId: string
  cycle: BillingCycle
  paise: number
  createdAtSeconds: number
}

type Receipt = { from: string; to: string; subject: string; text: string }
type Progress = { receipt: Receipt; firstAttempt: string; completed?: boolean }

export async function receiptSubject(payload: Payload, subject: string) {
  const settings = await payload.findGlobal({ slug: 'academy-branding', depth: 0 }).catch(() => null)
  const name = settings?.displayName?.replace(/[\r\n]/g, ' ').trim()
  return name ? `${name} · ${subject}` : subject
}

export async function deliverReceipt(key: string, progress: Progress) {
  if (qaMailCaptureEnabled()) {
    const dir = path.resolve('test-results/chess-walkthrough/mail')
    await mkdir(dir, { recursive: true })
    const tmp = path.join(dir, randomUUID() + '.tmp')
    await writeFile(tmp, JSON.stringify(progress.receipt), { flag: 'wx', mode: 0o600 })
    try {
      await link(tmp, path.join(dir, 'receipt-' + key + '.json'))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    } finally {
      await unlink(tmp)
    }
    return
  }
  if (!process.env.RESEND_API_KEY) throw Error('Subscription receipt delivery is unconfigured')
  // Resend retains idempotency keys for 24 hours. Leave ambiguous older sends for reconciliation.
  if (Date.now() - Date.parse(progress.firstAttempt) >= 23 * 3600000) {
    throw Error('Subscription receipt requires delivery reconciliation')
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.RESEND_API_KEY,
      'Content-Type': 'application/json',
      'Idempotency-Key': 'membership/' + key,
    },
    body: JSON.stringify(progress.receipt),
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw Error('Subscription receipt provider returned HTTP ' + response.status)
}

// Called only after the callback or webhook authenticates and validates the captured order.
export async function fulfillRazorpayMembership(payload: Payload, capture: Capture) {
  const { paymentId, orderId, userId, planId, cycle, createdAtSeconds, paise } = capture
  const plan = plans.find(item => item.id === planId)
  const price = cycle === 'monthly' ? plan?.monthlyPrice : plan?.yearlyPrice
  if (!plan || !price || price * 100 !== paise || !Number.isSafeInteger(createdAtSeconds) || createdAtSeconds <= 0) {
    throw Error('Invalid membership capture')
  }
  const buyer = await payload.findByID({ collection: 'users', id: userId, depth: 0 })
  const key = createHash('sha256').update('razorpay-membership/' + paymentId).digest('hex').slice(0,24)
  const previous = await payload.find({ collection: 'payments', where: { and: [
    { gateway: { equals: 'razorpay' } }, { paymentId: { equals: paymentId } }, { status: { equals: 'successful' } },
  ] }, depth: 0, limit: 2 })
  if (previous.totalDocs > 1) throw Error('Duplicate historical payment requires reconciliation')
  const old = previous.docs[0]
  if (old && (old.user !== userId || old.orderId !== orderId || old.amount !== price)) throw Error('Payment identity conflict')
  if (old && old.id !== key) return // Historical successful payments retain their original IDs and receipts.

  const captured = new Date(createdAtSeconds * 1000)
  const expiry = new Date(captured)
  if (cycle === 'monthly') expiry.setUTCMonth(expiry.getUTCMonth() + 1)
  else expiry.setUTCFullYear(expiry.getUTCFullYear() + 1)
  const message = plan.name + ' membership is active through ' + expiry.toISOString().slice(0,10) + '.'
  const models = payload.db.collections
  const identity = { _id: key, paymentId, orderId, user: userId }
  // Each logical write uses Mongo's atomic document identity, including on standalone fixture databases.
  await models.payments.updateOne(identity, { $setOnInsert: {
    user: userId, gateway: 'razorpay', currency: 'INR', status: 'successful', amount: price,
    paymentId, orderId, bookingType: 'subscription', planName: plan.name + ' Membership', billingCycle: cycle,
    metadata: { receipt: {
      from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev', to: buyer.email,
      subject: await receiptSubject(payload, 'Subscription confirmed: ' + plan.name), text: message,
    }, firstAttempt: new Date().toISOString(), plan: planId, subscriptionExpiresAt: expiry.toISOString() },
  } }, { upsert: true })
  const payment = await payload.findByID({ collection: 'payments', id: key, depth: 0 })
  const progress = payment.metadata as unknown as Progress
  if (progress.completed) return

  const grantOrder = captured.toISOString() + '/' + paymentId
  await models.users.updateOne({ _id: userId, $or: [
    { lastRazorpayGrant: null }, { lastRazorpayGrant: { $lt: grantOrder } },
  ] }, { $set: {
    isPremium: true, plan: planId, billingCycle: cycle, subscriptionExpiresAt: expiry,
    razorpayPaymentId: paymentId, lastRazorpayGrant: grantOrder,
  } })
  await models.notifications.updateOne({ _id: key, user: userId }, { $setOnInsert: {
    user: userId, type: 'payment', message, link: '/dashboard', isRead: false,
  } }, { upsert: true })
  await deliverReceipt(key, progress)
  await models.payments.updateOne(identity, { $set: { 'metadata.completed': true } })
}
