// @vitest-environment node

import { renderToPipeableStream } from 'react-dom/server'
import { PassThrough } from 'node:stream'

async function renderPage(page: React.ReactNode) {
  const output = new PassThrough()
  const stream = renderToPipeableStream(page, {
    onAllReady() { stream.pipe(output) },
    onError(error) { output.destroy(error instanceof Error ? error : new Error(String(error))) },
  })
  let html = ''
  output.setEncoding('utf8')
  for await (const chunk of output) html += chunk
  return html
}
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import type { User } from '@/payload-types'
import { getStudentDashboard } from '@/lib/student-dashboard'
import { updateHomework } from '@/lib/update-homework'
import DashboardPage from '@/app/(student)/dashboard/page'
import BookingConfirmationPage from '@/app/(student)/dashboard/book-session/confirmation/page'
import GuardianPage from '@/app/(student)/dashboard/guardian/page'
import { BranchSchedules } from '@/components/academy/branch-schedules'
import { blankSimulBoard } from '@/lib/chess/simul'
import { findInvitedSimulBoard } from '@/lib/chess/simul-board-access'
import CoachDashboard from '@/app/(staff)/coach/(panel)/page'
import StudentsPage from '@/app/(staff)/coach/(panel)/students/page'
import { POST as postHomework } from '@/app/routes/homework/route'

vi.mock('server-only', () => ({}))
let currentUser: User
vi.mock('@/lib/auth', () => ({ getCurrentUser: () => currentUser }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  notFound: () => { throw new Error('NOT_FOUND') },
}))

let payload: Payload
let student: User
let coach: User
let outsider: User
let batchId: string
const now = Date.now()
const date = (days: number) => new Date(now + days * 86_400_000).toISOString()
const credentials = (user: User) => ({ user, overrideAccess: false as const, depth: 0 })

beforeAll(async () => {
  payload = await getPayload({ config })
  const createUser = (name: string) => payload.create({
    collection: 'users',
    data: { name, email: `${name}-${now}@example.test`, password: 'TestOnlyPassword123!', roles: ['user'] },
  })
  student = await createUser('Student')
  outsider = await createUser('Outsider')
  const coachAccount = await createUser('Coach')
  await payload.db.updateOne({ collection: 'users', id: coachAccount.id, data: { roles: ['coach'] } })
  coach = await payload.findByID({ collection: 'users', id: coachAccount.id, depth: 0 })
  const batch = await payload.create({
    collection: 'batches',
    data: { name: 'Tactics Group', level: 'beginner', coaches: [coach.id], students: [student.id] },
  })
  batchId = batch.id
}, 60_000)

afterAll(async () => {
  await payload?.destroy()
})

