import type { PayloadRequest } from 'payload'
import { getPortal } from '@/lib/portal'

export async function coachManagedBranches(req: PayloadRequest) {
  if (!req.user || getPortal(req.user) !== 'coach') return []
  // Only admins can query the managers field directly. Return names and IDs for this coach's assignments.
  const { docs } = await req.payload.find({
    collection: 'branches', req,
    where: { managers: { equals: req.user.id } },
    select: { name: true }, depth: 0, pagination: false, overrideAccess: true,
  })
  return docs
}
