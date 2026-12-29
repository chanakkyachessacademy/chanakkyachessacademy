import { getPayload } from 'payload'
import config from '@payload-config'
import { isBookingDemo } from '@/lib/academy/booking-demo'
import { privateBookingAvailable, privateBookingConflict } from '@/lib/academy/schedule'
import { sessionPricings } from '@/lib/plans'
import { getPortal } from '@/lib/portal'

import { withBookingLock } from '@/lib/academy/booking-lock'

export async function POST(request: Request) {
  if (!isBookingDemo() || request.headers.get('origin') !== process.env.NEXT_PUBLIC_SERVER_URL)
    return new Response(null, { status: 404 })
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user || getPortal(user) !== 'student') return new Response(null, { status: 403 })
  const body = await request.json().catch(() => null)
  const price = sessionPricings.find((item) => item.id === body?.sessionType)
  if (
    !price ||
    typeof body.coachId !== 'string' ||
    !/^[a-f0-9]{24}$/.test(body.coachId) ||
    typeof body.scheduledAt !== 'string' ||
    !(Date.parse(body.scheduledAt) > Date.now()) ||
    typeof body.studentGoals !== 'string' ||
    typeof body.pgnForReview !== 'string'
  )
    return Response.json({ error: 'Choose a coach and future time.' }, { status: 400 })
  const coach = await payload.findByID({
    collection: 'users',
    id: body.coachId,
    depth: 0,
    disableErrors: true,
    select: { roles: true },
  })
  if (!coach || !coach.roles.some((role) => role === 'admin' || role === 'coach'))
    return new Response(null, { status: 400 })
  return withBookingLock(payload, coach.id, user.id, async () => {
    if (
      !(await privateBookingAvailable(payload, coach.id, body.scheduledAt, price.durationMins)) ||
      (await privateBookingConflict(
        payload,
        coach.id,
        user.id,
        body.scheduledAt,
        price.durationMins,
      ))
    )
      return Response.json(
        { error: 'This time is unavailable. Select another slot.' },
        { status: 409 },
      )
    // Only the server can create a confirmed session. Never accept client pricing or identity.
    const session = await payload.create({
      collection: 'one-on-one-sessions',
      overrideAccess: true,
      depth: 0,
      data: {
        coach: coach.id,
        student: user.id,
        scheduledAt: body.scheduledAt,
        durationMins: price.durationMins,
        sessionType: price.id,
        status: 'confirmed',
        studentGoals: body.studentGoals,
        pgnForReview: body.pgnForReview,
        amount: 0,
        paymentCurrency: 'INR',
      },
    })
    return Response.json({ sessionId: session.id }, { status: 201 })
  })
}
