import { createHash } from 'node:crypto'
import type { Payload } from 'payload'
import type { User } from '../../src/payload-types'
import { blankSimulBoard } from '../../src/lib/chess/simul'

export const portalSamples = {
  booking: 'Walkthrough private rook lesson',
  exhibition: 'Walkthrough portal exhibition',
  board: createHash('sha256').update('walkthrough-portal-board').digest('hex').slice(0, 24),
  multiple: [
    { email: 'walkthrough-all-roles@example.invalid', password: 'WalkthroughPortal@2026', roles: ['user', 'coach', 'admin'], home: '/management' },
    { email: 'walkthrough-coach-student@example.invalid', password: 'WalkthroughPortal@2026', roles: ['user', 'coach'], home: '/coach' },
  ] satisfies { email: string; password: string; roles: User['roles']; home: string }[],
} as const

export async function seedPortalFixtures(payload: Payload, student: string, coach: string) {
  for (const { email, password, roles } of portalSamples.multiple) {
    const { totalDocs } = await payload.count({ collection: 'users', where: { email: { equals: email } } })
    if (!totalDocs) await payload.create({ collection: 'users', data: { email, password, roles }, context: { isSeeding: true } })
  }
  const { totalDocs: bookings } = await payload.count({
    collection: 'one-on-one-sessions', where: { student: { equals: student }, studentGoals: { equals: portalSamples.booking } },
  })
  if (!bookings) await payload.create({ collection: 'one-on-one-sessions', data: {
    student, coach, studentGoals: portalSamples.booking, scheduledAt: '2030-12-14T09:00:00.000Z',
    durationMins: 60, sessionType: 'general', status: 'confirmed',
  } })
  const { totalDocs: exhibitions } = await payload.count({
    collection: 'simuls', where: { title: { equals: portalSamples.exhibition }, host: { equals: coach } },
  })
  if (!exhibitions) await payload.create({ collection: 'simuls', data: {
    title: portalSamples.exhibition, host: coach, hostName: 'Walkthrough Coach', minutes: 10,
    boards: [blankSimulBoard(portalSamples.board, 10)],
  } })
}
