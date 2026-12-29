import type { PayloadRequest } from 'payload'

export async function coachRoster(req: PayloadRequest) {
  if (!req.user?.roles.includes('coach')) return []
  const { docs } = await req.payload.find({
    collection: 'batches',
    where: { coaches: { equals: req.user.id }, isActive: { equals: true } },
    depth: 0,
    pagination: false,
    select: { students: true },
    req,
    overrideAccess: false,
  })
  return docs.flatMap(({ students }) => (students ?? []).map((student) => typeof student === 'string' ? student : student.id))
}
