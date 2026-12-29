import type { Payload } from 'payload'
import type { OnlineGame } from '@/payload-types'
import { recordResult } from './academy-events'

// Called only by the request that atomically transitions an active room to a final state.
export async function finishGame(payload: Payload, game: OnlineGame, winner: string, pgn: string) {
  const sig = (game.signaling || {}) as Record<string, string>
  const roomId = game.roomId
  if (sig.event) await recordResult(payload, sig.event, roomId, winner)
  // Friendly rooms already retain the PGN in participants' account histories.
  // The general games catalogue is readable by anyone.
  if (roomId.startsWith('spar-') && !sig.event) return null
  // If game finished with a valid PGN, archive it in the games collection for analysis
  let archivedGameId: string | number | null = null

  if (pgn && pgn.trim().length > 10) {
    try {
      let gameResult: '1-0' | '0-1' | '1/2-1/2' | '*' = '1/2-1/2'
      if (winner === 'white') gameResult = '1-0'
      else if (winner === 'black') gameResult = '0-1'

      const archived = await payload.create({
        collection: 'games',
        data: {
          title: `${game.whiteName || 'White'} vs ${game.blackName || 'Black'} (${gameResult})`,
          gameType: 'student_game',
          result: gameResult,
          pgn,
          datePlayed: new Date().toISOString(),
          white: {
            name: game.whiteName || 'White',
            student: typeof game.whitePlayer === 'string' ? game.whitePlayer : undefined,
          },
          black: {
            name: game.blackName || 'Black',
            student: typeof game.blackPlayer === 'string' ? game.blackPlayer : undefined,
          },
        },
      })
      archivedGameId = archived.id
    } catch (archiveErr) {
      console.warn('Could not archive online game to games collection:', archiveErr)
    }
  }

  return archivedGameId
}
