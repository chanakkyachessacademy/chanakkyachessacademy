import type { PayloadRequest } from 'payload'

export async function activeStudentBatchIds(req: PayloadRequest) {
  if (!req.user) return []
  // The roster field is staff-only. Query it internally for this account and return just batch IDs.
  const { docs } = await req.payload.find({
    collection: 'batches',
    where: { isActive: { equals: true }, students: { equals: req.user.id } },
    select: { name: true },
    depth: 0,
    pagination: false,
    req,
    overrideAccess: true,
  })
  return docs.map(({ id }) => id)
}
