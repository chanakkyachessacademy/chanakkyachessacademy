import { Chess } from 'chess.js'
import { analyzeBoard } from './stockfish'

const weeklyDrills = [
  ['Supported passer', '8/8/2KP4/8/8/8/8/7k w - - 0 1', 'Track the promotion square and the supporting king.'],
  ['The square of the pawn', '8/7k/8/P7/8/8/8/7K w - - 0 1', 'Count how many moves each side needs to reach a8.'],
  ['King and pawn coordination', '8/3k4/8/3K4/3P4/8/8/8 w - - 0 1', 'Compare a king move with a pawn push and replay Black’s reply.'],
  ['Rook pawn defense', 'k7/8/PK6/8/8/8/8/8 w - - 0 1', 'Explore how the defending king uses the promotion corner.'],
]

export async function pawnCourse() {
  const weeks = []
  for (const [title, fen, objective] of weeklyDrills) {
    const engine = await analyzeBoard(fen)
    weeks.push('Week ' + (weeks.length + 1) + ' — ' + title + '\nObjective: ' + objective +
      '\nTraining position: ' + fen + '\nDrill: Play the position as White, then compare with Stockfish: ' +
      engine.line + '.\nHomework: Annotate the first two plies and replay the position with colors assigned to the other player.')
  }
  return weeks.join('\n\n')
}

export async function positionNotes(fen: string) {
  const board = new Chess(fen)
  const engine = await analyzeBoard(fen)
  const labels = {p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'}
  const pieces = board.board().flat().filter(piece => piece !== null)
  const inventories = (['w','b'] as const).map(color => {
    const army = pieces.filter(piece => piece.color === color)
    return (color === 'w' ? 'White' : 'Black') + ' (' + army.length + '): ' +
      army.map(piece => labels[piece.type] + ' ' + piece.square).join(', ')
  })
  const castle = board.moves().filter(san => san.startsWith('O-O'))
  return inventories.join('\n') + '\nKing safety: ' + (board.isCheck() ? 'in check' : 'no check') +
    '; legal castling moves for the side to move: ' + (castle.join(', ') || 'none') +
    '.\nStockfish 17.1, depth 12, from ' + (board.turn() === 'w' ? 'White' : 'Black') +
    '’s perspective: ' + engine.score + '. Candidate line: ' + (engine.line || 'game over') + '.'
}
