// @vitest-environment node
import { createHash, randomUUID } from 'node:crypto'
import { readFile, unlink } from 'node:fs/promises'
import { beforeAll, afterEach, expect, it, vi } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { fulfillStripeCheckout } from '@/lib/stripe-fulfillment'
import { checkoutGateways } from '@/lib/payment-gateways'
import type { PaymentSetting } from '@/payload-types'

let payload: Payload
beforeAll(async () => { payload = await getPayload({ config }) }, 60000)
afterEach(() => vi.unstubAllEnvs())

it('does not offer a disabled gateway even with test credentials present', () => {
  vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_fixture')
  vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_fixture')
  vi.stubEnv('RAZORPAY_KEY_ID', 'rzp_test_fixture')
  vi.stubEnv('RAZORPAY_KEY_SECRET', 'fixture')
  const disabled = { enableStripe: false, enableRazorpay: false, enableBankTransfer: false } as PaymentSetting
  expect(checkoutGateways(disabled)).toEqual(disabled)
  expect(checkoutGateways({ ...disabled, enableStripe: true, enableRazorpay: true })).toEqual({
    enableStripe: true, enableRazorpay: true, enableBankTransfer: false,
  })
})

it.each(['membership', 'session'] as const)('fulfills a Stripe %s once across retries', async kind => {
  vi.stubEnv('NODE_ENV', 'development')
  vi.stubEnv('QA_MAIL_CAPTURE', '1')
  vi.stubEnv('RESEND_API_KEY', '')
  const tag = randomUUID()
  const buyer = await payload.create({ collection: 'users', data: {
    email: tag + '@example.invalid', password: randomUUID(), name: 'QA Buyer', roles: ['user'],
  } })
  const paidAt = 1796515200
  const session = {
    id: 'cs_test_' + tag, mode: 'payment', payment_status: 'paid', currency: 'usd',
    amount_total: 200, payment_intent: 'pi_' + tag, metadata: { buyerId: buyer.id },
  } as const
  const key = createHash('sha256').update('stripe/' + session.id).digest('hex').slice(0, 24)
  const receipt = 'test-results/chess-walkthrough/mail/receipt-' + key + '.json'
  const booking = {
    coachId: buyer.id, scheduledAt: '2027-01-01T12:00:00.000Z', sessionType: 'personalized_coaching',
    durationMins: 60, studentGoals: 'Test notes', pgnForReview: '',
  }

  try {
    const order = await payload.create({ collection: 'payments', data: {
      user: buyer.id, gateway: 'stripe', amount: 2, currency: 'USD', status: 'pending', orderId: session.id,
      bookingType: kind === 'session' ? 'session' : 'subscription', billingCycle: kind === 'session' ? 'one_time' : 'monthly',
      planName: 'QA order', metadata: { stripeFulfillmentVersion: 1, planId: 'intermediate', booking },
    } })
    await expect(fulfillStripeCheckout(payload, { ...session, amount_total: 201 }, paidAt)).rejects.toThrow('does not match')
    expect((await payload.findByID({ collection: 'payments', id: order.id })).status).toBe('pending')
    await Promise.all([fulfillStripeCheckout(payload, session, paidAt), fulfillStripeCheckout(payload, session, paidAt)])
    await fulfillStripeCheckout(payload, session, paidAt)
    const updated = await payload.findByID({ collection: 'payments', id: order.id })
    expect(updated).toMatchObject({ status: 'successful', paymentId: session.payment_intent, metadata: { fulfilled: true } })
    expect((await payload.find({ collection: 'notifications', where: { user: { equals: buyer.id } } })).totalDocs).toBe(1)
    expect(JSON.parse(await readFile(receipt, 'utf8')).to).toBe(buyer.email)
    if (kind === 'session') {
      const sessions = await payload.find({ collection: 'one-on-one-sessions', where: { student: { equals: buyer.id } } })
      expect(sessions.docs).toMatchObject([{ status: 'confirmed', amount: 2, paymentCurrency: 'USD' }])
    } else {
      expect(await payload.findByID({ collection: 'users', id: buyer.id })).toMatchObject({ isPremium: true, plan: 'intermediate' })
    }
  } finally {
    await unlink(receipt).catch(() => {})
    await payload.delete({ collection: 'one-on-one-sessions', where: { student: { equals: buyer.id } } })
    await payload.delete({ collection: 'notifications', where: { user: { equals: buyer.id } } })
    await payload.delete({ collection: 'payments', where: { user: { equals: buyer.id } } })
    await payload.delete({ collection: 'users', id: buyer.id })
  }
}, 60000)
