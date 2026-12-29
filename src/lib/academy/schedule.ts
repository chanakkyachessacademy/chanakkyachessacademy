import type { Payload, PayloadRequest } from 'payload'
import { bookingDay, privateSlotStarts } from './private-slots'

export const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const
const indiaOffsetMs = 330 * 60_000

// Older batches store only the display range. Never guess a timezone or a missing meridiem.
export function batchTimeDefaults(batch?: {
  timing?: string | null
  startsAtLocal?: string | null
  endsAtLocal?: string | null
} | null) {
  const start = batch?.startsAtLocal || ''
  const end = batch?.endsAtLocal || ''
  if (start || end) return { start, end }
  const match = batch?.timing?.trim().match(
    /^(\d{1,2}):([0-5]\d)\s*(AM|PM)?\s*[-–—]\s*(\d{1,2}):([0-5]\d)\s*(AM|PM)?(?:\s+IST)?$/i,
  )
  if (!match || Boolean(match[3]) !== Boolean(match[6])) return { start, end }
  const clock = (hour: string, minute: string, period?: string) => {
    let h = Number(hour)
    if (period) {
      if (h < 1 || h > 12) return ''
      h = h % 12 + (period.toUpperCase() === 'PM' ? 12 : 0)
    }
    return h > 23 ? '' : String(h).padStart(2, '0') + ':' + minute
  }
  const from = clock(match[1], match[2], match[3])
  const to = clock(match[4], match[5], match[6])
  return from && from < to ? { start: from, end: to } : { start, end }
}
export const isClockTime = (value: unknown): value is string => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3))
export const overlaps = (start: number, end: number, otherStart: number, otherEnd: number) =>
  start < otherEnd && otherStart < end

export async function weeklyConflict(payload: Payload, input: {
  days: string[]; start: string; end: string; coaches: string[]; batchId?: string
}, req?: PayloadRequest) {
  const { docs } = await payload.find({
    collection: 'batches', req, overrideAccess: true, depth: 0, pagination: false,
    where: { isActive: { equals: true }, coaches: { in: input.coaches },
      scheduleDays: { in: input.days }, ...(input.batchId ? { id: { not_equals: input.batchId } } : {}) },
    select: { startsAtLocal: true, endsAtLocal: true },
  })
  return docs.some((batch) => isClockTime(batch.startsAtLocal) && isClockTime(batch.endsAtLocal) &&
    overlaps(minutes(input.start), minutes(input.end), minutes(batch.startsAtLocal), minutes(batch.endsAtLocal)))
}

export async function privateBookingConflict(payload: Payload, coach: string, student: string, timestamp: string, duration: number) {
  const start = Date.parse(timestamp)
  const end = start + duration * 60_000
  const { docs: existing } = await payload.find({
    collection: 'one-on-one-sessions', depth: 0, pagination: false,
    where: {
      or: [{ coach: { equals: coach } }, { student: { equals: student } }],
      status: { in: ['pending_payment', 'confirmed', 'rescheduled'] },
      scheduledAt: { less_than: new Date(end).toISOString(), greater_than: new Date(start - 24 * 3600_000).toISOString() },
    },
    select: { scheduledAt: true, durationMins: true },
  })
  if (existing.some((booking) => Date.parse(booking.scheduledAt) + booking.durationMins * 60_000 > start)) return true

  const { docs: batches } = await payload.find({
    collection: 'batches', depth: 0, pagination: false,
    where: { isActive: { equals: true }, or: [{ coaches: { equals: coach } }, { students: { equals: student } }] },
    select: { startsAtLocal: true, endsAtLocal: true, scheduleDays: true },
  })
  const localStart = start + indiaOffsetMs
  const localEnd = end + indiaOffsetMs
  const startDay = Math.floor(localStart / 86400_000) * 86400_000
  for (let day = startDay; day < localEnd; day += 86400_000) {
    const weekday = weekdays[new Date(day).getUTCDay()]
    if (batches.some((batch) => batch.scheduleDays?.includes(weekday) &&
      isClockTime(batch.startsAtLocal) && isClockTime(batch.endsAtLocal) &&
      overlaps(localStart, localEnd, day + minutes(batch.startsAtLocal) * 60_000, day + minutes(batch.endsAtLocal) * 60_000))) return true
  }
  return false
}

export async function privateBookingAvailable(payload: Payload, coach: string, timestamp: string, duration: number) {
  const start = new Date(timestamp)
  const localTime = new Date(start.getTime() + indiaOffsetMs).toISOString()
  if (localTime.slice(17, 23) !== '00.000') return false
  const { docs } = await payload.find({
    collection: 'coach-availability', depth: 0, pagination: false,
    where: { coach: { equals: coach }, isActive: { equals: true } },
  })
  return privateSlotStarts(docs, coach, bookingDay(start), duration).includes(localTime.slice(11, 16))
}
