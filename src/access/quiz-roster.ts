import type { PayloadRequest, Where } from 'payload'
import { getPortal } from '@/lib/portal'

export async function quizBatches(req: PayloadRequest) {
  if (!req.user || getPortal(req.user) !== 'coach') return []
  const result = await req.payload.find({
    collection: 'batches',
    req,
    user: req.user,
    overrideAccess: false,
    where: { coaches: { equals: req.user.id }, isActive: { equals: true } },
    depth: 0,
    pagination: false,
    select: { students: true },
  })
  return result.docs
}

export async function coachQuizAttempts(req: PayloadRequest): Promise<Where | false> {
  const batches = await quizBatches(req)
  if (!batches.length || !req.user) return false
  const quizzes = await req.payload.find({
    collection: 'quizzes',
    req,
    user: req.user,
    overrideAccess: false,
    where: { batch: { in: batches.map((b) => b.id) }, published: { equals: true } },
    depth: 0,
    pagination: false,
    select: { batch: true },
  })
  // Match each quiz to its own current roster, including when a coach has several batches.
  const scopes: Where[] = []
  for (const batch of batches) {
    const students = (batch.students || []).map((s) => (typeof s === 'string' ? s : s.id))
    const ids = quizzes.docs
      .filter((q) => (typeof q.batch === 'string' ? q.batch : q.batch.id) === batch.id)
      .map((q) => q.id)
    if (students.length && ids.length) scopes.push({ quiz: { in: ids }, student: { in: students } })
  }
  return scopes.length ? { or: scopes } : false
}
