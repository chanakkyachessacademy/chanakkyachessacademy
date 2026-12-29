import type { Payload, Where } from 'payload'
import type { Course, User } from '@/payload-types'
import { getVideoAccess } from './video-access'
import { lessonCompletionPercent } from './student-learning'

function relationshipId<T extends string | { id: string }>(value: T) {
  return typeof value === 'string' ? value : value.id
}

async function available<T>(section: string, query: () => Promise<T>) {
  try {
    return await query()
  } catch (error) {
    console.error(`Dashboard ${section} unavailable`, error)
    return null
  }
}

export async function getStudentDashboard(payload: Payload, user: User, now = Date.now()) {
  const access = { user, overrideAccess: false as const }
  const ownUser = { user: { equals: user.id } }
  const ownStudent = { student: { equals: user.id } }
  const count = async (
    collection: 'puzzle-attempts' | 'attendance-records' | 'game-reviews',
    where: Where,
  ) => (await payload.count({ ...access, collection, where })).totalDocs

  const [puzzles, attendance, learning, sessions, batches, reviews, homework] = await Promise.all([
    available('puzzles', async () => {
      const [total, solved, rated] = await Promise.all([
        count('puzzle-attempts', ownUser),
        count('puzzle-attempts', { ...ownUser, solved: { equals: true } }),
        payload.find({
          ...access,
          collection: 'puzzle-attempts',
          where: { ...ownUser, ratingAfter: { exists: true, not_equals: null } },
          select: { ratingAfter: true },
          sort: ['-createdAt', '-id'],
          limit: 1,
          depth: 0,
        }),
      ])
      return { total, solved, rating: rated.docs[0]?.ratingAfter ?? null }
    }),
    available('attendance', async () => {
      const [total, attended] = await Promise.all([
        count('attendance-records', ownStudent),
        count('attendance-records', { ...ownStudent, status: { in: ['present', 'late'] } }),
      ])
      return { total, attended }
    }),
    available('courses', async () => {
      const [progress, courses, enrolments] = await Promise.all([
        payload.find({
          ...access,
          collection: 'progress',
          where: ownUser,
          sort: ['-updatedAt', '-id'],
          depth: 0,
          pagination: false,
          select: { course: true, videoClass: true, completedAt: true, watchPercent: true },
        }),
        payload.find({
          ...access,
          collection: 'courses',
          where: { isPublished: { equals: true } },
          select: { title: true, slug: true, level: true, isPremium: true, estimatedHours: true, modules: true },
          sort: ['order', 'title', 'id'],
          depth: 0,
          pagination: false,
        }),
        payload.find({
          ...access, collection: 'course-enrolments', where: ownStudent,
          select: { course: true }, sort: '-createdAt', depth: 0, pagination: false,
        }),
      ])
      const eligible = courses.docs.filter(course =>
        !getVideoAccess({ isPremium: course.isPremium, difficulty: course.level }, user),
      )
      const courseMap = new Map(eligible.map(course => [course.id, course]))
      const lessons = new Map(eligible.map(course => [course.id, getLessonIds(course)]))
      const resumeProgress = progress.docs.find(record => record.course && record.videoClass &&
        lessons.get(relationshipId(record.course))?.has(relationshipId(record.videoClass)),
      )
      const resume = resumeProgress?.course ? courseMap.get(relationshipId(resumeProgress.course)) : undefined
      const level = user.plan === 'advanced' || user.plan === 'intermediate' ? user.plan : 'beginner'
      const joined = enrolments.docs.map(entry => courseMap.get(relationshipId(entry.course))).find(Boolean)
      const course = joined ?? resume ?? eligible.find(candidate => candidate.level === level) ?? eligible[0]
      const lessonIds = course ? lessons.get(course.id) : undefined
      const completedIds = new Set(progress.docs
        .flatMap(record => record.videoClass &&
          (record.completedAt || (record.watchPercent ?? 0) >= lessonCompletionPercent)
          ? [relationshipId(record.videoClass)]
          : []))
      const total = lessonIds?.size ?? 0
      const completed = [...(lessonIds ?? [])].filter(id => completedIds.has(id)).length
      return {
          course,
          enrolled: Boolean(joined),
          resume: Boolean(resume && resume.id === course?.id),
          total,
          completed,
        }
    }),
    available('sessions', async () => (await payload.find({
      ...access,
      collection: 'one-on-one-sessions',
      where: {
        ...ownStudent,
        scheduledAt: { greater_than_equal: new Date(now).toISOString() },
        status: { in: ['pending_payment', 'confirmed', 'rescheduled'] },
      },
      sort: ['scheduledAt', 'id'],
      depth: 0,
      pagination: false,
    })).docs),
    available('batches', async () => (await payload.find({
      ...access,
      collection: 'batches',
      where: {
        isActive: { equals: true },
        // Batch access already scopes student reads. Staff can query the roster field directly.
        ...(user.roles?.some(role => role === 'coach' || role === 'admin')
          ? { students: { equals: user.id } }
          : {}),
      },
      select: { name: true, level: true, scheduleDays: true, timing: true },
      sort: ['name', 'id'],
      depth: 0,
      pagination: false,
    })).docs),
    available('reviews', async () => {
      const [pending, inReview, completed] = await Promise.all([
        count('game-reviews', { ...ownStudent, status: { equals: 'pending' } }),
        count('game-reviews', { ...ownStudent, status: { equals: 'in-review' } }),
        count('game-reviews', { ...ownStudent, status: { equals: 'completed' } }),
      ])
      return { pending, inReview, completed }
    }),
    available('homework', async () => (await payload.find({
      ...access,
      collection: 'homework',
      where: ownStudent,
      sort: ['dueAt', 'id'],
      depth: 0,
      pagination: false,
    })).docs),
  ])

  return { puzzles, attendance, learning, sessions, batches, reviews, homework, now }
}

function getLessonIds(course: Pick<Course, 'modules'>) {
  return new Set((course.modules ?? []).flatMap(module => (module.lessons ?? []).map(relationshipId)))
}
