import type { Payload } from 'payload'
import type { User } from '@/payload-types'
import { studentSummary } from './student-summary'

export function rosterId(value: string | { id: string }) {
  return typeof value === 'string' ? value : value.id
}

export async function coachRosterSummaries(
  payload: Payload,
  user: User,
  filter: { batch?: string; ids?: string[] },
) {
  if (!user.roles.includes('coach') || filter.ids?.length === 0) return []
  const batches = await payload.find({
    collection: 'batches',
    user,
    overrideAccess: false,
    where: {
      isActive: { equals: true },
      coaches: { equals: user.id },
      ...(filter.batch ? { id: { equals: filter.batch } } : {}),
    },
    depth: 0,
    pagination: false,
    select: { students: true },
  })
  const allowed = new Set(batches.docs.flatMap((batch) => (batch.students ?? []).map(rosterId)))
  const ids = filter.ids ? filter.ids.filter((id) => allowed.has(id)) : [...allowed]
  if (!ids.length) return []
  // Users restrict direct reads. Only resolve verified members of this coach's active batches.
  const students = await payload.find({
    collection: 'users',
    overrideAccess: true,
    where: { id: { in: ids }, roles: { equals: 'user' } },
    depth: 0,
    pagination: false,
    sort: 'name',
    select: { name: true, chessProfile: true },
  })
  return students.docs.map(({ id, name, chessProfile }) => ({
    id,
    name: name || 'Student',
    summary: studentSummary(chessProfile),
  }))
}
