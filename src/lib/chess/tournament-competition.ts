import type { Tournament } from '@/payload-types'
import type { CompetitionRound } from './tournament-pairings'

export function getCompetition(tournament: Tournament) {
  return {
    format: tournament.pairingFormat,
    entrants: (tournament.players ?? []).flatMap((player) =>
      player.id ? [{ id: player.id, name: player.playerName, rating: player.rating ?? 0 }] : [],
    ),
    // The pairing workflow is the only writer of this field.
    rounds: (tournament.competitionRounds ?? []) as CompetitionRound[],
  }
}
