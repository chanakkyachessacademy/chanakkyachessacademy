import { expect, test, type Page } from '@playwright/test'
import { Chess } from 'chess.js'
import { demoChessPrefix } from '../../scripts/seed-demo-chess-catalog'
import { puzzleSolutionMoves } from '../../src/lib/chess/puzzle-solution'
import { localTestPersonas } from '../../src/lib/qa-personas'
import type { DailyPuzzle, Game } from '../../src/payload-types'

const demoOrigin = process.env.QA_CLIENT_DEMO_BROWSER_ORIGIN
if (demoOrigin && !['http://localhost:3105', 'http://localhost:3106'].includes(demoOrigin)) {
  throw Error('Use the disposable demo:client origin for client demo chess testing.')
}

const square = (page: Page, id: string) => page.locator(`[data-square="${id}"]`)
const piece = (page: Page, side: string, type: string, id: string) =>
  square(page, id).locator(`[data-piece="${side}${type.toUpperCase()}"]`)

async function catalog<T>(page: Page, collection: 'games' | 'daily-puzzles') {
  const response = await page.request.get(`${demoOrigin}/api/${collection}`, {
    params: { 'where[title][contains]': demoChessPrefix, limit: 100, depth: 0 },
  })
  expect(response.ok()).toBe(true)
  return (await response.json()).docs as T[]
}

async function solve(page: Page, puzzle: DailyPuzzle) {
  await page.goto(`${demoOrigin}/puzzles?date=${puzzle.puzzleDate.slice(0, 10)}`)
  await expect(page.getByRole('heading', { name: puzzle.title, exact: true })).toBeVisible()
  await expect(page.getByText(new RegExp(puzzle.whoToMove + ' to move', 'i'))).toBeVisible()
  const board = new Chess(puzzle.fen)
  await expect(page.getByTestId('chessboard')).toHaveAttribute('data-position', board.fen())
  for (const [index, san] of puzzleSolutionMoves(puzzle.solutionPgn).entries()) {
    const move = board.move(san)
    if (index % 2 === 0) {
      await square(page, move.from).click()
      await square(page, move.to).click()
    }
    await expect(piece(page, move.color, move.promotion ?? move.piece, move.to)).toBeVisible()
  }
  await expect(page.getByText(/Puzzle Solved!/i).first()).toBeVisible()
}

test.describe('seeded client demo chess catalog', () => {
  test.skip(!demoOrigin, 'Requires a disposable demo:client database with the chess catalog seeded.')

  test('shows student games and masterclasses and replays both', async ({ page }) => {
    const games = await catalog<Game>(page, 'games')
    expect(games).toHaveLength(24)
    const selections = [
      { category: 'Student Games', type: 'student_game', title: 'An Open e-file' },
      { category: 'Masterclasses', type: 'coaching_exercise', title: 'Rook behind the passer' },
    ]
    for (const { category, type, title } of selections) {
      const game = games.find(row => row.title === demoChessPrefix + title)!
      await page.goto(`${demoOrigin}/games`)
      await page.getByRole('button', { name: category, exact: true }).click()
      const cards = page.getByRole('link').filter({ hasText: demoChessPrefix })
      await expect(cards).toHaveCount(12)
      expect(game.gameType).toBe(type)
      await cards.filter({ hasText: game.title }).click()
      await expect(page.getByRole('heading', { name: game.title })).toBeVisible()

      const replay = new Chess()
      replay.loadPgn(game.pgn)
      const moves = replay.history({ verbose: true })
      const first = moves[0]
      const last = moves[moves.length - 1]
      await page.getByRole('button', { name: 'Next move', exact: true }).click()
      await expect(piece(page, first.color, first.promotion ?? first.piece, first.to)).toBeVisible()
      await page.getByRole('button', { name: 'Last move', exact: true }).click()
      await expect(piece(page, last.color, last.promotion ?? last.piece, last.to)).toBeVisible()
    }
  })

  test('plays full archived lines across three levels and both sides to move', async ({ page }) => {
    const puzzles = await catalog<DailyPuzzle>(page, 'daily-puzzles')
    expect(puzzles).toHaveLength(36)
    for (const [title, level, side] of [
      ['A knight forks king and queen', 'beginner', 'white'],
      ['Take away the corner exits', 'intermediate', 'black'],
      ['A knight check opens the queen’s path', 'advanced', 'white'],
    ]) {
      const puzzle = puzzles.find(row => row.title === demoChessPrefix + title)!
      expect([puzzle.difficulty, puzzle.whoToMove]).toEqual([level, side])
      await solve(page, puzzle)
    }
  })

  test('records a demo student solve and retains it after reload', async ({ page, request }) => {
    const puzzles = await catalog<DailyPuzzle>(page, 'daily-puzzles')
    const learner = localTestPersonas.find(persona => persona.role === 'student')!
    const admin = localTestPersonas.find(persona => persona.role === 'admin')!
    const headers = { Origin: demoOrigin! }
    const signIn = await page.request.post(`${demoOrigin}/api/users/login`, {
      headers, data: { email: learner.email, password: learner.password },
    })
    expect(signIn.ok()).toBe(true)
    const studentId = (await signIn.json()).user.id as string
    const adminSignIn = await request.post(`${demoOrigin}/api/users/login`, {
      headers, data: { email: admin.email, password: admin.password },
    })
    expect(adminSignIn.ok()).toBe(true)
    const solvedAttempts = async () => {
      const response = await request.get(`${demoOrigin}/api/puzzle-attempts`, {
        headers, params: { 'where[user][equals]': studentId, 'where[solved][equals]': true, limit: 100, depth: 0 },
      })
      expect(response.status()).toBe(200)
      return (await response.json()).docs as { puzzle: string }[]
    }
    const previous = new Set((await solvedAttempts()).map(attempt => attempt.puzzle))
    const puzzle = puzzles.find(row => row.difficulty === 'beginner' && !previous.has(row.id))
      ?? puzzles.find(row => row.difficulty === 'beginner')!
    await page.goto(`${demoOrigin}/dashboard`)
    const progress = page.getByRole('link', { name: /Tactical Puzzles/ }).locator('p').first()
    const before = Number(await progress.innerText())
    await solve(page, puzzle)
    await expect.poll(async () => (await solvedAttempts()).some(attempt => attempt.puzzle === puzzle.id)).toBe(true)
    await page.goto(`${demoOrigin}/dashboard`)
    const expected = String(before + (previous.has(puzzle.id) ? 0 : 1))
    await expect(progress).toHaveText(expected)
    await page.reload()
    await expect(progress).toHaveText(expected)
  })
})
