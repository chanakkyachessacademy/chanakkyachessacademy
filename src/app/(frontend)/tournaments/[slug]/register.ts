'use server'

import { randomBytes } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'
import type { RegistrationState } from './registration'
import { tournamentHolds } from '@/lib/academy/checkout'

export async function registerForTournament(id: string, slug: string): Promise<RegistrationState> {
  const user = await getCurrentUser()
  if (!user) redirect(`/login?redirect=${encodeURIComponent(`/tournaments/${slug}`)}`)
  if (getPortal(user) !== 'student') return { message: 'Sign in with a student account to register.' }
  const playerName = user.name?.trim().slice(0, 120)
  if (!playerName) return { message: 'Ask the academy to add a name to your profile before you register.' }
  const payload = await getPayload({ config })

  for (let retry = 0; retry < 3; retry++) {
    // The registration check only reads and changes the standings of this specific public tournament.
    const tournament = await payload.findByID({
      collection: 'tournaments', id, disableErrors: true, depth: 0,
      select: { slug: true, category: true, players: true, rounds: true, competitionRounds: true, registrationOpen: true, entryFee: true, maxParticipants: true, updatedAt: true, checkoutHolds: true },
    })
    if (!tournament || tournament.slug !== slug || tournament.category !== 'student_tournament') {
      return { message: 'Registration is unavailable for this tournament.' }
    }

    const players = tournament.players ?? []
    if (players.some((player) => player.userRef === user.id)) {
      return { registered: true, message: 'You’re already registered.' }
    }
    if (!tournament.registrationOpen || (tournament.entryFee ?? 0) > 0 || tournament.rounds?.length || Array.isArray(tournament.competitionRounds) && tournament.competitionRounds.length) {
      return { message: 'Free registration is closed for this tournament.' }
    }
    if (tournament.maxParticipants != null && players.length + tournamentHolds(tournament).length >= tournament.maxParticipants) {
      return { message: 'This tournament is full.' }
    }

    const saved = await payload.db.updateOne({
      collection: 'tournaments',
      where: { id: { equals: id }, updatedAt: { equals: tournament.updatedAt } },
      data: {
        players: [...players, { id: randomBytes(12).toString('hex'), playerName, userRef: user.id, score: 0 }],
        updatedAt: new Date(Math.max(Date.now(), Date.parse(tournament.updatedAt) + 1)).toISOString(),
      },
    })
    if (saved) {
      revalidatePath(`/tournaments/${slug}`)
      return { registered: true, message: 'You’re registered for this tournament.' }
    }
  }
  return { message: 'The roster is changing. Try registering again in a moment.' }
}
