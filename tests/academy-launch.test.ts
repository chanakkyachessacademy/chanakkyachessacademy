import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import { DUMMY_PUZZLES } from '../src/lib/dummy-puzzles'
import { puzzleSolutionMoves } from '../src/lib/chess/puzzle-solution'
import { academyDay, loadActivity } from '../src/lib/chess/game-activity'

test('starter positions are distinct', () => {
  assert.equal(new Set(DUMMY_PUZZLES.map((p) => p.fen)).size, 12)
})
for (const puzzle of DUMMY_PUZZLES) {
  test(puzzle.title || puzzle.id, () => {
    const board = new Chess(puzzle.fen)
    const moves = puzzleSolutionMoves(puzzle.solutionPgn)
    assert.deepEqual(
      board.moves().filter((m) => m.endsWith('#')),
      moves,
    )
    board.move(moves[0])
    assert.ok(board.isCheckmate())
  })
}

test('Lichess sync stores time controls by Indian calendar day', async () => {
  const now = Date.now()
  const row = {
    variant: 'standard',
    status: 'mate',
    winner: 'white',
    createdAt: now - 1000,
    players: { white: { user: { id: 'learner' } }, black: {} },
    speed: 'rapid',
    clock: { initial: 600, increment: 5 },
  }
  const { days } = await loadActivity('lichess', 'learner', now, undefined, async () =>
    JSON.stringify(row),
  )
  assert.deepEqual(days[academyDay(row.createdAt)].formats, { 'Lichess · rapid 600s + 5s': 1 })
})
