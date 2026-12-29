import { Chess } from 'chess.js'

// Normalise each variation independently. Never accept null moves or use
// client-supplied scores. Coordinates and SAN resolve to the same answer.
export function variation(fen: string, raw: unknown) {
  if (typeof raw !== 'string' || !raw.trim() || raw.length > 100) return
  const tokens = raw.trim().split(/\s+/)
  if (tokens.length > 8) return
  try {
    const game = new Chess(fen)
    return tokens
      .map((token) => {
        if (game.isGameOver() || token === '--') throw Error()
        const move = game.move(token)
        if (!move.from || move.san === '--') throw Error()
        return move.san
      })
      .join(' ')
  } catch {
    return
  }
}
export function answers(fen: string, raw: unknown) {
  if (typeof raw !== 'string' || raw.length > 400) return
  const lines = raw.split('|').map((line) => variation(fen, line))
  if (lines.length > 5 || lines.some((x) => !x)) return
  return [...new Set(lines)].join(' | ')
}
export function diagram(fen: string, mode: string) {
  if (mode === 'normal') return fen
  const [pieces, side] = fen.split(' ')
  const rows = pieces.split('/').map((row) =>
    row
      .replace(/[1-8]/g, (n) => '1'.repeat(Number(n)))
      .replace(mode === 'pawns' ? /[^Pp]/g : /./g, '1')
      .replace(/1+/g, (x) => String(x.length)),
  )
  return rows.join('/') + ' ' + side + ' - - 0 1'
}
