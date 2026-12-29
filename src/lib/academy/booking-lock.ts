import { randomUUID } from 'node:crypto'
import type { Payload } from 'payload'

// Serialise the last conflict check and session write across checkout workers.
// Lock both calendars in the same order, including for overlapping start times.
export async function withBookingLock<T>(
  payload: Payload, coach: string, student: string, save: () => Promise<T>,
): Promise<T> {
  const db = payload.db.collections['one-on-one-sessions'].db.db
  if (!db) throw new Error('Booking database unavailable')
  const locks = db.collection<{ _id: string; owner: string; expires: Date }>('private-calendar-locks')
  const owner = randomUUID()
  const keys = [...new Set([coach, student])].sort()
  const deadline = Date.now() + 5000
  try {
    for (const key of keys) {
      for (;;) {
        try {
          await locks.updateOne(
            { _id: key, expires: { $lte: new Date() } },
            { $set: { owner, expires: new Date(Date.now() + 120000) } },
            { upsert: true },
          )
          break
        } catch (error) {
          if ((error as { code?: number })?.code !== 11000 || Date.now() >= deadline) throw error
          await new Promise(resolve => setTimeout(resolve, 50))
        }
      }
    }
    return await save()
  } finally {
    await locks.deleteMany({ _id: { $in: keys }, owner })
  }
}
