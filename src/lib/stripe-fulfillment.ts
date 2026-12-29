import { createHash } from 'node:crypto'
import type Stripe from 'stripe'
import type { Payload } from 'payload'
import { deliverReceipt, receiptSubject } from './razorpay-membership'
import { plans, sessionPricings } from './plans'
import { withBookingLock } from './academy/booking-lock'
import { privateBookingConflict } from './academy/schedule'

type PaidCheckout = Pick<Stripe.Checkout.Session,
  'id' | 'mode' | 'payment_status' | 'currency' | 'amount_total' | 'payment_intent' | 'metadata'>

export async function fulfillStripeCheckout(payload: Payload, session: PaidCheckout, eventTime: number) {
  const { docs } = await payload.find({
    collection: 'payments',
    where: { and: [{ gateway: { equals: 'stripe' } }, { orderId: { equals: session.id } }] },
    depth: 0, limit: 2,
  })
  if (docs.length !== 1) throw new Error('Stripe order lookup did not resolve to one payment')
  const payment = docs[0]
  const order = payment.metadata as {
    stripeFulfillmentVersion?: number
    planId?: string
    booking?: { coachId: string; scheduledAt: string; sessionType: string; durationMins: number; studentGoals: string; pgnForReview: string }
    receiptStarted?: string
    fulfilled?: boolean
  } | null
  const buyerId = typeof payment.user === 'string' ? payment.user : payment.user.id
  const paymentId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id
  if (order?.stripeFulfillmentVersion !== 1 || !paymentId || session.mode !== 'payment' ||
      session.payment_status !== 'paid' || session.currency !== 'usd' ||
      session.amount_total !== Math.round(payment.amount * 100) || session.metadata?.buyerId !== buyerId ||
      (payment.paymentId && payment.paymentId !== paymentId)) {
    throw new Error('Stripe payment does not match its server order')
  }
  if (order.fulfilled) return

  const key = createHash('sha256').update('stripe/' + session.id).digest('hex').slice(0, 24)
  const buyer = await payload.findByID({ collection: 'users', id: buyerId, depth: 0 })
  const models = payload.db.collections
  const match = { _id: payment.id, status: { $in: ['pending', 'successful'] } }
  const claimed = await models.payments.findOneAndUpdate(
    { ...match, 'metadata.receiptStarted': { $exists: false } },
    { $set: { 'metadata.receiptStarted': new Date().toISOString(), 'metadata.paidAt': eventTime } },
    { new: true },
  ).lean()
  const state = claimed ?? await models.payments.findOne(match).lean()
  const { receiptStarted, paidAt } = (state as { metadata?: { receiptStarted?: string; paidAt?: number } } | null)?.metadata ?? {}
  if (typeof receiptStarted !== 'string' || typeof paidAt !== 'number' || !Number.isSafeInteger(paidAt) || paidAt <= 0) {
    throw new Error('Stripe order is not eligible for fulfillment')
  }

  let message
  if (payment.bookingType === 'session' && order.booking) {
    const booking = order.booking
    const pricing = sessionPricings.find(item => item.id === booking.sessionType)
    if (!pricing) throw new Error('Stripe session pricing is unknown')
    await withBookingLock(payload, booking.coachId, buyerId, async () => {
      if (await models['one-on-one-sessions'].exists({ _id: key })) return
      if (await privateBookingConflict(payload, booking.coachId, buyerId, booking.scheduledAt, booking.durationMins)) {
        throw new Error('Coaching slot occupied. Reconcile this payment with the academy.')
      }
      await models['one-on-one-sessions'].updateOne({ _id: key }, { $setOnInsert: {
      student: buyerId, coach: booking.coachId, scheduledAt: new Date(booking.scheduledAt),
      durationMins: booking.durationMins, sessionType: pricing.id, studentGoals: booking.studentGoals,
      pgnForReview: booking.pgnForReview, status: 'confirmed', amount: payment.amount, paymentCurrency: 'USD',
    } }, { upsert: true })
    })
    message = 'Your coaching session is confirmed. View the details in your dashboard.'
  } else {
    const plan = plans.find(item => item.id === order.planId)
    const cycle = payment.billingCycle
    if (!plan || (cycle !== 'monthly' && cycle !== 'yearly')) throw new Error('Stripe membership is unknown')
    const captured = new Date(paidAt * 1000)
    const expiry = new Date(captured)
    if (cycle === 'monthly') expiry.setUTCMonth(expiry.getUTCMonth() + 1)
    else expiry.setUTCFullYear(expiry.getUTCFullYear() + 1)
    const grant = captured.toISOString() + '/' + paymentId
    await models.users.updateOne({ _id: buyerId, $or: [
      { lastRazorpayGrant: null }, { lastRazorpayGrant: { $lt: grant } },
    ] }, { $set: {
      isPremium: true, plan: plan.id, billingCycle: cycle,
      subscriptionExpiresAt: expiry, lastRazorpayGrant: grant,
    } })
    message = plan.name + ' membership is active through ' + expiry.toISOString().slice(0, 10) + '.'
  }

  await models.payments.updateOne(match, { $set: { status: 'successful', paymentId } })
  // Match the unique checkout-derived ID so concurrent deliveries can reuse the same notification.
  await models.notifications.updateOne({ _id: key }, { $setOnInsert: {
    user: buyerId, type: 'payment', message, link: '/dashboard', isRead: false,
  } }, { upsert: true })
  await deliverReceipt(key, { firstAttempt: receiptStarted, receipt: {
    from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev', to: buyer.email,
    subject: await receiptSubject(payload, 'Payment confirmed: ' + payment.planName),
    text: message + '\nPaid USD ' + payment.amount.toFixed(2) + '.',
  } })
  await models.payments.updateOne(match, { $set: { 'metadata.fulfilled': true } })
}
