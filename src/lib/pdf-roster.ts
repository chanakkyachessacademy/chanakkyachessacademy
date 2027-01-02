import { coachRoster } from '@/access/coach-roster'
import type { User } from '@/payload-types'
import { createLocalReq, type Payload } from 'payload'

export async function pdfRoster(payload: Payload, user: User) {
  const ids = await coachRoster(await createLocalReq({ user }, payload))
  if (!ids.length) return []
  // Private student fields are restricted to the coach's current active batches.
  const { docs } = await payload.find({
    collection: 'users',
    overrideAccess: true,
    depth: 0,
    pagination: false,
    sort: 'name',
    where: { id: { in: ids }, roles: { equals: 'user' } },
    select: { name: true, email: true, trainingGroup: true, worksheetApproved: true },
  })
  return docs.map((s) => ({
    id: s.id,
    name: s.name || s.email,
    groups: s.trainingGroup ?? [],
    approved: s.worksheetApproved === true,
  }))
}
