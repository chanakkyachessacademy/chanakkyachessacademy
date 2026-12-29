import { createHash } from 'node:crypto'
import type { Payload } from 'payload'
import { academyDate } from './calendar'

export { academyDate } from './calendar'

function id(key: string) {
  return createHash('sha256').update(key).digest('hex').slice(0, 24)
}

export function previousAcademyMonth(now: Date) {
  const month = academyDate(now).slice(0, 7)
  const end = new Date(month + '-01T00:00:00+05:30')
  const prior = academyDate(new Date(end.getTime() - 1)).slice(0, 7)
  return { month: prior, from: new Date(prior + '-01T00:00:00+05:30').toISOString(), to: end.toISOString() }
}

const reference = (item: string | { id: string }) => typeof item === 'string' ? item : item.id

export async function maintainAcademyRecords(payload: Payload, now: Date) {
  const today = academyDate(now)
  const month = today.slice(0, 7)
  const reminderDate = academyDate(new Date(now.getTime() + 3 * 86400_000))
  const previous = previousAcademyMonth(now)
  const models = payload.db.collections
  let feesCreated = 0, reminders = 0, reports = 0

  const schedules = await payload.find({
    collection: 'academy-fee-schedules', depth: 0, pagination: false,
    where: { active: { equals: true }, startsIn: { less_than_equal: month } },
  })
  for (const schedule of schedules.docs) {
    const dueOn = month + '-' + String(schedule.dueDay).padStart(2, '0')
    const created = await models['academy-fees'].updateOne({ _id: id(`fee:${schedule.id}:${month}`) }, {
      $setOnInsert: { student: reference(schedule.student), title: `${schedule.title} (${month})`,
        amount: Math.round(schedule.amount * 100) / 100, currency: schedule.currency, dueOn, status: 'outstanding' },
    }, { upsert: true })
    feesCreated += created.upsertedCount
  }

  const dues = await payload.find({
    collection: 'academy-fees', depth: 0, pagination: false,
    where: { status: { equals: 'outstanding' }, dueOn: { greater_than_equal: today, less_than_equal: reminderDate } },
    select: { student: true, title: true, dueOn: true },
  })
  for (const fee of dues.docs) {
    const created = await models.notifications.updateOne({ _id: id(`fee-reminder:${fee.id}`) }, {
      $setOnInsert: { user: reference(fee.student), type: 'payment', message: `${fee.title} is due ${fee.dueOn}.`,
        link: '/dashboard/fees', isRead: false },
    }, { upsert: true })
    reminders += created.upsertedCount
  }
  const renewals = await payload.find({
    collection: 'users', depth: 0, pagination: false,
    where: { isPremium: { equals: true }, subscriptionExpiresAt: { greater_than: now.toISOString(),
      less_than_equal: new Date(now.getTime() + 3 * 86400_000).toISOString() } },
    select: { subscriptionExpiresAt: true },
  })
  for (const user of renewals.docs) {
    if (!user.subscriptionExpiresAt) continue
    const created = await models.notifications.updateOne({ _id: id(`renewal:${user.id}:${user.subscriptionExpiresAt}`) }, {
      $setOnInsert: { user: user.id, type: 'payment',
        message: `Your academy membership expires on ${academyDate(new Date(user.subscriptionExpiresAt))}.`, link: '/plans', isRead: false },
    }, { upsert: true })
    reminders += created.upsertedCount
  }

  const students = await payload.find({
    collection: 'users', depth: 0, pagination: false,
    where: { guardians: { exists: true } }, select: { guardians: true },
  })
  for (const student of students.docs) {
    if (!student.guardians?.length) continue
    const reportId = id(`guardian-report:${student.id}:${previous.month}`)
    // Imported snapshots can have different IDs but share the unique student/month key.
    if (await models['guardian-reports'].exists({ student: student.id, month: previous.month })) continue
    const createdAt = { greater_than_equal: previous.from, less_than: previous.to }
    const [attendance, puzzles, quizzes, ratings] = await Promise.all([
      payload.count({ collection: 'attendance-records', where: { student: { equals: student.id },
        sessionDate: createdAt, status: { in: ['present', 'late'] } } }),
      payload.count({ collection: 'puzzle-attempts', where: { user: { equals: student.id }, createdAt, solved: { equals: true } } }),
      payload.count({ collection: 'quiz-attempts', where: { student: { equals: student.id }, createdAt } }),
      payload.find({ collection: 'puzzle-attempts', depth: 0, limit: 1, sort: '-createdAt', select: { ratingAfter: true },
        where: { user: { equals: student.id }, createdAt: { less_than: previous.to },
          ratingAfter: { exists: true, not_equals: null } } }),
    ])
    const created = await models['guardian-reports'].updateOne({ _id: reportId }, {
      $setOnInsert: { student: student.id, month: previous.month, classesAttended: attendance.totalDocs,
        puzzlesSolved: puzzles.totalDocs, quizzesCompleted: quizzes.totalDocs, puzzleRating: ratings.docs[0]?.ratingAfter },
    }, { upsert: true })
    reports += created.upsertedCount
  }
  return { feesCreated, reminders, reports }
}
