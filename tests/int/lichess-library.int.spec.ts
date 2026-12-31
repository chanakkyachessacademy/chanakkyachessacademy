import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { Chess } from 'chess.js'
import { columns, decodePuzzle, mateAlternative } from '@/lib/chess/lichess'
import { defaults, matches } from '@/lib/chess/library-db'
import { puzzleSolutionMoves } from '@/lib/chess/puzzle-solution'
import { DEFAULT_LICHESS_PUZZLE, DUMMY_PUZZLES, getDailyDummyPuzzle, getRandomDummyPuzzle } from '@/lib/dummy-puzzles'

const row =
  '00sHx,q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17,e8d7 a2e6 d7d8 f7f8,1760,80,83,72,mate mateIn2 middlegame short,https://lichess.org/yyznGmXs/black#34,Italian_Game,'
describe('Lichess puzzle library', () => {
  it('imports the downloadable CSV example with both optional values blank', () => {
    const [header, example] = readFileSync('public/lichess-puzzle-example.csv', 'utf8')
      .trim()
      .split(/\r?\n/)
    expect(header).toBe(columns)
    const entry = decodePuzzle(example.split(','))
    expect(entry.id).toBe('00008')
    expect(entry.raw.slice(9)).toEqual(['', ''])
  })
  it('applies the setup move before grading and retains the source', () => {
    const entry = decodePuzzle(row.split(','))
    const board = new Chess(entry.fen)
    expect(board.turn()).toBe('w')
    expect(board.get('d7')?.type).toBe('k')
    expect(entry.solution).toBe('Be6+ Kd8 Qf8#')
    expect(entry.raw.join(',')).toBe(row)
    expect(
      matches(
        { ...defaults, theme: 'mateIn2', min: 1760, pop: 83 },
        entry.rating,
        entry.popularity,
        entry.themes,
      ),
    ).toBe(true)
    expect(matches({ ...defaults, max: 1759 }, entry.rating, entry.popularity, entry.themes)).toBe(
      false,
    )
  })
  it('rejects malformed and illegal rows', () => {
    for (const bad of [row.replace('a2e6', 'a2a8'), row.replace('83', '101'), row.slice(0, -1)])
      expect(() => decodePuzzle(bad.split(','))).toThrow()
  })
  it('accepts a different checkmate but rejects non-mates', () => {
    const fen = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1'
    const mates = new Chess(fen).moves().filter((m) => m.endsWith('#'))
    expect(mates.length).toBeGreaterThan(1)
    expect(mateAlternative(fen, [mates[0]], [mates[1]])).toBe(true)
    expect(mateAlternative(fen, [mates[0]], ['Qg5'])).toBe(false)
  })
  it('validates the reference Lichess problem and every starter checkmate', () => {
    const entry = decodePuzzle(row.split(','))
    expect(DEFAULT_LICHESS_PUZZLE.fen).toBe(entry.fen)
    expect(puzzleSolutionMoves(DEFAULT_LICHESS_PUZZLE.solutionPgn).join(' ')).toBe(entry.solution)
    expect(DUMMY_PUZZLES.length).toBeGreaterThan(0)
    for (const fallback of [getDailyDummyPuzzle(), getRandomDummyPuzzle(), ...DUMMY_PUZZLES]) {
      expect(DUMMY_PUZZLES.some(puzzle => puzzle.fen === fallback.fen)).toBe(true)
      expect(fallback.whoToMove).toBe('white')
      const moves = puzzleSolutionMoves(fallback.solutionPgn)
      expect(moves).toHaveLength(1)
      const board = new Chess(fallback.fen)
      for (const san of moves) board.move(san, { strict: true })
      expect(board.isCheckmate()).toBe(true)
    }
  })
})
