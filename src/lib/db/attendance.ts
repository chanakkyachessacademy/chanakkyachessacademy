import type { LocalAttendanceItem } from './index'
import { deletePortalEntry, getPortalEntry, listPortalEntries, savePortalEntry, type LocalIdentity } from './portal'

type QueueItem = LocalAttendanceItem & {
  operationId: string
  expectedVersion: string | null
  attempts: number
  nextAttempt: number
  issue?: string
  paused?: boolean
}

export const attendanceKey = (batchId: string, date: string) => `attendance:${batchId}:${date}`

export async function queueAttendance(identity: LocalIdentity, data: LocalAttendanceItem, expectedVersion: string | null) {
  const item: QueueItem = { ...data, expectedVersion, operationId: crypto.randomUUID(), attempts: 0, nextAttempt: 0 }
  await savePortalEntry(identity, attendanceKey(data.batchId, data.sessionDate), 'attendance', item)
}

export function pendingAttendance(identity: LocalIdentity, batchId: string, date: string) {
  return getPortalEntry<QueueItem>(identity, attendanceKey(batchId, date))
}

export async function syncAttendance(identity: LocalIdentity, manual = false) {
  async function run() {
    const entries = listPortalEntries(identity, 'attendance')
    const syncedKeys: string[] = []
    const blockedKeys: string[] = []
    let issue: string | undefined
    if (navigator.onLine) for (const entry of await entries.toArray()) {
      const item = entry.data as QueueItem
      if (item.paused) {
        blockedKeys.push(entry.key)
        issue ??= item.issue
        continue
      }
      if (!manual && Date.now() < item.nextAttempt) continue

      let status = 0
      let message = 'Pending sync. Check the connection or try again.'
      try {
        const response = await fetch('/routes/attendance/mark-batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...item, owner: identity.owner }),
          signal: AbortSignal.timeout(12000),
        })
        status = response.status
        if (!response.ok) message = (await response.json().catch(() => ({}))).error || message
      } catch {
        // Keep the same operation ID when the outcome was uncertain.
      }
      const current = await getPortalEntry<QueueItem>(identity, entry.key)
      if (current?.data.operationId !== item.operationId) continue
      if (status === 200) {
        await deletePortalEntry(identity, entry.key)
        syncedKeys.push(entry.key)
      } else {
        const paused = status >= 400 && status < 500 && status !== 408 && status !== 429
        if (paused) blockedKeys.push(entry.key)
        const attempts = item.attempts + 1
        issue = message
        await savePortalEntry(identity, entry.key, 'attendance', {
          ...item, attempts, issue, paused, nextAttempt: Date.now() + Math.min(300000, 5000 * 2 ** Math.min(attempts, 6)),
        })
      }
    }
    return { synced: syncedKeys.length, syncedKeys, blockedKeys, issue, pending: await entries.count() }
  }

  return navigator.locks
    ? navigator.locks.request(`academy-attendance:${identity.owner}`, run)
    : run()
}
