import { getPortal } from '@/lib/portal'
import { getPayload } from 'payload'
import config from '@payload-config'
import { checkoutGateways } from '@/lib/payment-gateways'
import Razorpay from 'razorpay'
import { NextResponse } from 'next/server'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

import { getCurrentUser } from '@/lib/auth'
import { plans, sessionPricings } from '@/lib/plans'
import { privateBookingAvailable, privateBookingConflict } from '@/lib/academy/schedule'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req)
    const limit = checkRateLimit(`order_${ip}`, { maxRequests: 8, windowMs: 60000 })

    if (!limit.success) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a minute before creating a new order.' },
        { status: 429 },
      )
    }

    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Sign in to create an order' }, { status: 401 })

    if (getPortal(user) !== 'student') return NextResponse.json({ error: 'A student account is required.' }, { status: 403 })

    const payload = await getPayload({ config })
    const settings = await payload.findGlobal({ slug: 'payment-settings', depth: 0 })
    if (!checkoutGateways(settings).enableRazorpay) {
      return NextResponse.json({ error: 'Razorpay checkout is unavailable' }, { status: 503 })
    }
    const { planName, sessionType, bookingType, billingCycle, market, bookingData } = await req.json()
    if (market && market !== 'india') return NextResponse.json({ error: 'Choose India for Razorpay' }, { status: 400 })
    const session =
      bookingType === 'session'
        ? sessionPricings.find((item) => item.id === sessionType)
        : undefined
    const plan =
      bookingType !== 'session' && typeof planName === 'string'
        ? plans.find((item) => item.id === planName.toLowerCase())
        : undefined
    const cycle = billingCycle === 'monthly' ? 'monthly' : 'yearly'
    const price = session?.price ?? (cycle === 'monthly' ? plan?.monthlyPrice : plan?.yearlyPrice)
    if (!price) return NextResponse.json({ error: 'Invalid order selection' }, { status: 400 })
    let bookingNotes
    if (session) {
      const { coachId, scheduledAt } = bookingData ?? {}
      if (typeof coachId !== 'string' || !/^[a-f0-9]{24}$/.test(coachId) ||
        typeof scheduledAt !== 'string' || !(Date.parse(scheduledAt) > Date.now())) {
        return NextResponse.json({ error: 'Choose a valid coach and future session time.' }, { status: 400 })
      }
      const coach = await payload.findByID({ collection: 'users', id: coachId, depth: 0, disableErrors: true, select: { roles: true } })
      if (!coach?.roles.some((role) => role === 'admin' || role === 'coach')) {
        return NextResponse.json({ error: 'Selected coach is unavailable.' }, { status: 400 })
      }
      if (!await privateBookingAvailable(payload, coach.id, scheduledAt, session.durationMins)) {
        return NextResponse.json({ error: 'Choose a time on the coach’s published schedule.' }, { status: 409 })
      }
      if (await privateBookingConflict(payload, coach.id, user.id, scheduledAt, session.durationMins)) {
        return NextResponse.json({ error: 'That time overlaps another academy booking.' }, { status: 409 })
      }
      bookingNotes = { coachId: coach.id, scheduledAt: new Date(scheduledAt).toISOString() }
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    })
    const order = await razorpay.orders.create({
      amount: price * 100,
      currency: 'INR',
      notes: {
        ...bookingNotes,
        userId: user.id,
        planName: plan?.id ?? '',
        sessionType: session?.id ?? '',
        bookingType: session ? 'session' : 'subscription',
        billingCycle: cycle,
      },
    })

    return NextResponse.json(order)
  } catch (err) {
    console.error('Razorpay error:', err)
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
  }
}
