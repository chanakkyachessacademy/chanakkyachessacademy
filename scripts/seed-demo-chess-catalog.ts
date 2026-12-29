import { Chess } from 'chess.js'
import type { Payload } from 'payload'
import { puzzleSolutionMoves } from '../src/lib/chess/puzzle-solution'
import type { DailyPuzzle, Game } from '../src/payload-types'
import { academyGames, coachingStudies, composedPuzzles } from './demo-chess-catalog'

export const demoChessPrefix = 'Academy demo · '

type PuzzleData = Pick<DailyPuzzle, 'title' | 'fen' | 'whoToMove' | 'difficulty' | 'theme' | 'rating' |
  'solutionPgn' | 'solutionExplanation'>
type GameData = Pick<Game, 'title' | 'pgn' | 'result' | 'gameType' | 'white' | 'black'>

function unique(values: string[], label: string) {
  if (new Set(values).size !== values.length) throw Error('Duplicate demo ' + label)
}

export function validatedDemoChessCatalog() {
  const games: GameData[] = [...academyGames, ...coachingStudies].map(entry => {
    const board = new Chess(entry.fen)
    const gameType = entry.result === '*' ? 'coaching_exercise' : 'student_game'
    board.setHeader('Event', gameType === 'student_game' ? 'Fictional academy match' : 'Academy coaching study')
    board.setHeader('White', entry.white)
    board.setHeader('Black', entry.black)
    board.setHeader('Result', entry.result)
    if (entry.opening) board.setHeader('Opening', entry.opening)
    if (entry.eco) board.setHeader('ECO', entry.eco)
    if (entry.termination) board.setHeader('Termination', entry.termination)
    for (const [index, move] of entry.moves.split(' ').entries()) {
      board.move(move, { strict: true })
      if (index === 0) board.setComment(entry.note)
    }
    const pgn = board.pgn()
    const replay = new Chess()
    replay.loadPgn(pgn, { strict: true })
    const expected = replay.isCheckmate() ? (replay.turn() === 'w' ? '0-1' : '1-0') :
      replay.isDraw() ? '1/2-1/2' : '*'
    const validDeclaredResult = expected === '*' && (
      (entry.termination === 'resignation' && (entry.result === '1-0' || entry.result === '0-1')) ||
      (entry.termination === 'draw agreement' && entry.result === '1/2-1/2')
    )
    if (replay.getHeaders().Result !== entry.result || !pgn.endsWith(entry.result) ||
      replay.fen() !== board.fen() || (expected !== entry.result && !validDeclaredResult)) {
      throw Error('Invalid demo game result for ' + entry.title)
    }
    return {
      title: demoChessPrefix + entry.title, pgn, result: entry.result, gameType,
      white: { name: entry.white }, black: { name: entry.black },
    }
  })

  const puzzles: PuzzleData[] = composedPuzzles.map(entry => {
    const board = new Chess(entry.fen)
    const whoToMove = board.turn() === 'w' ? 'white' : 'black'
    if (board.isGameOver()) throw Error('Demo puzzle starts in a finished position: ' + entry.title)
    const tokens = entry.moves.split(' ')
    const solutionPgn = tokens.map((san, index) => {
      const number = board.moveNumber()
      const side = board.turn()
      board.move(san, { strict: true })
      if (side === 'w') return `${number}. ${san}`
      return index === 0 ? `${number}... ${san}` : san
    }).join(' ')
    if ((entry.mate && !board.isCheckmate()) || puzzleSolutionMoves(solutionPgn).join(' ') !== entry.moves) {
      throw Error('Demo puzzle solution does not match the board or the puzzle player: ' + entry.title)
    }
    return {
      title: demoChessPrefix + entry.title, fen: entry.fen, whoToMove,
      difficulty: entry.difficulty, theme: entry.theme, rating: entry.rating,
      solutionPgn, solutionExplanation: entry.explanation,
    }
  })
  unique(games.map(game => game.title), 'game title')
  unique(puzzles.map(puzzle => puzzle.title), 'puzzle title')
  unique(puzzles.map(puzzle => puzzle.fen.split(' ').slice(0, 4).join(' ')), 'puzzle position')
  if (games.filter(game => game.gameType === 'student_game').length !== 12 ||
      games.filter(game => game.gameType === 'coaching_exercise').length !== 12 ||
      puzzles.length !== 36 ||
      ['beginner', 'intermediate', 'advanced'].some(level => puzzles.filter(p => p.difficulty === level).length !== 12)) {
    throw Error('Demo chess catalog must have 12 games of each category and 12 puzzles at each difficulty.')
  }
  return { games, puzzles }
}

export async function seedDemoChessCatalog(payload: Payload, now = new Date()) {
  const { games, puzzles } = validatedDemoChessCatalog()
  const context = { isSeeding: true, disableRevalidate: true }
  const { docs: savedGames } = await payload.find({
    collection: 'games', where: { title: { in: games.map(game => game.title) } },
    select: { title: true }, limit: games.length, depth: 0,
  })
  const savedGameTitles = new Set(savedGames.map(game => game.title))
  for (const game of games) {
    if (!savedGameTitles.has(game.title)) await payload.create({ collection: 'games', data: game, context })
  }

  const puzzleRows = await payload.find({
    collection: 'daily-puzzles', select: { title: true, puzzleDate: true }, pagination: false, depth: 0,
  })
  const savedPuzzleTitles = new Set(puzzleRows.docs.map(puzzle => puzzle.title))
  const reservedDays = new Set(puzzleRows.docs.map(puzzle => puzzle.puzzleDate.slice(0, 10)))
  const date = new Date(now)
  date.setUTCHours(0, 0, 0, 0)
  for (const puzzle of puzzles) {
    if (savedPuzzleTitles.has(puzzle.title)) continue
    while (reservedDays.has(date.toISOString().slice(0, 10))) date.setUTCDate(date.getUTCDate() - 1)
    const puzzleDate = date.toISOString()
    await payload.create({ collection: 'daily-puzzles', data: { ...puzzle, puzzleDate }, context })
    reservedDays.add(puzzleDate.slice(0, 10))
  }
}
