import { getPortal } from '@/lib/portal'
import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { plans, sessionPricings } from '@/lib/plans'
import { exchangeRate, stripeCredentials } from '@/lib/payment-gateways'
import { getServerSideURL } from '@/utilities/getURL'
import { sanitizePGN, sanitizeText } from '@/utilities/sanitizeChessInput'
import { privateBookingAvailable, privateBookingConflict } from '@/lib/academy/schedule'

export async function POST(req: Request) {
  try {
    if (!checkRateLimit('stripe_order_' + getClientIp(req), { maxRequests: 10, windowMs: 60000 }).success) {
      return NextResponse.json({ error: 'Too many checkout requests' }, { status: 429 })
    }
    const buyer = await getCurrentUser()
    if (!buyer) return NextResponse.json({ error: 'Sign in to pay' }, { status: 401 })

    if (getPortal(buyer) !== 'student') return NextResponse.json({ error: 'A student account is required.' }, { status: 403 })

    const payload = await getPayload({ config })
    const settings = await payload.findGlobal({ slug: 'payment-settings', depth: 0 })
    const { key, webhookSecret } = stripeCredentials(settings)
    if (settings.enableStripe === false || !key || !webhookSecret) {
      return NextResponse.json({ error: 'Stripe checkout is unavailable' }, { status: 503 })
    }

    const input = await req.json().catch(() => null)
    if (input?.market !== 'international') {
      return NextResponse.json({ error: 'Choose the international payment region for Stripe' }, { status: 400 })
    }

    const isSession = input.bookingType === 'session'
    const cycle = input.billingCycle === 'monthly' ? 'monthly' : 'yearly'
    const plan = isSession ? undefined : plans.find(item => item.id === input.planName)
    const pricing = isSession ? sessionPricings.find(item => item.id === input.sessionType) : undefined
    const rupees = pricing?.price ?? (cycle === 'monthly' ? plan?.monthlyPrice : plan?.yearlyPrice)
    if (!rupees) return NextResponse.json({ error: 'Invalid checkout item' }, { status: 400 })

    const amount = Math.max(1, Math.round(rupees / exchangeRate(settings)))
    const title = pricing?.name ?? plan!.name + ' Membership'
    let booking
    if (pricing) {
      const data = input.bookingData
      if (typeof data?.coachId !== 'string' || typeof data?.scheduledAt !== 'string' ||
          !Number.isFinite(Date.parse(data.scheduledAt)) || Date.parse(data.scheduledAt) <= Date.now()) {
        return NextResponse.json({ error: 'Choose a valid coach and future session time' }, { status: 400 })
      }
      const coach = await payload.findByID({
        collection: 'users', id: data.coachId, depth: 0, disableErrors: true, select: { roles: true },
      })
      if (!coach?.roles?.some(role => role === 'coach' || role === 'admin')) {
        return NextResponse.json({ error: 'Selected coach is unavailable' }, { status: 400 })
      }
      if (!await privateBookingAvailable(payload, coach.id, data.scheduledAt, pricing.durationMins)) {
        return NextResponse.json({ error: 'Choose a time on the coach’s published schedule.' }, { status: 409 })
      }
      if (await privateBookingConflict(payload, coach.id, buyer.id, data.scheduledAt, pricing.durationMins)) {
        return NextResponse.json({ error: 'That time overlaps another academy booking.' }, { status: 409 })
      }
      booking = {
        coachId: coach.id,
        scheduledAt: new Date(data.scheduledAt).toISOString(),
        sessionType: pricing.id,
        durationMins: pricing.durationMins,
        studentGoals: sanitizeText(typeof data.studentGoals === 'string' ? data.studentGoals.slice(0, 2000) : ''),
        pgnForReview: sanitizePGN(typeof data.pgnForReview === 'string' ? data.pgnForReview.slice(0, 25000) : ''),
      }
    }

    const stripe = new Stripe(key)
    const base = getServerSideURL()
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      allowed_payment_method_types: ['card'],
      billing_address_collection: 'required',
      adaptive_pricing: { enabled: false },
      customer_email: buyer.email,
      line_items: [{ price_data: { currency: 'usd', unit_amount: amount * 100, product_data: { name: title } }, quantity: 1 }],
      metadata: { buyerId: buyer.id, flow: 'academy-checkout-v1' },
      success_url: base + '/dashboard?payment=processing&gateway=stripe',
      cancel_url: base + (pricing ? '/dashboard/book-session' : '/plans') + '?payment=cancelled',
    })

    await payload.create({
      collection: 'payments',
      data: {
        user: buyer.id, amount, currency: 'USD', gateway: 'stripe', status: 'pending', orderId: session.id,
        bookingType: pricing ? 'session' : 'subscription', billingCycle: pricing ? 'one_time' : cycle, planName: title,
        metadata: { stripeFulfillmentVersion: 1, planId: plan?.id ?? null, booking: booking ?? null },
      },
    })
    if (!session.url) return NextResponse.json({ error: 'Stripe checkout URL unavailable' }, { status: 502 })
    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Stripe checkout could not start', error instanceof Error ? error.name : 'Unknown')
    return NextResponse.json({ error: 'Stripe checkout could not start' }, { status: 502 })
  }
}
