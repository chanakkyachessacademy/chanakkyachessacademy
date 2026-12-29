import React from 'react'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { BookingClient } from './booking-client'
import { sessionPricings } from '@/lib/plans'
import { academyConfig } from '@/config/academy.config'
import type { PrivateAvailability } from '@/lib/academy/private-slots'
import { isBookingDemo } from '@/lib/academy/booking-demo'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: `Book 1-on-1 Chess Session | ${academyConfig.name}`,
  description: `Book a private one-to-one coaching session with ${academyConfig.coach.title} ${academyConfig.coach.name} at ${academyConfig.name}.`,
}

export default async function BookSessionPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string }>
}) {
  const { payment } = await searchParams
  const user = await requirePortalUser('student', '/dashboard/book-session')

  const payload = await getPayload({ config: configPromise })

  const { docs: coachUsers } = await payload.find({
    collection: 'users',
    where: {
      or: [{ roles: { contains: 'coach' } }, { roles: { contains: 'admin' } }],
    },
    pagination: false, depth: 0, select: { name: true },
  })

  const coaches = coachUsers.map((c) => ({
    id: c.id,
    name: c.name || 'Coach',
  }))

  let availabilityDocs: PrivateAvailability[] = []
  try {
    const res = await payload.find({
      collection: 'coach-availability',
      where: {
        isActive: { equals: true },
      },
      depth: 0,
      pagination: false,
      select: {
        coach: true,
        scheduleDays: true,
        startTime: true,
        endTime: true,
        slotDurationMins: true,
        bufferMins: true,
      },
    })
    availabilityDocs = res.docs
  } catch (err) {
    console.warn('Could not load coach availability:', err)
  }
  const bookableIds = new Set(
    availabilityDocs.map(({ coach }) => (typeof coach === 'string' ? coach : coach?.id)),
  )
  const bookableCoaches = coaches.filter(({ id }) => bookableIds.has(id))
  // Return only blocked time intervals. Never expose another student's booking details.
  const { docs: busy } = await payload.find({
    collection: 'one-on-one-sessions', depth: 0, pagination: false, overrideAccess: true,
    where: {
      or: [{ coach: { in: bookableCoaches.map(c => c.id) } }, { student: { equals: user.id } }],
      status: { in: ['pending_payment', 'confirmed', 'rescheduled'] },
      scheduledAt: { greater_than: new Date(Date.now() - 86400000).toISOString(),
        less_than: new Date(Date.now() + 16 * 86400000).toISOString() },
    },
    select: { coach: true, scheduledAt: true, durationMins: true, student: true },
  })

  return (
    <div className="pb-16 lg:pb-6">
      <BookingClient
        demo={isBookingDemo()}
        busy={busy.map(row => ({ coach: row.student === user.id ? null : String(row.coach),
          start: Date.parse(row.scheduledAt), duration: row.durationMins }))}
        paymentCancelled={payment === 'cancelled'}
        user={{ id: user.id, name: user.name, email: user.email }}
        coaches={bookableCoaches}
        availabilityList={availabilityDocs}
        pricings={sessionPricings}
      />
    </div>
  )
}
