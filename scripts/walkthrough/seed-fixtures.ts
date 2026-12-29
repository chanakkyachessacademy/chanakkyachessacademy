import 'dotenv/config'
import { copyFile } from 'node:fs/promises'
import { localTestPersonas } from '../../src/lib/qa-personas'
import { seedAcademyFixtures } from './academy-fixtures'
import { extensionSamples } from './academy-extension-samples'
import { seedPortalFixtures } from './portal-fixtures'

// Seed accounts only in a named, local walkthrough database.
const database = new URL(process.env.DATABASE_URL || '')
if (database.protocol !== 'mongodb:' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(database.hostname) ||
    !/^\/chess_(qa|walk)_[a-z0-9_]+$/.test(database.pathname) ||
    database.search || process.env.NODE_ENV !== 'development' ||
    process.env.QA_MAIL_CAPTURE !== '1' || process.env.S3_BUCKET) {
  throw Error('Fixture seeding requires a local chess_qa_ or chess_walk_ database, development mode, local mail capture and local media storage.')
}

const { getPayload } = await import('payload')
const { default: config } = await import('../../src/payload.config')
const { seedChessData } = await import('../../src/endpoints/seed/seed-chess-data')
const payload = await getPayload({ config })
try {
  await copyFile('scripts/walkthrough/fixtures/lesson.webm', 'public/walkthrough-lesson.webm')
  await seedChessData({ payload })
  const users = new Map<string, string>()
  for (const persona of localTestPersonas) {
    const email = persona.role === 'student' && process.env.QA_HOSTED_STRIPE === '1'
      ? extensionSamples.hostedBuyerEmail : persona.email
    const { docs } = await payload.find({
      collection: 'users', where: { email: { equals: email } }, limit: 1, depth: 0,
    })
    const user = docs[0] ?? await payload.create({
      collection: 'users',
      context: { isSeeding: true },
      data: {
        email, password: persona.password, name: persona.name,
        roles: [persona.role === 'student' || persona.role === 'free' ? 'user' : persona.role],
        plan: persona.role === 'free' ? 'none' : 'advanced',
        isPremium: persona.role !== 'free',
      },
    })
    users.set(persona.role, user.id)
  }
  const student = users.get('student')
  const coach = users.get('coach')
  if (!student || !coach) throw Error('Missing the student or coach walkthrough persona.')
  await seedAcademyFixtures(payload, student, coach)
  await seedPortalFixtures(payload, student, coach)
  if (process.env.QA_EXTENDED_ACADEMY === '1') {
    const { seedAcademyExtensions } = await import('./academy-extension-fixtures')
    await seedAcademyExtensions(payload, student, coach)
    const checkout = process.env.QA_HOSTED_STRIPE === '1' ? 'hosted Stripe' : 'signed checkout'
    console.log('Extended fixtures are ready for branch, billing, branding, FIDE and ' + checkout + ' checks.')
  }
  console.log('Disposable fixtures are ready for the practice cohort, classroom, quiz, guardian, branch and fee checks.')
} finally {
  await payload.destroy()
}
process.exit(0)
