import 'dotenv/config'
import dns from 'dns'

process.env.PAYLOAD_DISABLE_TRANSACTIONS = '1'

try {
  dns.setServers(['8.8.8.8', '1.1.1.1'])
} catch (_) {}

import { Chess, DEFAULT_POSITION } from 'chess.js'
import type { CollectionSlug, DataFromCollectionSlug, Payload, RequiredDataFromCollectionSlug, Where } from 'payload'
import { getPayload } from 'payload'
import configPromise from '../src/payload.config'
import { seedChessData } from '../src/endpoints/seed/seed-chess-data'
import { seedShowcaseData } from '../src/endpoints/seed/seed-showcase-data'
import { blankSimulBoard } from '../src/lib/chess/simul'
import { academyConfig } from '../src/config/academy.config'
import { academyDate, previousAcademyMonth } from '../src/lib/academy/maintenance'
import { plans } from '../src/lib/plans'
import type { GameReview, User } from '../src/payload-types'
import { seedDemoChessCatalog } from './seed-demo-chess-catalog'
import { seedDemoRecordedCourses } from './seed-demo-recorded-courses'

async function ensure<T extends CollectionSlug>(
  payload: Payload,
  collection: T,
  where: Where,
  data: RequiredDataFromCollectionSlug<T>,
  user?: User,
): Promise<DataFromCollectionSlug<T>> {
  const {
    docs: [record],
  } = await payload.find({ collection, where, depth: 0, limit: 1 })
  if (record) return record
  return payload.create({
    collection,
    data,
    depth: 0,
    disableTransaction: true,
    context: { isSeeding: true, skipPrivilegeCheck: true, disableRevalidate: true },
    ...(user ? { user: { ...user, collection: 'users' as const }, overrideAccess: false } : {}),
  })
}

