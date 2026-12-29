import type { Payload } from 'payload'
import { DEFAULT_POSITION } from 'chess.js'

export const academySamples = {
  branch: 'Walkthrough Madurai Branch',
  cohort: 'Walkthrough practice cohort',
  classroom: 'Walkthrough Rook Endgame Classroom',
  meeting: 'https://example.invalid/walkthrough-rook-endgame',
  position: '8/5k2/8/8/8/8/5K2/R7 w - - 0 1',
  quiz: 'Walkthrough Chess Fundamentals Quiz',
  fee: 'Walkthrough December Batch Fee',
  guardianNote: 'Practice rook endgames and review knight moves before the next lesson.',
  guardian: { name: 'Walkthrough Guardian', email: 'guardian@example.invalid', password: 'WalkthroughGuardian@2026' },
  pairingNames: ['Anika Shah', 'Vikram Rao', 'Divya Iyer', 'Kiran Das'],
} as const

export async function seedAcademyFixtures(payload: Payload, student: string, coach: string) {
  const sample = academySamples
  const { docs: [existingBranch] } = await payload.find({
    collection: 'branches', where: { name: { equals: sample.branch } }, limit: 1, depth: 0,
  })
  const branch = existingBranch ?? await payload.create({
    collection: 'branches', data: { name: sample.branch, location: 'Madurai' },
  })
  const { docs: [existingBatch] } = await payload.find({
    collection: 'batches', where: { name: { equals: sample.cohort } }, limit: 1, depth: 0,
  })
  const data = { name: sample.cohort, branch: branch.id, level: 'intermediate' as const, isActive: true,
    coaches: [coach], students: [student], scheduleDays: ['saturday' as const], timing: '10:00 AM – 11:30 AM IST' }
  const batch = existingBatch
    ? await payload.update({ collection: 'batches', id: existingBatch.id, data })
    : await payload.create({ collection: 'batches', data })

  const { docs: [existingGuardian] } = await payload.find({
    collection: 'users', where: { email: { equals: sample.guardian.email } }, limit: 1, depth: 0,
  })
  const guardian = existingGuardian ?? await payload.create({
    collection: 'users', data: { ...sample.guardian, roles: ['user'] },
  })
  await payload.update({
    collection: 'users', id: student, data: { guardians: [guardian.id], guardianReportNote: sample.guardianNote },
  })

  const { totalDocs: quizCount } = await payload.count({ collection: 'quizzes', where: { title: { equals: sample.quiz } } })
  if (!quizCount) await payload.create({
    collection: 'quizzes', data: { title: sample.quiz, batch: batch.id, published: true, questions: [
      { prompt: 'Which piece moves in an L shape?', optionA: 'Knight', optionB: 'Rook', optionC: 'King', optionD: 'Pawn', answer: 'A' },
      { prompt: 'Which piece can castle with the king?', optionA: 'Queen', optionB: 'Rook', optionC: 'Bishop', optionD: 'Pawn', answer: 'B' },
    ] },
  })
  const { totalDocs: classroomCount } = await payload.count({ collection: 'classrooms', where: { title: { equals: sample.classroom } } })
  if (!classroomCount) await payload.create({
    collection: 'classrooms', data: { title: sample.classroom, batch: batch.id, coach, active: true,
      startsAt: '2030-12-14T04:30:00.000Z', videoUrl: sample.meeting, fen: DEFAULT_POSITION },
  })
  const { totalDocs: feeCount } = await payload.count({ collection: 'academy-fees', where: {
    student: { equals: student }, title: { equals: sample.fee },
  } })
  if (!feeCount) await payload.create({
    collection: 'academy-fees', data: { student, title: sample.fee, amount: 600, currency: 'INR',
      dueOn: '2025-12-01', status: 'outstanding' },
  })
}
