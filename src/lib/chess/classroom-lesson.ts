import { Chess } from 'chess.js'
import { validateClassroomFen } from './fen-utils'

export type Lesson = { title: string; fen?: string; pgn?: string }

export function lessonPositions({ fen, pgn }: Lesson) {
  if (!pgn?.trim()) {
    if (!fen || !validateClassroomFen(fen)) throw new Error('Invalid diagram')
    return [{ fen, label: 'Position' }]
  }
  if (pgn.length > 150000) throw new Error('Game too large')
  const game = new Chess()
  const source = fen && !/\[FEN\s/i.test(pgn)
    ? '[SetUp "1"]\n[FEN "' + fen + '"]\n' + pgn.trimStart()
    : pgn
  game.loadPgn(source)
  const moves = game.history({ verbose: true })
  if (!moves.length) throw new Error('No moves')
  return [{ fen: moves[0].before, label: 'Start' }, ...moves.map(move => ({
    fen: move.after,
    label: move.before.split(' ')[5] + (move.color === 'w' ? '. ' : '… ') + move.san,
  }))]
}
