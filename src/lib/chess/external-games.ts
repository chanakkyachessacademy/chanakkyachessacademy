import { Chess } from 'chess.js'
import { splitMultiGamePgn } from '@/utilities/pgnParser'

export type GameProvider = 'chess-com' | 'lichess'

export function publicChessUsername(input: string) {
  const name = input.trim().toLowerCase()
  return /^[a-z0-9][a-z0-9_-]{1,29}$/.test(name) ? name : null
}

export interface ExternalGame {
  id: string
  title: string
  pgn: string
  result: string
  initialFen?: string
  totalMoves: number
  white: { name: string }
  black: { name: string }
}

export function parseExternalGames(pgn: string, newestFirst = false): ExternalGame[] {
  const games: ExternalGame[] = []
  const chunks = splitMultiGamePgn(pgn)
  if (newestFirst) {
    // Monthly exports can arrive in either order. Preserve the old fallback for undated PGNs.
    const timestamps = new Map(chunks.map(chunk => {
      const date = chunk.match(/^\[UTCDate "([\d.]+)"\]/m)?.[1] ?? ''
      const time = chunk.match(/^\[UTCTime "([\d:]+)"\]/m)?.[1] ?? ''
      return [chunk, date + time] as const
    }))
    chunks.reverse().sort((a, b) => (timestamps.get(b) ?? '').localeCompare(timestamps.get(a) ?? ''))
  }
  for (const chunk of chunks) {
    if (games.length === 20) break
    if (chunk.length > 32_000) continue

    const board = new Chess()
    try {
      board.loadPgn(chunk)
    } catch {
      continue
    }
    const headers = board.getHeaders()
    const moves = board.history({ verbose: true })
    if (!moves.length || !['1-0', '0-1', '1/2-1/2'].includes(headers.Result)) continue
    if (headers.Variant && !['standard', 'chess', 'from position'].includes(headers.Variant.toLowerCase())) continue

    const white = headers.White || 'White'
    const black = headers.Black || 'Black'
    games.push({
      id: String(games.length + 1),
      title: `${white} vs ${black}`,
      pgn: chunk,
      result: headers.Result,
      initialFen: headers.FEN ? moves[0].before : undefined,
      totalMoves: Math.ceil(moves.length / 2),
      white: { name: white },
      black: { name: black },
    })
  }
  return games
}