async function seedAtlasClientDemo() {
  console.log('🚀 Starting Impressive Client Demo Seeding...')
  const sanitizedUrl = process.env.DATABASE_URL
    ? process.env.DATABASE_URL.replace(/:\/\/[^:]+:[^@]+@/, '://<credentials>@')
    : 'undefined'
  console.log(`📡 Target Database: ${sanitizedUrl}`)

  const payload = await getPayload({ config: configPromise })

  try {
    await seedChessData({ payload })
    await seedShowcaseData(payload)

    const now = new Date()
    const date = (offset: number) => new Date(now.getTime() + offset * 86_400_000).toISOString()

    // Ensure all 9 brochure demo accounts exist with rich chess profiles & credentials
    const brochureAccounts: Array<{
      email: string
      password: string
      name: string
      roles: ('admin' | 'coach' | 'user')[]
      plan: 'none' | 'beginner' | 'intermediate' | 'advanced'
      isPremium: boolean
      billingCycle?: 'monthly' | 'yearly'
      expiresDays?: number
      trainingGroup?: string[]
      chessProfile?: { birthDate: string; ageGroup: string; rating: number; source: string }
      personalMeetLink?: string
    }> = [
      {
        email: 'admin@yourchessacademy.com',
        password: 'DemoAdmin@2026',
        name: 'Academy Director',
        roles: ['admin'],
        plan: 'advanced',
        isPremium: true,
      },
      {
        email: 'coach@yourchessacademy.com',
        password: 'DemoCoach@2026',
        name: academyConfig.coach.name,
        roles: ['coach'],
        plan: 'advanced',
        isPremium: true,
        personalMeetLink: 'https://meet.google.com/demo-chess-coach',
        chessProfile: { birthDate: '1991-06-14', ageGroup: 'Senior', rating: 2340, source: 'FIDE Master (FM)' },
      },
      {
        email: 'guardian@academy-demo.example',
        password: 'DemoGuardian@2026',
        name: 'Kavya Mehta',
        roles: ['user'],
        plan: 'none',
        isPremium: false,
      },
      {
        email: 'student@yourchessacademy.com',
        password: 'DemoStudent@2026',
        name: 'Aarav Mehta',
        roles: ['user'],
        plan: 'advanced',
        isPremium: true,
        billingCycle: 'yearly',
        expiresDays: 180,
        trainingGroup: ['Sunday Tournament Squad', 'Tactical Mastery'],
        chessProfile: { birthDate: '2013-04-18', ageGroup: 'U-15', rating: 1685, source: 'FIDE Classical' },
      },
      {
        email: 'free@yourchessacademy.com',
        password: 'DemoStudent@2026',
        name: 'Rohan Kapoor',
        roles: ['user'],
        plan: 'none',
        isPremium: false,
        trainingGroup: ['Open Trial'],
        chessProfile: { birthDate: '2016-08-22', ageGroup: 'U-11', rating: 780, source: 'Academy Assessment' },
      },
      {
        email: 'beginner@yourchessacademy.com',
        password: 'DemoStudent@2026',
        name: 'Meera Iyer',
        roles: ['user'],
        plan: 'beginner',
        isPremium: true,
        billingCycle: 'monthly',
        expiresDays: 28,
        trainingGroup: ['Riverside Foundations'],
        chessProfile: { birthDate: '2016-02-11', ageGroup: 'U-11', rating: 1090, source: 'Academy Rapid' },
      },
      {
        email: 'intermediate@yourchessacademy.com',
        password: 'DemoStudent@2026',
        name: 'Arjun Varma',
        roles: ['user'],
        plan: 'intermediate',
        isPremium: true,
        billingCycle: 'yearly',
        expiresDays: 180,
        trainingGroup: ['Westside Endgame Workshop'],
        chessProfile: { birthDate: '2014-09-03', ageGroup: 'U-13', rating: 1415, source: 'FIDE Rapid' },
      },
      {
        email: 'advanced@yourchessacademy.com',
        password: 'DemoStudent@2026',
        name: 'Isha Menon',
        roles: ['user'],
        plan: 'advanced',
        isPremium: true,
        billingCycle: 'yearly',
        expiresDays: 250,
        trainingGroup: ['Online Rapid Preparation'],
        chessProfile: { birthDate: '2011-11-25', ageGroup: 'U-17', rating: 1840, source: 'FIDE Classical' },
      },
      {
        email: 'expired@yourchessacademy.com',
        password: 'DemoStudent@2026',
        name: 'Kiran Desai',
        roles: ['user'],
        plan: 'advanced',
        isPremium: false,
        billingCycle: 'monthly',
        expiresDays: -9,
        trainingGroup: ['Online Rapid Preparation'],
        chessProfile: { birthDate: '2012-03-19', ageGroup: 'U-15', rating: 1620, source: 'FIDE Rapid' },
      },
    ]

    const accounts: Record<string, User> = {}
    for (const acc of brochureAccounts) {
      const {
        docs: [existing],
      } = await payload.find({
        collection: 'users',
        where: { email: { equals: acc.email } },
        depth: 0,
        limit: 1,
      })

      const data: Record<string, unknown> = {
        name: acc.name,
        password: acc.password,
        roles: acc.roles,
        plan: acc.plan,
        isPremium: acc.isPremium,
        academyEnrollmentStatus: 'current',
        ...(acc.billingCycle ? { billingCycle: acc.billingCycle } : {}),
        ...(acc.expiresDays !== undefined ? { subscriptionExpiresAt: date(acc.expiresDays) } : {}),
        ...(acc.trainingGroup ? { trainingGroup: acc.trainingGroup } : {}),
        ...(acc.chessProfile ? { chessProfile: acc.chessProfile } : {}),
        ...(acc.personalMeetLink ? { personalMeetLink: acc.personalMeetLink } : {}),
      }

      if (existing) {
        accounts[acc.email] = (await payload.update({
          collection: 'users',
          id: existing.id,
          data,
          disableTransaction: true,
          context: { isSeeding: true, skipPrivilegeCheck: true, disableRevalidate: true },
        })) as User
      } else {
        accounts[acc.email] = (await payload.create({
          collection: 'users',
          data: { email: acc.email, ...data } as any,
          disableTransaction: true,
          context: { isSeeding: true, skipPrivilegeCheck: true, disableRevalidate: true },
        })) as User
      }
    }

    const admin = accounts['admin@yourchessacademy.com']
    const coach = accounts['coach@yourchessacademy.com']
    const guardian = accounts['guardian@academy-demo.example']
    const student = accounts['student@yourchessacademy.com']
    const free = accounts['free@yourchessacademy.com']

    // Link Aarav Mehta to guardian Kavya Mehta
    if (!student.guardians?.includes(guardian.id)) {
      await payload.update({
        collection: 'users',
        id: student.id,
        disableTransaction: true,
        context: { isSeeding: true, disableRevalidate: true },
        data: {
          guardians: [...(student.guardians ?? []), guardian.id],
          guardianReportNote:
            'Aarav is spotting forks consistently. Keep practising king activity in rook endings before Saturday class.',
        },
      })
    }

    // Seed 3 Branches, Batches, Classrooms, Quizzes, Fees, Simulated WhatsApp Reminder
    const branches = [
      { name: 'Riverside Chess Centre', batch: 'Saturday Tactics Club', level: 'beginner', day: 'saturday', topic: 'Forks and double attacks' },
      { name: 'Westside Chess Studio', batch: 'Wednesday Endgame Lab', level: 'intermediate', day: 'wednesday', topic: 'Rook endgame technique' },
      { name: 'Online Academy', batch: 'Sunday Tournament Squad', level: 'advanced', day: 'sunday', topic: 'Planning under time pressure' },
    ] as const

    for (const [index, sample] of branches.entries()) {
      const branch = await ensure(
        payload,
        'branches',
        { name: { equals: sample.name } },
        { name: sample.name, location: sample.name },
      )
      const batch = await ensure(
        payload,
        'batches',
        { name: { equals: sample.batch } },
        {
          name: sample.batch,
          branch: branch.id,
          level: sample.level,
          scheduleDays: [sample.day],
          timing: '10:00 AM – 11:00 AM IST',
          coaches: [coach.id],
          students: [student.id],
          isActive: true,
        },
      )
      for (const [session, name] of [sample.topic, sample.topic + ' practice'].entries()) {
        await ensure(
          payload,
          'classrooms',
          { title: { equals: name } },
          {
            title: name,
            batch: batch.id,
            coach: coach.id,
            active: true,
            startsAt: date(1 + index + session * 7),
            fen: DEFAULT_POSITION,
          },
        )
        const quizTitle = name + ' quiz'
        await ensure(
          payload,
          'quizzes',
          { title: { equals: quizTitle } },
          {
            title: quizTitle,
            batch: batch.id,
            published: true,
            questions: [
              { prompt: 'Which piece can jump over another piece?', optionA: 'Bishop', optionB: 'Knight', optionC: 'Rook', optionD: 'King', answer: 'B' },
              { prompt: 'What ends a game immediately?', optionA: 'Castling', optionB: 'Check', optionC: 'Checkmate', optionD: 'A pawn move', answer: 'C' },
            ],
          },
        )
      }
      const title = sample.batch + ' academy fee'
      const fee = await ensure(
        payload,
        'academy-fees',
        { title: { equals: title }, student: { equals: student.id } },
        {
          title,
          student: student.id,
          amount: 600 + index * 150,
          currency: 'INR',
          dueOn: academyDate(new Date(date(index === 0 ? -5 : 8 + index))),
          status: index === 1 ? 'paid' : 'outstanding',
        },
      )
      if (index === 0) {
        await ensure(
          payload,
          'whatsapp-fee-reminders',
          { fee: { equals: fee.id }, stage: { equals: 'afterDue' }, mode: { equals: 'simulation' } },
          {
            fee: fee.id,
            stage: 'afterDue',
            mode: 'simulation',
            student: student.id,
            studentName: student.name ?? 'Aarav Mehta',
            feeTitle: fee.title,
            maskedNumber: '•••• 0100',
            scheduledFor: academyDate(new Date(Date.parse(`${fee.dueOn}T12:00:00+05:30`) + 3 * 86_400_000)),
            status: 'simulated',
            attempts: 1,
            detail: 'Seeded example of an overdue fee reminder.',
          },
        )
      }
    }

    // Seed Presentation Cohorts (12 cohort learners + Meera, Arjun, Isha, Kiran)
    const { month: monthKey, from: previousMonthStart } = previousAcademyMonth(now)
    const { month: olderMonthKey } = previousAcademyMonth(new Date(previousMonthStart))
    await ensure(
      payload,
      'guardian-reports',
      { student: { equals: student.id }, month: { equals: monthKey } },
      { student: student.id, month: monthKey, classesAttended: 7, puzzlesSolved: 18, quizzesCompleted: 4, puzzleRating: 1462 },
    )
    await ensure(
      payload,
      'guardian-reports',
      { student: { equals: student.id }, month: { equals: olderMonthKey } },
      { student: student.id, month: olderMonthKey, classesAttended: 5, puzzlesSolved: 11, quizzesCompleted: 2, puzzleRating: 1376 },
    )

    const presentationCohorts = [
      {
        name: 'Riverside Foundations',
        branch: 'Riverside Chess Centre',
        level: 'beginner' as const,
        day: 'tuesday' as const,
        weekday: 2,
        topic: 'Pins, forks and safe king moves',
        learners: [
          { name: 'Ananya Rao', rating: 960, birthDate: '2016-05-12', ageGroup: 'U-11' },
          { name: 'Dev Sharma', rating: 1020, birthDate: '2015-09-01', ageGroup: 'U-11' },
          { name: 'Mira Shah', rating: 990, birthDate: '2016-11-20', ageGroup: 'U-11' },
          { name: 'Kavin Iyer', rating: 1050, birthDate: '2015-04-08', ageGroup: 'U-13' },
        ],
        demoMembers: [{ email: 'beginner@yourchessacademy.com', score: 2, days: 28 }],
      },
      {
        name: 'Westside Endgame Workshop',
        branch: 'Westside Chess Studio',
        level: 'intermediate' as const,
        day: 'thursday' as const,
        weekday: 4,
        topic: 'Convert a rook endgame',
        learners: [
          { name: 'Nila Raman', rating: 1320, birthDate: '2014-01-17', ageGroup: 'U-13' },
          { name: 'Vikram Patel', rating: 1380, birthDate: '2013-07-29', ageGroup: 'U-15' },
          { name: 'Sana Khan', rating: 1350, birthDate: '2014-03-09', ageGroup: 'U-13' },
          { name: 'Ishaan Das', rating: 1410, birthDate: '2013-10-14', ageGroup: 'U-15' },
        ],
        demoMembers: [{ email: 'intermediate@yourchessacademy.com', score: 3, days: 180 }],
      },
      {
        name: 'Online Rapid Preparation',
        branch: 'Online Academy',
        level: 'advanced' as const,
        day: 'sunday' as const,
        weekday: 0,
        topic: 'Calculate under the rapid clock',
        learners: [
          { name: 'Avni Roy', rating: 1710, birthDate: '2011-08-19', ageGroup: 'U-17' },
          { name: 'Kabir Sen', rating: 1765, birthDate: '2010-12-03', ageGroup: 'U-17' },
          { name: 'Diya Nair', rating: 1690, birthDate: '2012-02-27', ageGroup: 'U-15' },
          { name: 'Neel Joshi', rating: 1795, birthDate: '2011-05-15', ageGroup: 'U-17' },
        ],
        demoMembers: [
          { email: 'advanced@yourchessacademy.com', score: 3, days: 250 },
          { email: 'expired@yourchessacademy.com', score: 2, days: -9 },
        ],
      },
    ]

    const memberProgress: { user: User; lesson: 'beginner' | 'intermediate' | 'advanced'; watchPercent: number }[] = []

    for (const [index, cohort] of presentationCohorts.entries()) {
      const branch = await ensure(
        payload,
        'branches',
        { name: { equals: cohort.branch } },
        { name: cohort.branch, location: cohort.branch },
      )
      const learners = await Promise.all(
        cohort.learners.map((entry, position) => {
          const email = `learner-${index + 1}-${position + 1}@academy-demo.example`
          return ensure(payload, 'users', { email: { equals: email } }, {
            name: entry.name,
            email,
            roles: ['user'],
            plan: cohort.level,
            isPremium: true,
            password: 'DemoStudent@2026',
            trainingGroup: [cohort.name],
            chessProfile: {
              birthDate: entry.birthDate,
              ageGroup: entry.ageGroup,
              rating: entry.rating,
              source: 'FIDE Rapid',
            },
          })
        }),
      )
      const members = cohort.demoMembers.map((m) => accounts[m.email])

      const batch = await ensure(
        payload,
        'batches',
        { name: { equals: cohort.name } },
        {
          name: cohort.name,
          branch: branch.id,
          level: cohort.level,
          scheduleDays: [cohort.day],
          timing: '5:30 PM – 6:30 PM IST',
          coaches: [coach.id],
          students: [student.id, ...learners.map((l) => l.id), ...members.map((m) => m.id)],
          isActive: true,
        },
      )
      const existingIds = (batch.students ?? []).map((v) => (typeof v === 'string' ? v : v.id))
      const missingIds = members.map((m) => m.id).filter((id) => !existingIds.includes(id))
      if (missingIds.length) {
        await payload.update({
          collection: 'batches',
          id: batch.id,
          disableTransaction: true,
          context: { isSeeding: true, disableRevalidate: true },
          data: { students: [...existingIds, ...missingIds] },
        })
      }

      const today = new Date(academyDate(new Date()) + 'T12:00:00+05:30')
      const weekday = today.getUTCDay()
      const next = (cohort.weekday - weekday + 7) % 7 || 7
      const classDate = (days: number) =>
        new Date(academyDate(new Date(today.getTime() + days * 86_400_000)) + 'T17:30:00+05:30').toISOString()

      const classroom = await ensure(
        payload,
        'classrooms',
        { title: { equals: cohort.topic } },
        {
          title: cohort.topic,
          batch: batch.id,
          coach: coach.id,
          active: true,
          startsAt: classDate(next),
          fen: '8/5k2/8/8/8/8/5K2/R7 w - - 0 1',
        },
      )
      if (classroom.startsAt && Date.parse(classroom.startsAt) <= Date.now()) {
        await payload.update({
          collection: 'classrooms',
          id: classroom.id,
          disableTransaction: true,
          data: { startsAt: classDate(next) },
        })
      }

      const quizTitle = cohort.topic + ' quiz'
      const quiz = await ensure(
        payload,
        'quizzes',
        { title: { equals: quizTitle } },
        {
          title: quizTitle,
          batch: batch.id,
          published: true,
          questions: [
            { prompt: 'What is a fork?', optionA: 'Two threats from one piece', optionB: 'A draw offer', optionC: 'Touching a piece', optionD: 'A trade of rooks', answer: 'A' },
            { prompt: 'Which files are best for active rooks?', optionA: 'Blocked files', optionB: 'Open files', optionC: 'Files outside the board', optionD: 'Any file with a friendly pawn chain', answer: 'B' },
            { prompt: 'Which action comes first in a forcing line?', optionA: 'Write a move', optionB: 'Move immediately', optionC: 'Check the opponent’s strongest reply', optionD: 'Offer a draw', answer: 'C' },
          ],
        },
      )

      for (const [week, suffix] of ['practice round', 'review round'].entries()) {
        const topic = `${cohort.topic} · ${suffix}`
        const sessionDate = classDate(next - 7 * (week + 2))
        const session = await ensure(
          payload,
          'attendance-sessions',
          { topic: { equals: topic } },
          { topic, sessionDate, batch: batch.id, coach: coach.id },
        )
        for (const [position, learner] of [student, ...learners, ...members].entries()) {
          await ensure(
            payload,
            'attendance-records',
            { session: { equals: session.id }, student: { equals: learner.id } },
            {
              session: session.id,
              student: learner.id,
              batch: batch.id,
              sessionDate,
              status: position === 3 && week === 0 ? 'late' : position === 4 && week === 1 ? 'excused' : 'present',
            },
          )
        }
      }

      const hwTitle = cohort.topic + ' · Homework'
      await ensure(
        payload,
        'homework',
        { title: { equals: hwTitle }, student: { equals: student.id } },
        {
          title: hwTitle,
          student: student.id,
          coach: coach.id,
          dueAt: classDate(next + 7),
          instructions: 'Find two candidate moves and explain the opponent’s best reply to each before choosing your move.',
          status: index === 0 ? 'assigned' : index === 1 ? 'submitted' : 'reviewed',
          ...(index > 0 ? { submission: 'I compared the active rook move with bringing the king closer.' } : {}),
          ...(index === 2 ? { feedback: 'Good candidate moves. Calculate one more reply before choosing the final line.' } : {}),
        },
        admin,
      )

      for (const [position, learner] of learners.entries()) {
        const feeTitle = cohort.name + ' tuition'
        await ensure(
          payload,
          'academy-fees',
          { title: { equals: feeTitle }, student: { equals: learner.id } },
          {
            title: feeTitle,
            student: learner.id,
            amount: 600 + index * 150,
            currency: 'INR',
            dueOn: academyDate(new Date(date(position === 3 ? -4 : 7))),
            status: position < 2 ? 'paid' : 'outstanding',
          },
        )
      }

      for (const [position, member] of members.entries()) {
        const { score, days } = cohort.demoMembers[position]
        await ensure(
          payload,
          'quiz-attempts',
          { quiz: { equals: quiz.id }, student: { equals: member.id } },
          { quiz: quiz.id, student: member.id, correct: score, total: 3 },
        )
        await ensure(
          payload,
          'homework',
          { title: { equals: hwTitle }, student: { equals: member.id } },
          {
            title: hwTitle,
            student: member.id,
            coach: coach.id,
            dueAt: classDate(next + 7),
            instructions: 'Write down your candidate moves and explain what you expect your opponent to play.',
            status: 'assigned',
          },
          admin,
        )
        for (const [status, label, offset] of [
          ['paid', 'previous term', -30],
          [days > 0 ? 'outstanding' : 'waived', 'current term', 7],
        ] as const) {
          const feeTitle = `${cohort.name} · ${label}`
          await ensure(
            payload,
            'academy-fees',
            { title: { equals: feeTitle }, student: { equals: member.id } },
            {
              title: feeTitle,
              student: member.id,
              amount: 600 + index * 150,
              currency: 'INR',
              status,
              dueOn: academyDate(new Date(date(offset))),
            },
          )
        }
        memberProgress.push({ user: member, lesson: cohort.level, watchPercent: [40, 75, 100][index] })
      }

      if (index === 0) {
        const firstLearner = learners[0]
        if (!firstLearner.guardians?.includes(guardian.id)) {
          await payload.update({
            collection: 'users',
            id: firstLearner.id,
            disableTransaction: true,
            data: {
              guardians: [...(firstLearner.guardians ?? []), guardian.id],
              guardianReportNote: 'Ananya can identify basic forks and is practising how to respond to checks.',
            },
          })
        }
        await ensure(
          payload,
          'guardian-reports',
          { student: { equals: firstLearner.id }, month: { equals: monthKey } },
          { student: firstLearner.id, month: monthKey, classesAttended: 4, puzzlesSolved: 9, quizzesCompleted: 2, puzzleRating: 1080 },
        )
        const [meera] = members
        if (meera && !meera.guardians?.includes(guardian.id)) {
          await payload.update({
            collection: 'users',
            id: meera.id,
            disableTransaction: true,
            data: {
              guardians: [...(meera.guardians ?? []), guardian.id],
              guardianReportNote: 'Meera spots knight forks. Her next goal is to name every escape square before playing a check.',
            },
          })
        }
        if (meera) {
          await ensure(
            payload,
            'guardian-reports',
            { student: { equals: meera.id }, month: { equals: monthKey } },
            { student: meera.id, month: monthKey, classesAttended: 6, puzzlesSolved: 12, quizzesCompleted: 3, puzzleRating: 1140 },
          )
        }
      }
    }

    // Coach Availability slots (non-overlapping with batch times)
    await ensure(
      payload,
      'coach-availability',
      { coach: { equals: coach.id }, startTime: { equals: '19:00' } },
      {
        coach: coach.id,
        scheduleDays: ['monday', 'friday', 'saturday', 'sunday'],
        startTime: '19:00',
        endTime: '21:00',
        slotDurationMins: 60,
        bufferMins: 15,
        isActive: true,
      },
      coach,
    )

    // Tournaments & Simuls
    await ensure(
      payload,
      'tournaments',
      { slug: { equals: 'riverside-junior-rapid' } },
      {
        name: 'Riverside Junior Rapid',
        slug: 'riverside-junior-rapid',
        category: 'student_tournament',
        type: 'academy_championship',
        format: 'rapid',
        startDate: date(10),
        endDate: date(11),
        location: 'Riverside Chess Centre',
        registrationOpen: true,
        pairingFormat: 'swiss',
        entryFee: 0,
        maxParticipants: 24,
        prizePool: 'Trophies for Top 3 + Best U-11 & U-15 Medals',
        isFeatured: true,
        players: [
          { playerName: 'Isha Menon', userRef: accounts['advanced@yourchessacademy.com'].id, rating: 1840, score: 4.5, rank: 1, country: 'IND' },
          { playerName: 'Aarav Mehta', userRef: student.id, rating: 1685, score: 4.0, rank: 2, country: 'IND' },
          { playerName: 'Arjun Varma', userRef: accounts['intermediate@yourchessacademy.com'].id, rating: 1415, score: 3.5, rank: 3, country: 'IND' },
          { playerName: 'Meera Iyer', userRef: accounts['beginner@yourchessacademy.com'].id, rating: 1090, score: 2.5, rank: 4, country: 'IND' },
        ],
      },
    )

    await ensure(
      payload,
      'simuls',
      { title: { equals: 'Riverside Coach Challenge' }, host: { equals: coach.id } },
      {
        title: 'Riverside Coach Challenge',
        host: coach.id,
        hostName: coach.name || 'Head Coach',
        minutes: 10,
        boards: ['board-1', 'board-2', 'board-3', 'board-4'].map((key) => blankSimulBoard(key, 10)),
      },
    )

    // 1-on-1 Sessions
    const topic = 'Rapid preparation · Final round review'
    await ensure(
      payload,
      'one-on-one-sessions',
      { studentGoals: { equals: topic }, student: { equals: student.id } },
      {
        student: student.id,
        coach: coach.id,
        scheduledAt: date(5),
        durationMins: 60,
        sessionType: 'tournament_prep',
        studentGoals: topic,
        status: 'confirmed',
        amount: 500,
        paymentCurrency: 'INR',
      },
    )
    const advanced = accounts['advanced@yourchessacademy.com']
    const advGoal = 'Rapid endgames · Practice converting an extra pawn'
    await ensure(
      payload,
      'one-on-one-sessions',
      { student: { equals: advanced.id }, studentGoals: { equals: advGoal } },
      {
        student: advanced.id,
        coach: coach.id,
        scheduledAt: date(6),
        durationMins: 60,
        sessionType: 'endgame_technique',
        studentGoals: advGoal,
        status: 'confirmed',
        amount: 499,
        paymentCurrency: 'INR',
      },
      admin,
    )

    // Contact Inquiries & Audit Log
    for (const [name, subject, message, read] of [
      ['Neha Rao', 'Beginner batch inquiry', 'Could you tell me about the Riverside beginner group for my daughter?', false],
      ['Rohit Sen', 'Weekend tournament question', 'Is the Riverside Junior Rapid open to first-time tournament players?', false],
      ['Priya Raman', 'Private coaching availability', 'We would like a private lesson before our next school chess event.', true],
    ] as const) {
      const email = name.toLowerCase().replace(' ', '.') + '@academy-demo.example'
      await ensure(payload, 'contact', { email: { equals: email }, subject: { equals: subject } }, { name, email, subject, message, read })
    }
    const auditDetails = 'Demo record: an administrator reviewed an inquiry about private coaching.'
    const {
      docs: [inquiry],
    } = await payload.find({
      collection: 'contact',
      depth: 0,
      limit: 1,
      where: { subject: { equals: 'Private coaching availability' } },
    })
    if (inquiry) {
      await ensure(
        payload,
        'audit-logs',
        { details: { equals: auditDetails } },
        { action: 'contact_reviewed', severity: 'info', user: admin.id, performedBy: admin.id, inquiry: inquiry.id, details: auditDetails },
        admin,
      )
    }

    // 12 Opening Studies + Game Reviews
    const openingStudies = [
      ['Italian Game', 'C50', '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6'],
      ['Scotch Game', 'C45', '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6'],
      ['Spanish Game', 'C60', '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6'],
      ['Sicilian Defence', 'B20', '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6'],
      ['French Defence', 'C00', '1. e4 e6 2. d4 d5 3. Nc3 Nf6 4. e5 Nfd7'],
      ['Caro-Kann Defence', 'B10', '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5'],
      ['Queen’s Gambit', 'D06', '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7'],
      ['English Opening', 'A20', '1. c4 e5 2. Nc3 Nf6 3. g3 d5 4. cxd5 Nxd5'],
      ['King’s Indian Defence', 'E60', '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6'],
      ['London System', 'D02', '1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 c5'],
      ['Vienna Game', 'C25', '1. e4 e5 2. Nc3 Nf6 3. f4 d5 4. fxe5 Nxe4'],
      ['Catalan Opening', 'E00', '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 Be7'],
    ] as const

    const reviewSamples: {
      opening: (typeof openingStudies)[number][1]
      user: User
      status: GameReview['status']
      note: string
      feedback?: string
    }[] = [
      {
        opening: 'C50',
        user: student,
        status: 'completed',
        note: 'When should I play d4 in the Italian?',
        feedback: 'Finish development first. Before pushing d4, calculate what happens if Black captures on d4.',
      },
      {
        opening: 'C45',
        user: accounts['beginner@yourchessacademy.com'],
        status: 'pending',
        note: 'Did I open the centre too early on move three?',
      },
      {
        opening: 'B10',
        user: accounts['intermediate@yourchessacademy.com'],
        status: 'in-review',
        note: 'How should I develop after Black brings the bishop to f5?',
      },
      {
        opening: 'E60',
        user: advanced,
        status: 'completed',
        note: 'How do I choose between a kingside attack and expanding in the centre?',
        feedback: 'Watch for Black’s ...e5 break. Compare closing the centre with d5 against keeping the tension.',
      },
      {
        opening: 'D02',
        user: accounts['expired@yourchessacademy.com'],
        status: 'completed',
        note: 'How can I finish my development after this opening?',
        feedback: 'Develop the b1 knight and look for an active square for the f1 bishop before committing your queen.',
      },
    ]

    for (const [name, eco, moves] of openingStudies) {
      const title = name + ' · Academy opening study'
      const pgn = `[Event "Academy opening study"]\n[White "Aarav Mehta"]\n[Black "Priya Nair"]\n[Opening "${name}"]\n[ECO "${eco}"]\n[Result "*"]\n\n${moves} *`
      new Chess().loadPgn(pgn)
      const game = await ensure(
        payload,
        'games',
        { title: { equals: title } },
        {
          title,
          gameType: 'coaching_exercise',
          white: { name: 'Aarav Mehta' },
          black: { name: 'Priya Nair' },
          openingName: name,
          eco,
          pgn,
          result: '*',
        },
      )
      for (const { user, status, note, feedback } of reviewSamples.filter((s) => s.opening === eco)) {
        await ensure(
          payload,
          'game-reviews',
          { game: { equals: game.id }, student: { equals: user.id } },
          {
            game: game.id,
            student: user.id,
            assignedCoach: coach.id,
            status,
            requestNote: note,
            ...(feedback ? { studyPlan: feedback, completedAt: date(-4) } : {}),
          },
          admin,
        )
      }
    }

    // Mating Puzzles + Attempts + Full 36-puzzle / 24-game Catalog
    const puzzleLearners = [
      { user: free, rating: 1000, solves: 1 },
      { user: student, rating: 1430, solves: 3 },
      ...memberProgress.map(({ user, lesson }) => ({
        user,
        rating: { beginner: 1100, intermediate: 1300, advanced: 1520 }[lesson],
        solves: user.isPremium && lesson !== 'beginner' ? 3 : 2,
      })),
    ]
    for (const [index, [title, setup, move, explanation]] of (
      [
        ['Mate on h4', '1. f3 e5 2. g4', 'Qh4#', 'White opened the diagonal to the king by moving both kingside pawns.'],
        ['Queen and bishop battery', '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6', 'Qxf7#', 'The bishop protects the queen on f7.'],
        [
          'Queen and king teamwork',
          '[SetUp "1"]\n[FEN "7k/8/5KQ1/8/8/8/8/8 w - - 0 1"]\n\n*',
          'Qg7#',
          'The king protects the queen on g7, and the queen covers both escape squares.',
        ],
      ] as const
    ).entries()) {
      const board = new Chess()
      board.loadPgn(setup)
      const fen = board.fen()
      const whoToMove = board.turn() === 'w' ? 'white' : 'black'
      board.move(move)
      const fullMove = fen.split(' ')[5]
      const solutionPgn = `${fullMove}${whoToMove === 'white' ? '.' : '...'} ${move}`
      const puzzle = await ensure(
        payload,
        'daily-puzzles',
        { title: { equals: title } },
        {
          title,
          puzzleDate: date(-21 + index),
          fen,
          whoToMove,
          difficulty: 'beginner',
          theme: 'mating-net',
          rating: 900 + 100 * index,
          solutionPgn,
          solutionExplanation: explanation,
        },
      )
      for (const { user, rating, solves } of puzzleLearners) {
        if (index >= solves) continue
        await ensure(
          payload,
          'puzzle-attempts',
          { user: { equals: user.id }, puzzle: { equals: puzzle.id } },
          {
            user: user.id,
            puzzle: puzzle.id,
            solved: true,
            movesPlayed: JSON.stringify([move]),
            timeMs: (22 + 11 * index) * 1000,
            ratingBefore: rating + 12 * index,
            ratingAfter: rating + 12 * (index + 1),
            ratingChange: 12,
            createdAt: date(-12 + index),
          },
        )
      }
    }

    await seedDemoChessCatalog(payload, now)

    // Payments (receipts + renewal)
    for (const user of [student, ...memberProgress.map((m) => m.user)]) {
      const plan = plans.find((c) => c.id === user.plan)
      if (!plan) continue
      const orderId = `DEMO-MEMBERSHIP-${user.email.split('@')[0].toUpperCase()}`
      const billingCycle = user.billingCycle === 'yearly' ? 'yearly' : 'monthly'
      await ensure(
        payload,
        'payments',
        { orderId: { equals: orderId } },
        {
          user: user.id,
          orderId,
          paymentId: `${orderId}-RECEIPT`,
          bookingType: 'subscription',
          gateway: 'bank_transfer',
          amount: billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice,
          currency: 'INR',
          planName: plan.name,
          billingCycle,
          status: 'successful',
          notes: 'Simulated demo payment.',
        },
        admin,
      )
      if (!user.isPremium) {
        const renewalOrder = `${orderId}-RENEWAL`
        await ensure(
          payload,
          'payments',
          { orderId: { equals: renewalOrder } },
          {
            user: user.id,
            orderId: renewalOrder,
            bookingType: 'subscription',
            gateway: 'bank_transfer',
            amount: plan.monthlyPrice,
            currency: 'INR',
            planName: plan.name,
            billingCycle: 'monthly',
            status: 'pending',
            notes: 'Simulated renewal awaiting confirmation.',
          },
          admin,
        )
      }
    }

    // Video Playback Courses + Progress + Course Enrolments + Recorded Courses
    let previewLessonId: string | undefined
    for (const [order, [title, difficulty, isPremium, courseTitle]] of (
      [
        ['Board setup · Playback demo', 'beginner', false, 'Free Chess Orientation'],
        ['Rook endings · Member playback demo', 'beginner', true, 'Beginner Training Sampler'],
        ['Active rook technique · Intermediate demo', 'intermediate', true, 'Intermediate Training Sampler'],
        ['Rapid endgame decisions · Advanced demo', 'advanced', true, 'Advanced Training Sampler'],
      ] as const
    ).entries()) {
      const video = await ensure(
        payload,
        'video-classes',
        { title: { equals: title } },
        {
          title,
          description: 'Short sample clip for demonstrating video playback and membership access.',
          directVideoUrl: '/walkthrough-lesson.webm',
          isPremium,
          isPublished: true,
          category: 'analysis',
          difficulty,
          order: -101 + order,
        },
      )
      if (!isPremium) previewLessonId = video.id
      const course = await ensure(
        payload,
        'courses',
        { title: { equals: courseTitle } },
        {
          title: courseTitle,
          slug: courseTitle.toLowerCase().replaceAll(' ', '-'),
          level: difficulty,
          isPremium,
          isPublished: true,
          modules: [
            {
              moduleTitle: 'Sample lessons',
              lessons: isPremium && previewLessonId ? [previewLessonId, video.id] : [video.id],
            },
          ],
        },
      )
      const saveProgress = async (user: User, watchPercent: number) => {
        const progress = await ensure(
          payload,
          'progress',
          { user: { equals: user.id }, videoClass: { equals: video.id } },
          {
            user: user.id,
            videoClass: video.id,
            course: course.id,
            watchPercent,
            ...(watchPercent === 100 ? { completedAt: date(-2) } : {}),
          },
        )
        if (!progress.course) {
          await payload.update({
            collection: 'progress',
            id: progress.id,
            disableTransaction: true,
            data: { course: course.id },
          })
        }
      }
      if (isPremium) {
        for (const { user, watchPercent } of memberProgress.filter((m) => m.lesson === difficulty)) {
          await saveProgress(user, watchPercent)
          if (user.isPremium) {
            await ensure(
              payload,
              'course-enrolments',
              { student: { equals: user.id }, course: { equals: course.id } },
              { student: user.id, course: course.id },
              user,
            )
          }
        }
        if (difficulty === 'advanced') {
          await saveProgress(student, 60)
          await ensure(
            payload,
            'course-enrolments',
            { student: { equals: student.id }, course: { equals: course.id } },
            { student: student.id, course: course.id },
            student,
          )
        }
      } else {
        for (const { user } of puzzleLearners) {
          await saveProgress(user, 100)
          await ensure(
            payload,
            'course-enrolments',
            { student: { equals: user.id }, course: { equals: course.id } },
            { student: user.id, course: course.id },
            user,
          )
        }
      }
    }

    await seedDemoRecordedCourses(payload)

    // Certificates for standout demo students
    const todayStr = academyDate(now)
    const recentStr = academyDate(new Date(now.getTime() - 14 * 86_400_000))
    const certSpecs = [
      { user: student, event: 'Viyaga Academy Winter Rapid 2026', result: '1st Place · U-15 Champion', eventDate: recentStr },
      { user: advanced, event: 'Online Rapid Preparation Cup', result: 'Gold Medallist · 5.0/5 Score', eventDate: todayStr },
      { user: accounts['intermediate@yourchessacademy.com'], event: 'Westside Endgame Workshop', result: 'Best Endgame Technique Award', eventDate: recentStr },
      { user: accounts['beginner@yourchessacademy.com'], event: 'Riverside Foundations', result: 'Top Tactical Improver', eventDate: recentStr },
    ]
    for (const c of certSpecs) {
      const awardKey = JSON.stringify([c.user.id, c.eventDate, c.event.toLowerCase(), c.result.toLowerCase()])
      await ensure(
        payload,
        'certificates',
        { awardKey: { equals: awardKey } },
        {
          student: c.user.id,
          recipient: c.user.name || c.user.email,
          event: c.event,
          result: c.result,
          eventDate: c.eventDate,
          awardKey,
        },
        admin,
      )
    }

    console.log('\n📊 Seeded Collection Summary:')
    const collections = [
      'users',
      'branches',
      'batches',
      'classrooms',
      'quizzes',
      'quiz-attempts',
      'courses',
      'course-enrolments',
      'video-classes',
      'progress',
      'games',
      'daily-puzzles',
      'puzzle-attempts',
      'tournaments',
      'posts',
      'achievements',
      'certificates',
      'attendance-records',
      'homework',
      'game-reviews',
      'one-on-one-sessions',
      'coach-availability',
      'guardian-reports',
      'academy-fees',
      'whatsapp-fee-reminders',
      'payments',
      'simuls',
      'contact',
    ] as const
    for (const collection of collections) {
      const { totalDocs } = await payload.count({ collection })
      console.log(`  • ${collection}: ${totalDocs}`)
    }

    console.log('\n✅ All impressive client-demo data & 9 brochure accounts seeded successfully!')
  } finally {
    await payload.destroy()
  }
  process.exit(0)
}

seedAtlasClientDemo().catch((err) => {
  console.error('❌ Error during client demo seed:', err)
  process.exit(1)
})
