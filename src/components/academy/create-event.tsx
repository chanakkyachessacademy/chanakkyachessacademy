import { EventForm } from './event-form'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { roster } from '@/lib/chess/tournament-roster'
import { pairingFormats, type PairingFormat } from '@/lib/chess/tournament-pairings'
import { tournamentOperationsPath } from './manage-tournament'
import type { StaffPortal } from '@/lib/chess/exhibition-path'

async function createEvent(portal: StaffPortal, data: FormData) {
  'use server'
  const { user, payload, students } = await roster(portal)
  const text = (name: string) => String(data.get(name) ?? '').trim()
  const start = new Date(text('date') + ':00+05:30')
  if (!Number.isFinite(start.getTime())) return 'Check the start date and time.'
  if (!text('name') || text('name').length > 100)
    return 'Enter a tournament name of up to 100 characters.'
  const format = text('pairingFormat') as PairingFormat
  const selected = new Set(data.getAll('player'))
  const players = students
    .filter((s) => selected.has(s.id))
    .map((s) => ({ userRef: s.id, playerName: s.name || 'Student' }))
  if (!pairingFormats.includes(format) || players.length !== selected.size || players.length > 64)
    return 'Check the format and select up to 64 current roster students. Refresh if the roster has changed.'
  const custom = Object.fromEntries(
    fields.map(([name, , fallback, min, max]) => {
      const n = Number(text(name) || fallback)
      if (!Number.isFinite(n) || n < min || n > max || (name !== 'draw' && !Number.isInteger(n)))
        throw Error('Invalid tournament setting')
      return [name, n]
    }),
  )
  const online = text('mode') === 'online'
  const event = await payload
    .create({
      collection: 'tournaments',
      user,
      overrideAccess: false,
      depth: 0,
      data: {
        name: text('name'),
        slug: 'academy-' + crypto.randomUUID(),
        category: 'student_tournament',
        type: 'academy_championship',
        format: 'rapid',
        pairingFormat: format,
        startDate: start.toISOString(),
        location: online ? 'Online' : text('venue') || 'Academy',
        competitionRules: { ...custom, online, walkovers: online && data.has('walkovers') },
        players,
        registrationOpen: data.has('registration') || players.length < 2,
        maxParticipants: 64,
      },
    })
    .catch((error: unknown) => {
      payload.logger.error({ err: error, msg: 'Tournament creation failed' })
      return null
    })
  if (!event) return 'Could not confirm creation. Check the tournament list before trying again.'
  revalidatePath('/dashboard')
  revalidatePath('/tournaments')
  redirect(tournamentOperationsPath(portal, event.slug))
}
const fields = [
  ['minutes', 'Minutes per player', 10, 1, 180],
  ['increment', 'Seconds added per move', 0, 0, 60],
  ['rounds', 'Swiss rounds', 5, 1, 63],
  ['duration', 'Arena minutes', 60, 1, 1440],
  ['tie', 'First knockout tiebreak (minutes)', 3, 1, 60],
  ['win', 'Win points', 1, 1, 10],
  ['draw', 'Draw points', 0.5, 0, 5],
] as const
export async function CreateEvent({ portal }: { portal: StaffPortal }) {
  const { students } = await roster(portal)
  return (
    <EventForm
      students={students.map(({ id, name }) => ({ id, name: name || 'Student' }))}
      fields={fields}
      create={createEvent.bind(null, portal)}
    />
  )
}
