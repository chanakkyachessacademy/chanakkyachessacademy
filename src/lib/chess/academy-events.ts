import type { Tournament } from '@/payload-types'
import type { Payload } from 'payload'
import { getCompetition } from './tournament-competition'
import { competitionStandings, type CompetitionRound, type Pairing } from './tournament-pairings'

export function rules(event: Tournament) {
  const data = (event.competitionRules ?? {}) as Record<string, unknown>
  function number(key: string, fallback: number, min: number, max: number) {
    const value = Number(data[key])
    return Number.isFinite(value) && value >= min && value <= max ? value : fallback
  }
  return {
    online: data.online === true,
    minutes: number('minutes', 10, 1, 180),
    increment: number('increment', 0, 0, 60),
    duration: number('duration', 60, 1, 1440),
    rounds: number('rounds', 5, 1, 63),
    tie: number('tie', 3, 1, 60),
    win: number('win', 1, 1, 10),
    draw: number('draw', 0.5, 0, 5),
    walkovers: data.walkovers !== false,
  }
}

export function arenaMatches(
  event: Tournament,
  rounds: CompetitionRound[],
  now = Date.now(),
): Pairing[] {
  const { entrants } = getCompetition(event)
  if (entrants.length > 64 || now >= (rounds[0]?.started ?? now) + rules(event).duration * 60000)
    return []
  const games = rounds.flatMap((r) => r.matches)
  const busy = new Set(games.filter((m) => !m.result).flatMap((m) => [m.white, m.black]))
  const free = competitionStandings(entrants, rounds, rules(event)).filter((e) => !busy.has(e.id))
  free.sort((a, b) => a.opponents.length - b.opponents.length)
  const pairs: Pairing[] = []
  while (free.length >= 2) {
    const a = free.shift()!
    const index = free.findIndex((b) => b.id !== a.opponents.at(-1))
    const b = free.splice(Math.max(0, index), 1)[0]
    const swap =
      games.filter((g) => g.white === a.id).length > games.filter((g) => g.black === a.id).length
    pairs.push({ white: swap ? b.id : a.id, black: swap ? a.id : b.id, result: null })
  }
  return pairs
}

export function prepareRooms(event: Tournament, rounds: CompetitionRound[]) {
  if (!rules(event).online) return
  for (const m of rounds.flatMap((r) => r.matches)) {
    if (m.black && !m.result && !m.room) m.room = 'event-' + crypto.randomUUID()
  }
}
export async function openRooms(payload: Payload, event: Tournament, rounds: CompetitionRound[]) {
  const settings = rules(event)
  if (!settings.online) return
  for (const m of rounds.flatMap((r) => r.matches)) {
    if (!m.room || !m.black || m.result) continue
    const white = event.players?.find((p) => p.id === m.white)
    const black = event.players?.find((p) => p.id === m.black)
    if (!white?.userRef || !black?.userRef) throw Error('Online players need a student account')
    const minutes = m.replays
      ? Math.max(1, Math.floor(settings.tie / 2 ** (m.replays - 1)))
      : settings.minutes
    const seconds = minutes * 60
    const roomId = m.room
    if (
      (await payload.count({ collection: 'online-games', where: { roomId: { equals: roomId } } }))
        .totalDocs
    )
      continue
    try {
      await payload.create({
        collection: 'online-games',
        depth: 0,
        data: {
          roomId,
          hostColor: 'white',
          status: 'waiting',
          timeControl: minutes + '+' + settings.increment,
          initialTimeSeconds: seconds,
          incrementSeconds: settings.increment,
          whiteTimeRemaining: seconds,
          blackTimeRemaining: seconds,
          whitePlayer: typeof white.userRef === 'string' ? white.userRef : white.userRef.id,
          blackPlayer: typeof black.userRef === 'string' ? black.userRef : black.userRef.id,
          whiteName: white.playerName,
          blackName: black.playerName,
          signaling: { event: event.id },
        },
      })
    } catch (error) {
      if (
        !(
          await payload.count({ collection: 'online-games', where: { roomId: { equals: roomId } } })
        ).totalDocs
      )
        throw error
    }
  }
}
export function assignResult(
  event: Tournament,
  match: Pairing,
  result: NonNullable<Pairing['result']>,
) {
  if (event.pairingFormat === 'knockout' && result === '1/2-1/2') {
    match.replays = (match.replays || 0) + 1
    delete match.room
    match.result = null
  } else match.result = result
}
export async function recordResult(payload: Payload, id: string, roomId: string, winner: string) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const event = await payload.findByID({ collection: 'tournaments', id, depth: 0 })
    const { rounds } = getCompetition(event)
    const match = rounds.flatMap((r) => r.matches).find((m) => m.room === roomId)
    if (!match || match.result) return
    assignResult(event, match, winner === 'white' ? '1-0' : winner === 'black' ? '0-1' : '1/2-1/2')
    if (event.pairingFormat === 'arena') rounds[0].matches.push(...arenaMatches(event, rounds))
    prepareRooms(event, rounds)
    const saved = await payload.db.collections.tournaments.updateOne(
      { _id: event.id, updatedAt: new Date(event.updatedAt) },
      {
        $set: {
          competitionRounds: rounds,
          updatedAt: new Date(Math.max(Date.now(), Date.parse(event.updatedAt) + 1)),
        },
      },
    )
    if (saved.matchedCount) {
      await openRooms(payload, event, rounds)
      return
    }
  }
  throw Error('Tournament standings are being updated. Retry the result.')
}
