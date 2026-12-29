import type { Chess, Move, PieceSymbol } from 'chess.js'

const value: Record<PieceSymbol, number> = { p: 1, n: 3.1, b: 3.3, r: 5, q: 9, k: 0 }
const center = (square: string) => 3.5 - (Math.abs(square.charCodeAt(0) - 100.5) + Math.abs(Number(square[1]) - 4.5)) / 2

export function humanStyleMove(game: Chess, difficulty: number, random = Math.random): Move | undefined {
  const opening = game.moveNumber() <= 10
  const candidates = game.moves({ verbose: true }).map((move) => {
    let score = (move.captured ? value[move.captured] * 1.25 : 0) + (move.promotion ? value[move.promotion] : 0)
    if (opening) {
      if (move.isKingsideCastle() || move.isQueensideCastle()) score += 2
      if ((move.piece === 'n' || move.piece === 'b') && (move.from[1] === '1' || move.from[1] === '8')) score += 1
      if (move.piece === 'q' && !move.captured) score -= 1.2
      if (move.piece !== 'k') score += (center(move.to) - center(move.from)) * 0.43
    }
    game.move(move)
    try {
      if (game.isCheckmate()) return { move, score: 100 }
      if (game.inCheck()) score += 0.3
      const danger = game.moves({ verbose: true }).reduce((worst, reply) => {
        if (reply.san.endsWith('#')) return 15
        return Math.max(worst, reply.captured ? value[reply.captured] : 0)
      }, 0)
      score -= danger * (0.35 + difficulty / 26)
      return { move, score }
    } finally {
      game.undo()
    }
  }).sort((a, b) => b.score - a.score)

  const best = candidates[0]
  if (!best || best.score === 100) return best?.move
  const tolerance = 2.4 - difficulty * 0.08
  const plausible = candidates.filter(({ score }) => best.score - score <= tolerance).slice(0, 8)
  const weights = plausible.map(({ score }) => Math.exp((score - best.score) / tolerance))
  let draw = random() * weights.reduce((sum, weight) => sum + weight, 0)
  return plausible.find((_, index) => (draw -= weights[index]) <= 0)?.move ?? best.move
}
