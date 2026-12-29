import { Chess, DEFAULT_POSITION } from 'chess.js'
import { constants } from 'node:fs'
import { copyFile, mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { CollectionSlug, DataFromCollectionSlug, Payload, RequiredDataFromCollectionSlug, Where } from 'payload'
import { getPayload } from 'payload'
import { localTestPersonas } from '../src/lib/qa-personas'
import { blankSimulBoard } from '../src/lib/chess/simul'
import { academyConfig } from '../src/config/academy.config'
import { academyDate, previousAcademyMonth } from '../src/lib/academy/maintenance'
import { plans } from '../src/lib/plans'
import type { GameReview, User } from '../src/payload-types'
import { seedDemoChessCatalog } from './seed-demo-chess-catalog'
import { seedDemoRecordedCourses } from './seed-demo-recorded-courses'

if (process.env.QA_CLIENT_DEMO !== '1' ||
  ![
    'mongodb://127.0.0.1:27017/chess_qa_client_demo',
    'mongodb://127.0.0.1:27019/chess_qa_localdb?directConnection=true',
  ].includes(process.env.DATABASE_URL ?? '') ||
  process.env.S3_BUCKET || process.env.RESEND_API_KEY) {
  throw Error('Run the client demo seed with pnpm demo:client.')
}

async function ensure<T extends CollectionSlug>(
  payload: Payload,
  collection: T,
  where: Where,
  data: RequiredDataFromCollectionSlug<T>,
  user?: User,
): Promise<DataFromCollectionSlug<T>> {
  const { docs: [record] } = await payload.find({ collection, where, depth: 0, limit: 1 })
  if (record) return record
  return payload.create({
    collection, data, depth: 0, context: { isSeeding: true, disableRevalidate: true },
    ...(user ? { user: { ...user, collection: 'users' as const }, overrideAccess: false } : {}),
  })
}

const { default: config } = await import('../src/payload.config')
const { seedChessData } = await import('../src/endpoints/seed/seed-chess-data')
const { seedShowcaseData } = await import('../src/endpoints/seed/seed-showcase-data')
const payload = await getPayload({ config })

try {
  const { docs: [existingShowcase] } = await payload.find({
    collection: 'branches', where: { name: { equals: 'Riverside Chess Centre' } }, depth: 0, limit: 1,
  })
  if (!existingShowcase) {
    await seedChessData({ payload })
    await seedShowcaseData(payload)
  }
  // The demo database can outlive the ignored directory that holds local uploads.
  const bundledImages = 'public/images/demo'
  const demoUploads = 'test-results/client-demo/media'
  await mkdir(demoUploads, { recursive: true })
  for (const filename of await readdir(bundledImages)) {
    if (!filename.endsWith('.webp')) continue
    await copyFile(join(bundledImages, filename), join(demoUploads, filename), constants.COPYFILE_EXCL).catch(error => {
      if (error.code !== 'EEXIST') throw error
    })
  }

  const coachEmail = localTestPersonas.find(person => person.role === 'coach')!.email
  const studentEmail = localTestPersonas.find(person => person.role === 'student')!.email
  const freeEmail = localTestPersonas.find(person => person.role === 'free')!.email
  const { docs: [coach] } = await payload.find({ collection: 'users', where: { email: { equals: coachEmail } }, depth: 0 })
  const { docs: [seededStudent] } = await payload.find({ collection: 'users', where: { email: { equals: studentEmail } }, depth: 0 })
  const { docs: [free] } = await payload.find({ collection: 'users', where: { email: { equals: freeEmail } }, depth: 0 })
  if (!coach || !seededStudent || !free) throw Error('Missing client demo coach or learner.')
  let student = seededStudent
  const { docs: [admin] } = await payload.find({
    collection: 'users',
    where: { email: { equals: localTestPersonas.find(person => person.role === 'admin')!.email } },
    depth: 0, limit: 1,
  })
  if (!admin?.roles.includes('admin')) throw Error('Missing client demo administrator.')
  await payload.updateGlobal({
    slug: 'academy-branding', data: { displayName: academyConfig.name, logo: null, canonicalHost: null },
    context: { disableRevalidate: true },
  })
  const guardianEmail = 'guardian@academy-demo.example'
  const guardian = await ensure(payload, 'users', { email: { equals: guardianEmail } }, {
    email: guardianEmail, name: 'Kavya Mehta', password: 'DemoGuardian@2026', roles: ['user'],
  })
  if (!student.guardians?.includes(guardian.id)) await payload.update({
    collection: 'users', id: student.id, data: {
      guardians: [...(student.guardians ?? []), guardian.id],
      guardianReportNote: 'Aarav is spotting forks consistently. Keep practising king activity in rook endings before Saturday class.',
    },
  })

  const branches = [
    { name: 'Riverside Chess Centre', batch: 'Saturday Tactics Club', level: 'beginner', day: 'saturday', topic: 'Forks and double attacks' },
    { name: 'Westside Chess Studio', batch: 'Wednesday Endgame Lab', level: 'intermediate', day: 'wednesday', topic: 'Rook endgame technique' },
    { name: 'Online Academy', batch: 'Sunday Tournament Squad', level: 'advanced', day: 'sunday', topic: 'Planning under time pressure' },
  ] as const
  const now = new Date()
  const date = (offset: number) => new Date(now.getTime() + offset * 86_400_000).toISOString()
  if (!student.isPremium || student.plan !== 'advanced' ||
      Date.parse(student.subscriptionExpiresAt ?? '') <= Date.now() || !student.subscriptionExpiresAt) {
    student = await payload.update({ collection: 'users', id: student.id,
      data: { plan: 'advanced', isPremium: true, subscriptionExpiresAt: date(180), billingCycle: 'yearly' } })
  }
  for (const [index, sample] of branches.entries()) {
    const branch = await ensure(payload, 'branches', { name: { equals: sample.name } }, { name: sample.name, location: sample.name })
    const batch = await ensure(payload, 'batches', { name: { equals: sample.batch } }, {
      name: sample.batch, branch: branch.id, level: sample.level, scheduleDays: [sample.day],
      timing: '10:00 AM – 11:00 AM IST', coaches: [coach.id], students: [student.id], isActive: true,
    })
    for (const [session, name] of [sample.topic, sample.topic + ' practice'].entries()) {
      await ensure(payload, 'classrooms', { title: { equals: name } }, {
        title: name, batch: batch.id, coach: coach.id, active: true, startsAt: date(1 + index + session * 7),
        fen: DEFAULT_POSITION,
      })
      const quizTitle = name + ' quiz'
      await ensure(payload, 'quizzes', { title: { equals: quizTitle } }, {
        title: quizTitle, batch: batch.id, published: true,
        questions: [
          { prompt: 'Which piece can jump over another piece?', optionA: 'Bishop', optionB: 'Knight', optionC: 'Rook', optionD: 'King', answer: 'B' },
          { prompt: 'What ends a game immediately?', optionA: 'Castling', optionB: 'Check', optionC: 'Checkmate', optionD: 'A pawn move', answer: 'C' },
        ],
      })
    }
    const title = sample.batch + ' academy fee'
    const fee = await ensure(payload, 'academy-fees', { title: { equals: title }, student: { equals: student.id } }, {
      title, student: student.id, amount: 600 + index * 150, currency: 'INR',
      dueOn: academyDate(new Date(date(index === 0 ? -5 : 8 + index))), status: index === 1 ? 'paid' : 'outstanding',
    })
    if (index === 0) await ensure(payload, 'whatsapp-fee-reminders', {
      fee: { equals: fee.id }, stage: { equals: 'afterDue' }, mode: { equals: 'simulation' },
    }, {
      fee: fee.id, stage: 'afterDue', mode: 'simulation', student: student.id,
      studentName: student.name ?? 'Aarav Mehta', feeTitle: fee.title, maskedNumber: '•••• 0100',
      scheduledFor: academyDate(new Date(Date.parse(`${fee.dueOn}T12:00:00+05:30`) + 3 * 86_400_000)),
      status: 'simulated', attempts: 1, detail: 'Seeded example of an overdue fee reminder.',
    })
  }

  await ensure(payload, 'tournaments', { slug: { equals: 'riverside-junior-rapid' } }, {
    name: 'Riverside Junior Rapid', slug: 'riverside-junior-rapid',
    category: 'student_tournament', type: 'academy_championship', format: 'rapid',
    startDate: date(10), endDate: date(11), location: 'Riverside Chess Centre',
    registrationOpen: true, entryFee: 0, maxParticipants: 24,
  })
  await ensure(payload, 'simuls', { title: { equals: 'Riverside Coach Challenge' }, host: { equals: coach.id } }, {
    title: 'Riverside Coach Challenge', host: coach.id, hostName: coach.name || 'Head Coach',
    minutes: 10, boards: ['board-1', 'board-2', 'board-3', 'board-4'].map(key => blankSimulBoard(key, 10)),
  })

  const { month: monthKey, from: previousMonthStart } = previousAcademyMonth(now)
  const { month: olderMonthKey } = previousAcademyMonth(new Date(previousMonthStart))
  await ensure(payload, 'guardian-reports', { student: { equals: student.id }, month: { equals: monthKey } }, {
    student: student.id, month: monthKey, classesAttended: 7, puzzlesSolved: 18, quizzesCompleted: 4, puzzleRating: 1462,
  })
  await ensure(payload, 'guardian-reports', { student: { equals: student.id }, month: { equals: olderMonthKey } }, {
    student: student.id, month: olderMonthKey, classesAttended: 5, puzzlesSolved: 11, quizzesCompleted: 2, puzzleRating: 1376,
  })

  const dayStart = Date.parse(academyDate(new Date()) + 'T00:00:00+05:30')
  await ensure(payload, 'daily-puzzles', {
    and: [
      { puzzleDate: { greater_than_equal: new Date(dayStart).toISOString() } },
      { puzzleDate: { less_than: new Date(dayStart + 86_400_000).toISOString() } },
    ],
  }, {
    title: 'Rook on the back rank', puzzleDate: new Date(dayStart + 43_200_000).toISOString(),
    fen: '6k1/5ppp/8/8/8/8/5PPP/1R4K1 w - - 0 1', whoToMove: 'white',
    difficulty: 'beginner', theme: 'back-rank-mate', rating: 950, solutionPgn: '1. Rb8#',
    solutionExplanation: 'White’s rook delivers mate on the back rank while Black’s pawns block the king’s escape.',
  })

  const presentationCohorts = [
    { name: 'Riverside Foundations', branch: 'Riverside Chess Centre', level: 'beginner', day: 'tuesday', weekday: 2,
      topic: 'Pins, forks and safe king moves', learners: ['Ananya Rao', 'Dev Sharma', 'Mira Shah', 'Kavin Iyer'],
      demoMembers: [{ name: 'Meera Iyer', email: 'beginner@yourchessacademy.com', billingCycle: 'monthly', days: 28, score: 2 }] },
    { name: 'Westside Endgame Workshop', branch: 'Westside Chess Studio', level: 'intermediate', day: 'thursday', weekday: 4,
      topic: 'Convert a rook endgame', learners: ['Nila Raman', 'Vikram Patel', 'Sana Khan', 'Ishaan Das'],
      demoMembers: [{ name: 'Arjun Varma', email: 'intermediate@yourchessacademy.com', billingCycle: 'yearly', days: 180, score: 3 }] },
    { name: 'Online Rapid Preparation', branch: 'Online Academy', level: 'advanced', day: 'sunday', weekday: 0,
      topic: 'Calculate under the rapid clock', learners: ['Avni Roy', 'Kabir Sen', 'Diya Nair', 'Neel Joshi'],
      demoMembers: [
        { name: 'Isha Menon', email: 'advanced@yourchessacademy.com', billingCycle: 'yearly', days: 250, score: 3 },
        { name: 'Kiran Desai', email: 'expired@yourchessacademy.com', billingCycle: 'monthly', days: -9, score: 2 },
      ] },
  ] as const
  const memberProgress: { user: User; lesson: 'beginner' | 'intermediate' | 'advanced'; watchPercent: number }[] = []
  for (const [index, cohort] of presentationCohorts.entries()) {
    const branch = await ensure(payload, 'branches', { name: { equals: cohort.branch } }, {
      name: cohort.branch, location: cohort.branch,
    })
    const learners = await Promise.all(cohort.learners.map((name, position) => {
      const email = `learner-${index + 1}-${position + 1}@academy-demo.example`
      return ensure(payload, 'users', { email: { equals: email } }, {
        name, email, roles: ['user'], plan: cohort.level, isPremium: true, password: 'DemoStudent@2026',
      })
    }))
    const members = await Promise.all(cohort.demoMembers.map(async (sample) => {
      const learner = await ensure(payload, 'users', { email: { equals: sample.email } }, {
        name: sample.name, email: sample.email, roles: ['user'], password: 'DemoStudent@2026',
        plan: cohort.level, isPremium: sample.days > 0, billingCycle: sample.billingCycle, subscriptionExpiresAt: date(sample.days),
      })
      const expiry = Date.parse(learner.subscriptionExpiresAt ?? '')
      const active = sample.days > 0
      if (learner.plan !== cohort.level || learner.isPremium !== active || learner.billingCycle !== sample.billingCycle ||
          !Number.isFinite(expiry) || (expiry > Date.now()) !== active) {
        return payload.update({ collection: 'users', id: learner.id, data: {
          plan: cohort.level, isPremium: active, billingCycle: sample.billingCycle, subscriptionExpiresAt: date(sample.days),
        } })
      }
      return learner
    }))
    const batch = await ensure(payload, 'batches', { name: { equals: cohort.name } }, {
      name: cohort.name, branch: branch.id, level: cohort.level, scheduleDays: [cohort.day],
      timing: '5:30 PM – 6:30 PM IST', coaches: [coach.id],
      students: [student.id, ...learners.map(learner => learner.id), ...members.map(member => member.id)], isActive: true,
    })
    const existingIds = (batch.students ?? []).map(value => typeof value === 'string' ? value : value.id)
    const missingIds = members.map(member => member.id).filter(id => !existingIds.includes(id))
    if (missingIds.length) await payload.update({ collection: 'batches', id: batch.id, data: { students: [...existingIds, ...missingIds] } })
    const today = new Date(academyDate(new Date()) + 'T12:00:00+05:30')
    const weekday = today.getUTCDay()
    const next = (cohort.weekday - weekday + 7) % 7 || 7
    const classDate = (days: number) => new Date(academyDate(new Date(today.getTime() + days * 86_400_000)) + 'T17:30:00+05:30').toISOString()
    const classroom = await ensure(payload, 'classrooms', { title: { equals: cohort.topic } }, {
      title: cohort.topic, batch: batch.id, coach: coach.id, active: true, startsAt: classDate(next),
      fen: '8/5k2/8/8/8/8/5K2/R7 w - - 0 1',
    })
    if (classroom.startsAt && Date.parse(classroom.startsAt) <= Date.now()) {
      await payload.update({ collection: 'classrooms', id: classroom.id, data: { startsAt: classDate(next) } })
    }
    const quizTitle = cohort.topic + ' quiz'
    const quiz = await ensure(payload, 'quizzes', { title: { equals: quizTitle } }, {
      title: quizTitle, batch: batch.id, published: true, questions: [
        { prompt: 'What is a fork?', optionA: 'Two threats from one piece', optionB: 'A draw offer', optionC: 'Touching a piece', optionD: 'A trade of rooks', answer: 'A' },
        { prompt: 'Which files are best for active rooks?', optionA: 'Blocked files', optionB: 'Open files', optionC: 'Files outside the board', optionD: 'Any file with a friendly pawn chain', answer: 'B' },
        { prompt: 'Which action comes first in a forcing line?', optionA: 'Write a move', optionB: 'Move immediately', optionC: 'Check the opponent’s strongest reply', optionD: 'Offer a draw', answer: 'C' },
      ],
    })
    for (const [week, suffix] of ['practice round', 'review round'].entries()) {
      const topic = `${cohort.topic} · ${suffix}`
      const sessionDate = classDate(next - 7 * (week + 2))
      const session = await ensure(payload, 'attendance-sessions', { topic: { equals: topic } }, {
        topic, sessionDate, batch: batch.id, coach: coach.id,
      })
      for (const [position, learner] of [student, ...learners, ...members].entries()) {
        await ensure(payload, 'attendance-records', { session: { equals: session.id }, student: { equals: learner.id } }, {
          session: session.id, student: learner.id, batch: batch.id, sessionDate,
          status: position === 3 && week === 0 ? 'late' : position === 4 && week === 1 ? 'excused' : 'present',
        })
      }
    }
    const title = cohort.topic + ' · Homework'
    await ensure(payload, 'homework', { title: { equals: title }, student: { equals: student.id } }, {
      title, student: student.id, coach: coach.id, dueAt: classDate(next + 7),
      instructions: 'Find two candidate moves and explain the opponent’s best reply to each before choosing your move.',
      status: index === 0 ? 'assigned' : index === 1 ? 'submitted' : 'reviewed',
      ...(index > 0 ? { submission: 'I compared the active rook move with bringing the king closer.' } : {}),
      ...(index === 2 ? { feedback: 'Good candidate moves. Calculate one more reply before choosing the final line.' } : {}),
    }, admin)
    for (const [position, learner] of learners.entries()) {
      const feeTitle = cohort.name + ' tuition'
      await ensure(payload, 'academy-fees', { title: { equals: feeTitle }, student: { equals: learner.id } }, {
        title: feeTitle, student: learner.id, amount: 600 + index * 150, currency: 'INR',
        dueOn: academyDate(new Date(date(position === 3 ? -4 : 7))), status: position < 2 ? 'paid' : 'outstanding',
      })
    }
    for (const [position, member] of members.entries()) {
      const { score, days } = cohort.demoMembers[position]
      await ensure(payload, 'quiz-attempts', { quiz: { equals: quiz.id }, student: { equals: member.id } }, {
        quiz: quiz.id, student: member.id, correct: score, total: 3,
      })
      await ensure(payload, 'homework', { title: { equals: title }, student: { equals: member.id } }, {
        title, student: member.id, coach: coach.id, dueAt: classDate(next + 7),
        instructions: 'Write down your candidate moves and explain what you expect your opponent to play.', status: 'assigned',
      }, admin)
      for (const [status, label, offset] of [['paid', 'previous term', -30], [days > 0 ? 'outstanding' : 'waived', 'current term', 7]] as const) {
        const feeTitle = `${cohort.name} · ${label}`
        await ensure(payload, 'academy-fees', { title: { equals: feeTitle }, student: { equals: member.id } }, {
          title: feeTitle, student: member.id, amount: 600 + index * 150, currency: 'INR',
          status, dueOn: academyDate(new Date(date(offset))),
        })
      }
      memberProgress.push({ user: member, lesson: cohort.level, watchPercent: [40, 75, 100][index] })
    }
    if (index === 0) {
      const learner = learners[0]
      if (!learner.guardians?.includes(guardian.id)) await payload.update({
        collection: 'users', id: learner.id, data: {
          guardians: [...(learner.guardians ?? []), guardian.id],
          guardianReportNote: 'Ananya can identify basic forks and is practising how to respond to checks.',
        },
      })
      await ensure(payload, 'guardian-reports', { student: { equals: learner.id }, month: { equals: monthKey } }, {
        student: learner.id, month: monthKey, classesAttended: 4, puzzlesSolved: 9, quizzesCompleted: 2, puzzleRating: 1080,
      })
      const [meera] = members
      if (meera && !meera.guardians?.includes(guardian.id)) await payload.update({
        collection: 'users', id: meera.id, data: {
          guardians: [...(meera.guardians ?? []), guardian.id],
          guardianReportNote: 'Meera spots knight forks. Her next goal is to name every escape square before playing a check.',
        },
      })
      if (meera) await ensure(payload, 'guardian-reports', { student: { equals: meera.id }, month: { equals: monthKey } }, {
        student: meera.id, month: monthKey, classesAttended: 6, puzzlesSolved: 12, quizzesCompleted: 3, puzzleRating: 1140,
      })
    }
  }
  const topic = 'Rapid preparation · Final round review'
  await ensure(payload, 'one-on-one-sessions', { studentGoals: { equals: topic }, student: { equals: student.id } }, {
    student: student.id, coach: coach.id, scheduledAt: date(5), durationMins: 60, sessionType: 'tournament_prep',
    studentGoals: topic, status: 'confirmed', amount: 500, paymentCurrency: 'INR',
  })
  for (const [name, subject, message, read] of [
    ['Neha Rao', 'Beginner batch inquiry', 'Could you tell me about the Riverside beginner group for my daughter?', false],
    ['Rohit Sen', 'Weekend tournament question', 'Is the Riverside Junior Rapid open to first-time tournament players?', false],
    ['Priya Raman', 'Private coaching availability', 'We would like a private lesson before our next school chess event.', true],
  ] as const) {
    const email = name.toLowerCase().replace(' ', '.') + '@academy-demo.example'
    await ensure(payload, 'contact', { email: { equals: email }, subject: { equals: subject } }, { name, email, subject, message, read })
  }

  const { docs: [leaveBatch] } = await payload.find({ collection: 'batches', depth: 0, limit: 1,
    where: { name: { equals: 'Saturday Tactics Club' }, students: { equals: student.id } } })
  if (leaveBatch) {
    const reason = 'Demo record: school sports day.'
    await ensure(payload, 'attendance-leave-requests', { student: { equals: student.id }, batch: { equals: leaveBatch.id }, reason: { equals: reason } }, {
      student: student.id, batch: leaveBatch.id, date: academyDate(new Date(date(7))), reason,
    }, student)
  }
  const auditDetails = 'Demo record: an administrator reviewed an inquiry about private coaching.'
  const { docs: [inquiry] } = await payload.find({ collection: 'contact', depth: 0, limit: 1,
    where: { subject: { equals: 'Private coaching availability' } } })
  if (inquiry) await ensure(payload, 'audit-logs', { details: { equals: auditDetails } }, {
    action: 'contact_reviewed', severity: 'info', user: admin.id, performedBy: admin.id, inquiry: inquiry.id,
    details: auditDetails,
  }, admin)

  await payload.updateGlobal({
    slug: 'payment-settings',
    data: {
      enableRazorpay: false, enableStripe: false, enableBankTransfer: true, pricingModel: 'both',
      bankDetails: {
        accountName: 'Academy Demo Only', bankName: 'Demo Bank', accountNumber: 'DEMO-ACCOUNT',
        ifscCode: 'DEMO0000000', upiId: 'demo@invalid', whatsappNumber: '10000000000',
        instructions: 'Demo only. Do not send money or contact this number.',
      },
    },
  })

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
    opening: typeof openingStudies[number][1]
    user: User
    status: GameReview['status']
    note: string
    feedback?: string
  }[] = [
    { opening: 'C50', user: student, status: 'completed', note: 'When should I play d4 in the Italian?',
      feedback: 'Finish development first. Before pushing d4, calculate what happens if Black captures on d4.' },
  ]
  const memberReviews = {
    'beginner@yourchessacademy.com': ['C45', 'pending', 'Did I open the centre too early on move three?'],
    'intermediate@yourchessacademy.com': ['B10', 'in-review', 'How should I develop after Black brings the bishop to f5?'],
    'advanced@yourchessacademy.com': ['E60', 'completed', 'How do I choose between a kingside attack and expanding in the centre?',
      'Watch for Black’s ...e5 break. Compare closing the centre with d5 against keeping the tension.'],
    'expired@yourchessacademy.com': ['D02', 'completed', 'How can I finish my development after this opening?',
      'Develop the b1 knight and look for an active square for the f1 bishop before committing your queen.'],
  } satisfies Record<string, [typeof openingStudies[number][1], GameReview['status'], string, string?]>
  for (const { user } of memberProgress) {
    const sample = memberReviews[user.email as keyof typeof memberReviews]
    if (!sample) continue
    const [opening, status, note, feedback] = sample
    reviewSamples.push({ opening, user, status, note, feedback })
  }
  for (const [name, eco, moves] of openingStudies) {
    const title = name + ' · Academy opening study'
    const pgn = `[Event "Academy opening study"]\n[White "Aarav Mehta"]\n[Black "Priya Nair"]\n[Opening "${name}"]\n[ECO "${eco}"]\n[Result "*"]\n\n${moves} *`
    new Chess().loadPgn(pgn)
    const game = await ensure(payload, 'games', { title: { equals: title } }, {
      title, gameType: 'coaching_exercise', white: { name: 'Aarav Mehta' }, black: { name: 'Priya Nair' },
      openingName: name, eco, pgn, result: '*',
    })
    for (const { user, status, note, feedback } of reviewSamples.filter(sample => sample.opening === eco)) {
      await ensure(payload, 'game-reviews', { game: { equals: game.id }, student: { equals: user.id } }, {
        game: game.id, student: user.id, assignedCoach: coach.id, status, requestNote: note,
        ...(feedback ? { studyPlan: feedback, completedAt: date(-4) } : {}),
      }, admin)
    }
  }

  const puzzleLearners = [
    { user: free, rating: 1000, solves: 1 },
    { user: student, rating: 1430, solves: 3 },
    ...memberProgress.map(({ user, lesson }) => ({
      user,
      rating: { beginner: 1100, intermediate: 1300, advanced: 1520 }[lesson],
      solves: user.isPremium && lesson !== 'beginner' ? 3 : 2,
    })),
  ]
  for (const [index, [title, setup, move, explanation]] of ([
    ['Mate on h4', '1. f3 e5 2. g4', 'Qh4#', 'White opened the diagonal to the king by moving both kingside pawns.'],
    ['Queen and bishop battery', '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6', 'Qxf7#', 'The bishop protects the queen on f7.'],
    ['Queen and king teamwork', '[SetUp "1"]\n[FEN "7k/8/5KQ1/8/8/8/8/8 w - - 0 1"]\n\n*', 'Qg7#',
      'The king protects the queen on g7, and the queen covers both escape squares.'],
  ] as const).entries()) {
    const board = new Chess()
    board.loadPgn(setup)
    const fen = board.fen()
    const whoToMove = board.turn() === 'w' ? 'white' : 'black'
    board.move(move)
    if (!board.isCheckmate()) throw Error(`Demo puzzle ${title} must end in checkmate.`)
    const fullMove = fen.split(' ')[5]
    const solutionPgn = `${fullMove}${whoToMove === 'white' ? '.' : '...'} ${move}`
    const puzzle = await ensure(payload, 'daily-puzzles', { title: { equals: title } }, {
      title, puzzleDate: date(-21 + index), fen, whoToMove, difficulty: 'beginner', theme: 'mating-net',
      rating: 900 + 100 * index, solutionPgn, solutionExplanation: explanation,
    })
    for (const { user, rating, solves } of puzzleLearners) {
      if (index >= solves) continue
      await ensure(payload, 'puzzle-attempts', { user: { equals: user.id }, puzzle: { equals: puzzle.id } }, {
        user: user.id, puzzle: puzzle.id, solved: true, movesPlayed: JSON.stringify([move]),
        timeMs: (22 + 11 * index) * 1000, ratingBefore: rating + 12 * index,
        ratingAfter: rating + 12 * (index + 1), ratingChange: 12, createdAt: date(-12 + index),
      })
    }
  }

  await seedDemoChessCatalog(payload, now)

  for (const user of [student, ...memberProgress.map(member => member.user)]) {
    const plan = plans.find(candidate => candidate.id === user.plan)
    if (!plan) continue
    const orderId = `DEMO-MEMBERSHIP-${user.email.split('@')[0].toUpperCase()}`
    const billingCycle = user.billingCycle === 'yearly' ? 'yearly' : 'monthly'
    await ensure(payload, 'payments', { orderId: { equals: orderId } }, {
      user: user.id, orderId, paymentId: `${orderId}-RECEIPT`, bookingType: 'subscription',
      gateway: 'bank_transfer', amount: billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice,
      currency: 'INR', planName: plan.name, billingCycle, status: 'successful', notes: 'Simulated demo payment.',
    }, admin)
    if (!user.isPremium) {
      const renewalOrder = `${orderId}-RENEWAL`
      await ensure(payload, 'payments', { orderId: { equals: renewalOrder } }, {
        user: user.id, orderId: renewalOrder, bookingType: 'subscription', gateway: 'bank_transfer',
        amount: plan.monthlyPrice, currency: 'INR', planName: plan.name, billingCycle: 'monthly', status: 'pending',
        notes: 'Simulated renewal awaiting confirmation.',
      }, admin)
    }
  }

  const advanced = memberProgress.find(({ user }) => user.email === 'advanced@yourchessacademy.com')?.user
  if (advanced) {
    const goal = 'Rapid endgames · Practice converting an extra pawn'
    const booking = await ensure(payload, 'one-on-one-sessions', { student: { equals: advanced.id }, studentGoals: { equals: goal } }, {
      student: advanced.id, coach: coach.id, scheduledAt: date(6), durationMins: 60,
      sessionType: 'endgame_technique', studentGoals: goal, status: 'confirmed', amount: 499, paymentCurrency: 'INR',
    }, admin)
    if (booking.status === 'confirmed' && Date.parse(booking.scheduledAt) <= now.getTime()) {
      await payload.update({ collection: 'one-on-one-sessions', id: booking.id, data: { scheduledAt: date(6) } })
    }
  }

  let previewLessonId: string | undefined
  for (const [order, [title, difficulty, isPremium, courseTitle]] of ([
    ['Board setup · Playback demo', 'beginner', false, 'Free Chess Orientation'],
    ['Rook endings · Member playback demo', 'beginner', true, 'Beginner Training Sampler'],
    ['Active rook technique · Intermediate demo', 'intermediate', true, 'Intermediate Training Sampler'],
    ['Rapid endgame decisions · Advanced demo', 'advanced', true, 'Advanced Training Sampler'],
  ] as const).entries()) {
    const video = await ensure(payload, 'video-classes', { title: { equals: title } }, {
      title, description: 'Short sample clip for demonstrating video playback and membership access.',
      directVideoUrl: '/walkthrough-lesson.webm', isPremium, isPublished: true, category: 'analysis',
      difficulty, order: -101 + order,
    })
    if (!isPremium) previewLessonId = video.id
    const course = await ensure(payload, 'courses', { title: { equals: courseTitle } }, {
      title: courseTitle, slug: courseTitle.toLowerCase().replaceAll(' ', '-'), level: difficulty, isPremium,
      isPublished: true, modules: [{ moduleTitle: 'Sample lessons',
        lessons: isPremium && previewLessonId ? [previewLessonId, video.id] : [video.id] }],
    })
    const saveProgress = async (user: User, watchPercent: number) => {
      const progress = await ensure(payload, 'progress', { user: { equals: user.id }, videoClass: { equals: video.id } }, {
        user: user.id, videoClass: video.id, course: course.id, watchPercent,
        ...(watchPercent === 100 ? { completedAt: date(-2) } : {}),
      })
      if (!progress.course) await payload.update({ collection: 'progress', id: progress.id, data: { course: course.id } })
    }
    if (isPremium) {
      for (const { user, watchPercent } of memberProgress.filter(member => member.lesson === difficulty)) {
        await saveProgress(user, watchPercent)
      }
      if (difficulty === 'advanced') await saveProgress(student, 60)
    } else {
      for (const { user } of puzzleLearners) await saveProgress(user, 100)
    }
  }

  await seedDemoRecordedCourses(payload)

  const collections = ['users', 'branches', 'batches', 'classrooms', 'quizzes', 'quiz-attempts', 'courses', 'video-classes', 'progress', 'games',
    'daily-puzzles', 'puzzle-attempts', 'tournaments', 'posts', 'achievements', 'attendance-records', 'homework', 'game-reviews',
    'one-on-one-sessions', 'guardian-reports', 'academy-fees', 'whatsapp-fee-reminders', 'payments', 'simuls', 'contact'] as const
  for (const collection of collections) {
    const { totalDocs } = await payload.count({ collection })
    console.log(`${collection} ${totalDocs}`)
  }
} finally {
  await payload.destroy()
}
process.exit(0)