describe('first-release student management', () => {
  it('loads confirmation details only from the student’s own booking record', async () => {
    const booking = await payload.create({ collection: 'one-on-one-sessions', data: {
      coach: coach.id, student: student.id, scheduledAt: date(2), durationMins: 60,
      sessionType: 'general', status: 'confirmed', studentGoals: 'Stored lesson topic',
    } })
    const searchParams = Promise.resolve({ sessionId: booking.id, topic: 'Forged topic' })
    currentUser = student
    const html = await renderPage(await BookingConfirmationPage({ searchParams }))
    expect(html).toContain('Stored lesson topic')
    expect(html).not.toContain('Forged topic')
    currentUser = outsider
    await expect(BookingConfirmationPage({ searchParams })).rejects.toThrow('NOT_FOUND')
    expect(await payload.findByID({ collection: 'one-on-one-sessions', id: booking.id,
      ...credentials(outsider), disableErrors: true })).toBeNull()
    await payload.delete({ collection: 'one-on-one-sessions', id: booking.id })
  })

  it('keeps academy fees private and requires a branch assignment to edit schedules', async () => {
    const fee = await payload.create({ collection: 'academy-fees', data: {
      title: 'Private fee', student: student.id, amount: 100, currency: 'INR', dueOn: '2030-01-01', status: 'outstanding',
    } })
    const fees = await payload.find({ collection: 'academy-fees', ...credentials(outsider), where: { id: { equals: fee.id } } })
    expect(fees.docs).toEqual([])
    const branch = await payload.create({ collection: 'branches', data: { name: `Test branch ${now}` } })
    const group = await payload.create({ collection: 'batches', data: {
      branch: branch.id, name: 'Branch test batch', level: 'beginner', coaches: [coach.id], startsAtLocal: '10:00', endsAtLocal: '11:00',
    } })
    const changes = { collection: 'batches' as const, id: group.id, ...credentials(coach), data: { endsAtLocal: '12:00' } }
    expect((await payload.update(changes)).endsAtLocal).toBe('11:00')
    await payload.update({ collection: 'branches', id: branch.id, data: { managers: [coach.id] } })
    expect((await payload.update({ ...changes, context: { manageBranchSchedule: true } })).endsAtLocal).toBe('12:00')
    await expect(payload.update({ ...changes, ...credentials(outsider), context: { manageBranchSchedule: true } })).rejects.toMatchObject({ status: 403 })
    currentUser = coach
    expect(await renderPage(await BranchSchedules({ portal: 'coach' }))).toContain('Branch test batch')
    await payload.delete({ collection: 'batches', id: group.id })
    await payload.delete({ collection: 'branches', id: branch.id })
    await payload.delete({ collection: 'academy-fees', id: fee.id })
  })

  it('shows guardian reports only for linked students', async () => {
    await payload.update({ collection: 'users', id: student.id, data: {
      guardians: [outsider.id], guardianReportNote: 'Linked student report',
    } })
    currentUser = outsider
    expect(await renderPage(await GuardianPage())).toContain('Linked student report')
    currentUser = student
    await expect(GuardianPage()).rejects.toThrow('NOT_FOUND')
    await payload.update({ collection: 'users', id: student.id, data: { guardians: [], guardianReportNote: null } })
  })

  it('preserves exhibition invitations and limits an occupied board to its players', async () => {
    const key = '521000000000000000000001'
    const board = blankSimulBoard(key, 10)
    const event = await payload.create({ collection: 'simuls', data: {
      title: 'Private exhibition', host: coach.id, hostName: 'Coach', minutes: 10, boards: [board],
    } })
    expect((await findInvitedSimulBoard(event.id, key, student))?.match.key).toBe(key)
    await payload.update({ collection: 'simuls', id: event.id, data: { boards: [{ ...board, opponentId: student.id }] } })
    expect(await findInvitedSimulBoard(event.id, key, outsider)).toBeNull()
    expect((await findInvitedSimulBoard(event.id, key, student))?.match.opponentId).toBe(student.id)
    expect((await findInvitedSimulBoard(event.id, key, coach))?.event.host).toBe(coach.id)
    await payload.delete({ collection: 'simuls', id: event.id })
  })

  it('shows confirmed upcoming bookings for the signed-in coach', async () => {
    const privateStudent = await payload.create({
      collection: 'users',
      data: { name: 'Private Student', email: `private-${now}@example.test`, password: 'TestOnlyPassword123!', roles: ['user'] },
    })
    const createBooking = (coachId: string, day: number, studentGoals: string, status: 'confirmed' | 'cancelled' = 'confirmed') =>
      payload.create({
        collection: 'one-on-one-sessions',
        data: {
          coach: coachId,
          student: privateStudent.id,
          scheduledAt: date(day),
          durationMins: 60,
          sessionType: 'general',
          status,
          studentGoals,
        },
      })
    await createBooking(coach.id, 1, 'Upcoming coach booking')
    await createBooking(coach.id, -1, 'Past coach booking')
    await createBooking(coach.id, 1, 'Cancelled coach booking', 'cancelled')
    await createBooking(outsider.id, 1, 'Unassigned coach booking')

    currentUser = coach
    const markup = await renderPage(await CoachDashboard())
    expect(markup).toContain('Upcoming coach booking')
    expect(markup).toContain('>Private Student</h3>')
    expect(markup).not.toMatch(/Past coach booking|Cancelled coach booking|Unassigned coach booking/)
  })

  it('only accepts authorized assignment, submission, revision, and review transitions', async () => {
    const input = { status: 'assigned' as const, coach: outsider.id, title: 'Annotate the game', instructions: 'Explain move 12.', dueAt: date(1) }
    await expect(payload.create({
      ...credentials(coach),
      collection: 'homework',
      data: { ...input, student: outsider.id },
    })).rejects.toMatchObject({ status: 403 })
    await expect(payload.create({
      ...credentials(student),
      collection: 'homework',
      data: { ...input, student: student.id },
    })).rejects.toMatchObject({ status: 403 })
    const item = await payload.create({
      ...credentials(coach),
      collection: 'homework',
      data: { ...input, student: student.id, status: 'reviewed', feedback: 'Spoofed' },
    })
    expect(item).toMatchObject({ coach: coach.id, student: student.id, status: 'assigned' })
    expect(item.feedback).toBeFalsy()
    expect((await payload.find({ ...credentials(outsider), collection: 'homework' })).docs).toHaveLength(0)
    await expect(updateHomework(payload, outsider, item.id, 'submit', 'Spoofed')).rejects.toMatchObject({ status: 404 })
    await expect(payload.update({
      ...credentials(student), collection: 'homework', id: item.id,
      data: { coach: outsider.id, feedback: 'Spoofed', status: 'reviewed' },
    })).rejects.toMatchObject({ status: 403 })
    await expect(updateHomework(payload, student, item.id, 'reviewed', 'Spoofed')).rejects.toMatchObject({ status: 403 })

    const submissions = await Promise.allSettled([
      updateHomework(payload, student, item.id, 'submit', '1. e4 {Controls the centre}'),
      updateHomework(payload, student, item.id, 'submit', '1. d4 {Occupies the centre}'),
    ])
    expect(submissions.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
    await updateHomework(payload, coach, item.id, 'needs-revision', 'Explain the reply.')
    await updateHomework(payload, student, item.id, 'submit', '1. e4 e5 {Black contests the centre}')
    await updateHomework(payload, coach, item.id, 'reviewed', 'Good explanation.')
    await expect(updateHomework(payload, student, item.id, 'submit', 'Late edit')).rejects.toMatchObject({ status: 403 })
    const reviewed = await payload.findByID({ ...credentials(student), collection: 'homework', id: item.id })
    expect(reviewed).toMatchObject({ status: 'reviewed', feedback: 'Good explanation.', coach: coach.id })

    await payload.update({ collection: 'batches', id: batchId, data: { students: [] } })
    await expect(updateHomework(payload, coach, item.id, 'reviewed', 'After transfer')).rejects.toMatchObject({ status: 404 })
    await payload.update({ collection: 'batches', id: batchId, data: { students: [student.id] } })
  })

  it('saves and clears a manual age group only for an assigned student', async () => {
    currentUser = coach
    const { token } = await payload.login({
      collection: 'users',
      data: { email: coach.email, password: 'TestOnlyPassword123!' },
    })
    const save = (id: string, ageGroup: string) => postHomework(new Request('http://localhost/routes/homework', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: new URLSearchParams({ action: 'profile', student: id, ageGroup, rating: '1200', source: 'FIDE' }),
    }))
    expect((await save(outsider.id, 'U11')).status).toBe(403)
    expect((await save(student.id, ' U11 ')).status).toBe(200)
    expect(await renderPage(await StudentsPage())).toContain('U11 · FIDE 1200')
    expect((await save(student.id, '')).status).toBe(200)
    const html = await renderPage(await StudentsPage())
    expect(html).not.toContain('U11 · FIDE 1200')
    expect(html).toContain('FIDE 1200')
  })

  it('assigns and submits homework from the coach and student entry points', async () => {
    const send = async (user: User, fields: Record<string, string>) => {
      const { token } = await payload.login({
        collection: 'users',
        data: { email: user.email, password: 'TestOnlyPassword123!' },
      })
      return postHomework(new Request('http://localhost/routes/homework', {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(fields).toString(),
      }))
    }
    const title = 'Solve the daily puzzle'
    const dueDate = date(2).slice(0, 10)
    const response = await send(coach, {
      action: 'assign', student: student.id, title, dueDate, instructions: 'Explain the first move.',
    })
    expect(response.status).toBe(200)
    const { docs: items } = await payload.find({
      ...credentials(student), collection: 'homework', where: { student: { equals: student.id } }, pagination: false,
    })
    const item = items.find(row => row.title === title)!
    expect(item).toBeDefined()
    expect(item.dueAt).toBe(`${dueDate}T18:29:59.999Z`)

    currentUser = coach
    expect(await renderPage(await StudentsPage())).toContain(title)
    currentUser = student
    expect(await renderPage(await DashboardPage({ searchParams: Promise.resolve({}) }))).toContain(title)
    expect((await send(student, { action: 'submit', id: item.id, submission: 'The move creates a fork.' })).status).toBe(200)
    expect((await send(coach, { action: 'reviewed', id: item.id, feedback: 'Correct.' })).status).toBe(200)
  })

  it('assigns chess puzzle homework with FEN, renders the board for coach and student, and accepts student answers', async () => {
    const send = async (user: User, fields: Record<string, string>) => {
      const { token } = await payload.login({
        collection: 'users',
        data: { email: user.email, password: 'TestOnlyPassword123!' },
      })
      return postHomework(new Request('http://localhost/routes/homework', {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(fields).toString(),
      }))
    }

    const dueDate = date(3).slice(0, 10)
    const invalidRes = await send(coach, {
      action: 'assign',
      student: student.id,
      title: 'Invalid FEN puzzle',
      fen: 'not-a-valid-fen',
      dueDate,
      instructions: 'Find mate in 1.',
    })
    expect(invalidRes.status).toBe(400)

    const puzzleFen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
    const puzzleTitle = 'Find Mate in 1 (Scholar pattern)'
    const assignRes = await send(coach, {
      action: 'assign',
      student: student.id,
      title: puzzleTitle,
      fen: `  ${puzzleFen}  `,
      dueDate,
      instructions: 'Find the winning move for White.',
    })
    expect(assignRes.status).toBe(200)

    const { docs: puzzleItems } = await payload.find({
      ...credentials(student),
      collection: 'homework',
      where: { student: { equals: student.id } }, pagination: false,
    })
    const puzzleItem = puzzleItems.find(row => row.title === puzzleTitle)!
    expect(puzzleItem).toBeDefined()
    expect(puzzleItem.fen).toBe(puzzleFen)

    currentUser = coach
    const coachHtml = await renderPage(await StudentsPage())
    expect(coachHtml).toContain(puzzleTitle)
    expect(coachHtml).toContain('Board Puzzle')

    currentUser = student
    const studentHtml = await renderPage(await DashboardPage({ searchParams: Promise.resolve({}) }))
    expect(studentHtml).toContain(puzzleTitle)
    expect(studentHtml).toContain(`data-position="${puzzleFen}"`)
    expect(studentHtml).toContain('Puzzle answer (moves or explanation)')

    expect((await send(student, { action: 'submit', id: puzzleItem.id, submission: '1. Qxf7#' })).status).toBe(200)
    currentUser = coach
    const submittedHtml = await renderPage(await StudentsPage())
    expect(submittedHtml).toContain(`data-position="${puzzleFen}"`)
    expect(submittedHtml).toContain('White to move')

    expect((await send(coach, { action: 'reviewed', id: puzzleItem.id, feedback: 'Spot on! Checkmate on f7.' })).status).toBe(200)

    const reviewed = await payload.findByID({ ...credentials(student), collection: 'homework', id: puzzleItem.id })
    expect(reviewed).toMatchObject({
      fen: puzzleFen,
      submission: '1. Qxf7#',
      feedback: 'Spot on! Checkmate on f7.',
      status: 'reviewed',
    })
  })

  it('uses the latest eligible course and counts each completed lesson once', async () => {
    const makeCourse = (title: string, isPublished: boolean) => payload.db.create({
      collection: 'courses',
      data: {
        title, slug: title.toLowerCase(), isPublished, level: 'beginner',
        modules: [{ moduleTitle: 'Lessons', lessons: [batchId, batchId, coach.id] }],
      },
    })
    const active = await makeCourse('Active', true)
    const newer = await makeCourse('Newer', true)
    const hidden = await makeCourse('Hidden', false)
    for (const [course, videoClass, watchPercent, updatedAt] of [
      [newer.id, batchId, 85, date(-3)],
      [active.id, batchId, 90, date(-2)],
      [active.id, coach.id, 85, date(-1)],
      [hidden.id, batchId, 100, date(0)],
    ] as const) {
      await payload.db.create({
        collection: 'progress',
        data: { user: student.id, course, videoClass, watchPercent, updatedAt },
      })
    }

    const { learning } = await getStudentDashboard(payload, student, now)
    expect(learning).toMatchObject({ course: { id: active.id }, resume: true, total: 2, completed: 1 })
    const empty = await getStudentDashboard(payload, outsider, now)
    expect(empty.learning).toMatchObject({ resume: false, total: 2, completed: 0 })
  })

  it('distinguishes empty dashboard data, real totals, missing fields, and failed reads', async () => {
    currentUser = outsider
    const emptyHtml = await renderPage(await DashboardPage({ searchParams: Promise.resolve({}) }))
    expect(emptyHtml).toContain('No puzzle attempts yet')
    expect(emptyHtml).toContain('No sessions recorded')
    expect(emptyHtml).toContain('No active batches assigned.')
    expect(emptyHtml).toContain('No upcoming 1-on-1 sessions')

    // Seed historical rows through the adapter to exercise real Mongo filters without UI validation.
    const rows = Array.from({ length: 205 }, (_, index) => index)
    for (const index of rows) {
      const session = await payload.db.create({
        collection: 'attendance-sessions',
        data: { batch: batchId, sessionDate: date(-index - 1), coach: coach.id },
      })
      await Promise.all([
        payload.db.create({ collection: 'puzzle-attempts', data: {
          user: student.id, puzzle: batchId, solved: index < 202,
          createdAt: new Date(now - (205 - index) * 1000).toISOString(),
          ...(index === 201 ? { ratingAfter: 1268 } : index === 202 ? { ratingAfter: null } : {}),
        } }),
        payload.db.create({ collection: 'attendance-records', data: {
          student: student.id, session: session.id, status: index < 201 ? 'present' : index === 201 ? 'late' : 'absent',
        } }),
      ])
    }
    await Promise.all([
      payload.db.create({ collection: 'batches', data: { name: 'Endgames Group', level: 'beginner', students: [student.id], isActive: true } }),
      payload.db.create({ collection: 'batches', data: { name: 'Hidden Group', level: 'beginner', students: [outsider.id], isActive: true } }),
      ...[-1, 2, 1].map(days => payload.db.create({
        collection: 'one-on-one-sessions',
        data: {
          student: student.id, coach: coach.id, scheduledAt: date(days), status: 'confirmed',
          sessionType: 'general', ...(days === 2 ? { durationMins: 45, amount: 0 } : {}),
        },
      })),
      ...['pending', 'in-review', 'completed', 'completed', 'completed', 'completed'].map(status => (
        payload.db.create({ collection: 'game-reviews', data: { student: student.id, game: batchId, status } })
      )),
      payload.db.create({ collection: 'homework', data: {
        student: student.id, coach: coach.id, title: 'Past due assignment', instructions: 'Explain move 12.',
        dueAt: date(-1), status: 'assigned',
      } }),
    ])

    const result = await getStudentDashboard(payload, student, now)
    expect(result.puzzles).toEqual({ total: 205, solved: 202, rating: 1268 })
    expect(result.attendance).toEqual({ total: 205, attended: 202 })
    expect(result.batches?.map(batch => batch.name)).toEqual(['Endgames Group', 'Tactics Group'])
    expect(result.sessions?.map(session => session.scheduledAt)).toEqual([date(1), date(2)])
    expect(result.reviews).toEqual({ pending: 1, inReview: 1, completed: 4 })
    currentUser = student
    const html = await renderPage(await DashboardPage({ searchParams: Promise.resolve({}) }))
    expect(html).toContain('99% accuracy · 205 attempts')
    expect(html).toContain('99% attendance (202/205 sessions)')
    expect(html).toContain('Days to be announced')
    expect(html).toContain('Price unavailable')
    expect(html).toContain('45 mins · ₹0')
    expect(html).toContain('Overdue')
    expect(html).toContain('1 pending · 1 in review · 4 completed')
    expect(html).not.toContain('/coach/reviews')

    const count = vi.spyOn(payload, 'count').mockRejectedValueOnce(new Error('Read failed'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const failed = await renderPage(await DashboardPage({ searchParams: Promise.resolve({}) }))
      expect(failed).toContain('Puzzle stats unavailable')
      expect(failed).toContain('99% attendance')
    } finally {
      count.mockRestore()
      log.mockRestore()
    }
  }, 60_000)

  it('enrols only the signed-in learner once and limits roster visibility', async () => {
    const lesson = await payload.create({
      collection: 'video-classes',
      data: {
        title: 'Knight forks', description: 'Find two targets', category: 'tactics',
        difficulty: 'beginner', isPremium: false, isPublished: true,
        directVideoUrl: '/walkthrough-lesson.webm',
      },
    })
    const course = await payload.create({
      collection: 'courses',
      data: {
        title: 'Practise forks', slug: 'forks-' + now, level: 'beginner', isPublished: true,
        modules: [{ moduleTitle: 'Forks', lessons: [lesson.id] }],
      },
    })
    const join = (user: User) => payload.create({
      collection: 'course-enrolments', ...credentials(user),
      data: { course: course.id, student: outsider.id },
    })
    const roster = (user: User) => payload.find({
      collection: 'course-enrolments', ...credentials(user), where: { course: { equals: course.id } },
    })
    await expect(join(coach)).rejects.toMatchObject({ status: 403 })
    const results = await Promise.allSettled([join(student), join(student)])
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
    expect((await roster(student)).docs.map(row => row.student)).toEqual([student.id])
    expect((await roster(outsider)).totalDocs).toBe(0)
    expect((await roster(coach)).totalDocs).toBe(1)
    expect((await getStudentDashboard(payload, student)).learning).toMatchObject({
      enrolled: true, course: { id: course.id }, completed: 0,
    })
    await payload.update({ collection: 'courses', id: course.id, data: { isPublished: false } })
    await expect(join(outsider)).rejects.toThrow()
  }, 30_000)
})
