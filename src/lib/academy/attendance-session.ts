import { createHash } from 'node:crypto'
import type { PayloadRequest, Where } from 'payload'
import { academyDate } from '@/lib/academy/calendar'
import type { AttendanceRecord, AttendanceSession } from '@/payload-types'

export function academyAttendanceDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || new Date(value).toJSON()?.slice(0, 10) !== value) return null
  const start = new Date(value + 'T00:00:00+05:30')
  return { start, end: new Date(start.getTime() + 86_400_000 - 1), day: academyDate(start) }
}

export function attendanceFingerprint(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

export function attendanceVersion(session: AttendanceSession | null, records: AttendanceRecord[]) {
  return session ? attendanceFingerprint([
    session.id, session.updatedAt,
    records.map(record => [record.id, record.updatedAt]).sort(([a], [b]) => a.localeCompare(b)),
  ]) : null
}

export async function attendanceSession(req: PayloadRequest, batch: string, day: NonNullable<ReturnType<typeof academyAttendanceDay>>) {
  const where: Where = {
    batch: { equals: batch },
    sessionDate: { greater_than_equal: day.start.toISOString(), less_than_equal: day.end.toISOString() },
  }
  const options = { req, user: req.user!, overrideAccess: false as const, depth: 0 }
  const { docs } = await req.payload.find({ ...options, collection: 'attendance-sessions', pagination: false, where, limit: 2 })
  const session = docs[0] ?? null
  const records = session ? (await req.payload.find({
    ...options, collection: 'attendance-records', where: { session: { equals: session.id } }, pagination: false,
  })).docs : []
  return { session, records, version: attendanceVersion(session, records), duplicateSessions: docs.length > 1 }
}
