import { fulfillRazorpayMembership } from '@/lib/razorpay-membership'
import { NextResponse } from 'next/server'
import crypto from 'crypto'
import { getPayload } from 'payload'
import config from '@payload-config'
import Razorpay from 'razorpay'
import { plans } from '@/lib/plans'

export const dynamic = 'force-dynamic'

/**
 * Razorpay Server-to-Server Webhook Handler
 * Processes asynchronous payment confirmations (e.g. order.paid, payment.captured)
 * to ensure subscriptions and bookings are fulfilled even if the user drops connection.
 */
export async function POST(req: Request) {
  try {
    const rawBody = await req.text()
    const signature = req.headers.get('x-razorpay-signature')

    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET

    if (!webhookSecret) {
      console.error('Razorpay webhook secret is unconfigured on the server.')
      return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 })
    }

    if (!signature) {
      return NextResponse.json({ error: 'Missing Razorpay signature' }, { status: 400 })
    }

    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex')

    if (!/^[0-9a-f]{64}$/i.test(signature) ||
        !crypto.timingSafeEqual(Buffer.from(expectedSignature, 'hex'), Buffer.from(signature, 'hex'))) {
      console.warn('Invalid Razorpay webhook signature attempt.')
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 })
    }

    const event = JSON.parse(rawBody)
    const payload = await getPayload({ config })

    const eventType = event.event
    const paymentEntity = event.payload?.payment?.entity
    const orderEntity = event.payload?.order?.entity

    // Process payment capture or order paid
    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const paymentId = paymentEntity?.id
      const orderId = paymentEntity?.order_id || orderEntity?.id
      if (typeof orderId !== 'string' || !/^order_[a-zA-Z0-9]+$/.test(orderId) ||
          typeof paymentId !== 'string' || paymentEntity.status !== 'captured' || paymentEntity.currency !== 'INR') {
        return NextResponse.json({ received: true })
      }

      const razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID!,
        key_secret: process.env.RAZORPAY_KEY_SECRET!,
      })
      const order = orderEntity ?? await razorpay.orders.fetch(orderId)
      const notes = order.notes ?? {}
      const bookingType = notes.bookingType
      const plan = plans.find((item) => item.id === notes.planName)
      const isMonthly = notes.billingCycle === 'monthly'
      const price = isMonthly ? plan?.monthlyPrice : plan?.yearlyPrice

      // 1. Subscription Plan Fulfillment
      if (bookingType === 'subscription' && typeof notes.userId === 'string' &&
          plan && price && Number(paymentEntity.amount) === price * 100) {
        if (paymentEntity.order_id !== order.id || order.id !== orderId) {
          return NextResponse.json({ error: 'Payment order mismatch' }, { status: 400 })
        }
        await fulfillRazorpayMembership(payload, {
          paymentId, orderId, userId: notes.userId, planId: plan.id,
          cycle: isMonthly ? 'monthly' : 'yearly', paise: Number(paymentEntity.amount),
          createdAtSeconds: Number(paymentEntity.created_at),
        })
      }
      // 2. 1-on-1 Session Fulfillment (if created via webhook)
      if (bookingType === 'session' && orderId) {
        const { docs: sessions } = await payload.find({
          collection: 'one-on-one-sessions',
          where: { razorpayOrderId: { equals: orderId } },
          limit: 1,
        })

        if (sessions.length > 0 && sessions[0].status !== 'confirmed') {
          await payload.update({
            collection: 'one-on-one-sessions',
            id: sessions[0].id,
            data: {
              status: 'confirmed',
              razorpayPaymentId: paymentId,
            },
          })
          // Record in Payments collection (idempotent: check if orderId/paymentId already recorded)
          try {
            const existing = await payload.find({
              collection: 'payments',
              where: {
                or: [
                  { paymentId: { equals: paymentId } },
                  { orderId: { equals: orderId } },
                ],
              },
              limit: 1,
            })
            if (existing.docs.length === 0) {
              const amount = paymentEntity?.amount ? paymentEntity.amount / 100 : 0
              const studentId = typeof sessions[0].student === 'object' ? (sessions[0].student as any)?.id : sessions[0].student
              if (studentId) {
                await payload.create({
                  collection: 'payments',
                  data: {
                    user: studentId,
                    amount,
                    currency: (paymentEntity?.currency || 'INR').toUpperCase() as any,
                    status: 'successful',
                    gateway: 'razorpay',
                    bookingType: 'session',
                    planName: `1-on-1 Session (${sessions[0].sessionType || 'Coaching'})`,
                    billingCycle: 'one_time',
                    orderId,
                    paymentId,
                    metadata: event,
                  },
                  overrideAccess: true,
                })
              }
            }
          } catch (e) {
            console.warn('Could not record webhook payment:', e)
          }
        }
      }
    }

    return NextResponse.json({ received: true, status: 'ok' }, { status: 200 })
  } catch (err) {
    console.error('Error processing Razorpay webhook:', err)
    return NextResponse.json({ error: 'Internal server error processing webhook' }, { status: 500 })
  }
}
