import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import type { Payload } from 'payload'
import { academyDate, previousAcademyMonth } from '../../src/lib/academy/maintenance'
import { prepareAcademyOrder } from '../../src/lib/academy/checkout'
import { queueExternalArchive } from '../../src/lib/chess/external-game-archive'
import { academySamples } from './academy-fixtures'
import { extensionSamples as sample } from './academy-extension-samples'

export async function seedAcademyExtensions(payload: Payload, studentId: string, coach: string) {
  const student = await payload.findByID({ collection: 'users', id: studentId, depth: 0 })
  const profiles = sample.externalProfiles
  await payload.update({ collection: 'users', id: studentId, data: {
    chessProfiles: { chessCom: profiles['chess-com'], lichess: profiles.lichess },
  } })
  for (const provider of ['chess-com', 'lichess'] as const) {
    await queueExternalArchive(payload, studentId, provider, profiles[provider])
  }
  const { docs: [puzzle] } = await payload.find({ collection: 'daily-puzzles', depth: 0, limit: 1, select: { title: true } })
  if (puzzle) {
    const month = previousAcademyMonth(new Date())
    const id = createHash('sha256').update(studentId + month.month + 'walkthrough-rated-puzzle').digest('hex').slice(0, 24)
    await payload.db.collections['puzzle-attempts'].updateOne({ _id: id }, { $setOnInsert: {
      user: studentId, puzzle: puzzle.id, solved: true, ratingBefore: 1400, ratingAfter: 1412,
      createdAt: new Date(month.from), updatedAt: new Date(month.from),
    } }, { upsert: true, timestamps: false })
  }
  const { docs: [existingManager] } = await payload.find({ collection: 'users',
    where: { email: { equals: sample.manager.email } }, depth: 0, limit: 1 })
  const manager = existingManager ?? await payload.create({ collection: 'users',
    data: { ...sample.manager, roles: ['coach'] }, context: { isSeeding: true },
  })
  if (existingManager && !manager.roles.some((role) => role === 'coach' || role === 'admin')) {
    await payload.update({ collection: 'users', id: manager.id, data: { roles: ['coach'] }, context: { isSeeding: true } })
  }
  const { docs: [ownBranch] } = await payload.find({ collection: 'branches',
    where: { name: { equals: academySamples.branch } }, depth: 0, limit: 1 })
  if (!ownBranch) throw new Error('Practice branch is missing')
  await payload.update({ collection: 'branches', id: ownBranch.id, data: { managers: [manager.id] } })
  const { docs: [existingBranch] } = await payload.find({ collection: 'branches',
    where: { name: { equals: sample.secondBranch } }, depth: 0, limit: 1 })
  const branch = existingBranch ?? await payload.create({ collection: 'branches', data: { name: sample.secondBranch } })
  const { totalDocs: batches } = await payload.count({ collection: 'batches', where: { name: { equals: sample.secondCohort } } })
  if (!batches) await payload.create({ collection: 'batches', data: {
    name: sample.secondCohort, branch: branch.id, coaches: [coach], level: 'beginner', isActive: true,
    scheduleDays: ['saturday'], startsAtLocal: '12:00', endsAtLocal: '13:00', timing: '12:00 – 13:00 IST',
  } })

  const { totalDocs: schedules } = await payload.count({ collection: 'academy-fee-schedules', where: { title: { equals: sample.feeSchedule } } })
  if (!schedules) await payload.create({ collection: 'academy-fee-schedules', data: {
    title: sample.feeSchedule, student: studentId, amount: 750, currency: 'INR',
    startsIn: academyDate(new Date()).slice(0, 7), dueDay: 25, active: true,
  } })
  const { totalDocs: reminders } = await payload.count({ collection: 'academy-fees', where: { title: { equals: sample.reminderFee } } })
  if (!reminders) await payload.create({ collection: 'academy-fees', data: {
    title: sample.reminderFee, student: studentId, amount: 100, currency: 'INR',
    dueOn: academyDate(new Date(Date.now() + 2 * 86400_000)), status: 'outstanding',
  } })

  const { docs: [fee] } = await payload.find({ collection: 'academy-fees', where: { title: { equals: sample.academyFee } }, depth: 0, limit: 1 })
  const payable = fee ?? await payload.create({ collection: 'academy-fees', data: {
    title: sample.academyFee, student: studentId, amount: 650, currency: 'INR', dueOn: '2030-12-01', status: 'outstanding',
  } })
  const { docs: [paidEvent] } = await payload.find({ collection: 'tournaments', where: { name: { equals: sample.tournament } }, depth: 0, limit: 1 })
  const event = paidEvent ?? await payload.create({ collection: 'tournaments', data: {
    name: sample.tournament, slug: 'walkthrough-paid-academy-cup', category: 'student_tournament', entryFee: 500, maxParticipants: 1, registrationOpen: true,
  } })
  const { totalDocs: fide } = await payload.count({ collection: 'tournaments', where: { name: { equals: sample.fideEvent } } })
  if (!fide) await payload.create({ collection: 'tournaments', data: {
    name: sample.fideEvent, slug: 'walkthrough-fide-dutch-open', category: 'student_tournament', pairingFormat: 'fide-dutch', fideRounds: 3, fideTopColor: 'white',
    players: [...academySamples.pairingNames, 'Ravi Kumar'].map((playerName, i) => ({ playerName, rating: 1900 - i * 100 })),
  } })

  const syntheticOrders = process.env.QA_HOSTED_STRIPE === '1'
    ? [] : [['fee', payable.id], ['tournament', event.id]] as const
  for (const [kind, target] of syntheticOrders) {
    if (kind === 'fee' && payable.status !== 'outstanding' || kind === 'tournament' && event.players?.some((player) => player.userRef === studentId)) continue
    const { order } = await prepareAcademyOrder(payload, student, kind, target)
    if (!order.sessionId) await payload.db.collections['academy-checkout-orders'].updateOne(
      { _id: order.id }, { $set: { sessionId: 'cs_test_walkthrough_' + order.id } },
    )
  }

  const { docs: [uploaded] } = await payload.find({ collection: 'media',
    where: { alt: { equals: sample.brand } }, limit: 1, depth: 0 })
  const logo = uploaded ?? await payload.create({
    collection: 'media', data: { alt: sample.brand }, filePath: resolve('public/logo/dark-logo.png'),
  })
  await payload.updateGlobal({ slug: 'academy-branding', context: { disableRevalidate: true }, data: {
    displayName: sample.brand, logo: logo.id, darkAccent: '#53c794', lightAccent: '#14573f',
    ...((process.env.ACADEMY_VERIFIED_HOSTS ?? '').split(',').includes(sample.canonical) ? { canonicalHost: sample.canonical } : {}),
  } })
}
