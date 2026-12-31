import { expect } from '@playwright/test'
import { Chess } from 'chess.js'
import { DUMMY_PUZZLES } from '../../src/lib/dummy-puzzles'
import type { Page } from 'playwright'
import {
  base,
  blocked,
  button,
  detailLinks,
  fail,
  openDetail,
  partial,
  pass,
  verify,
  type Check,
  type Run,
} from './context'

const italian = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4'
const field = (p: Page) => p.getByPlaceholder(/paste or type FEN/i)
const square = (p: Page, s: string) => p.locator('[data-square="' + s + '"]')
async function studio(run: Run) {
  const p = await run.visit('/fen-converter')
  await expect(p.getByTestId('chessboard')).toHaveCount(1, {timeout:20000})
  await expect(p.getByTestId('chessboard')).toHaveAttribute('data-ready', 'true', {
    timeout: 20000,
  })
  await field(p).waitFor()
  return p
}
async function position(p: Page) {
  await field(p).fill(italian)
  await button(p, 'Load').click()
  await expect(square(p, 'c4').locator('[data-piece="wB"]')).toBeVisible()
}
async function pieces(p: Page) {
  return p.locator('[data-square] [data-piece]').evaluateAll((els) =>
    els
      .map(
        (el) =>
          el.closest('[data-square]')?.getAttribute('data-square') +
          ':' +
          el.getAttribute('data-piece'),
      )
      .sort()
      .join(' '),
  )
}
async function puzzle(run: Run) {
  const p = await run.visit('/puzzles')
  await expect(p.getByTestId('chessboard')).toHaveCount(1, {timeout:20000})
  await expect(p.getByTestId('chessboard')).toHaveAttribute('data-ready', 'true', {
    timeout: 20000,
  })
  await expect(p.locator('[data-square]')).toHaveCount(64)
  return p
}
async function matchingPuzzle(p: Page, reference: Page) {
  const fen = await p.getByTestId('chessboard').getAttribute('data-position')
  if (!fen) return
  const position = new Chess(fen).fen().split(' ').slice(0, 2).join(' ')
  const response = await reference.request.get('/api/daily-puzzles?limit=100&depth=0')
  const data = await response.json()
  for (const row of [...(data.docs ?? []).filter((row: {solutionPgn?:string})=>row.solutionPgn), ...DUMMY_PUZZLES]) {
    const game = new Chess(row.fen)
    if (game.fen().split(' ').slice(0, 2).join(' ') === position)
      return {
        game,
        line: String(row.solutionPgn)
          .replace(/\d+\.(?:\.\.)?/g, ' ')
          .trim()
          .split(/\s+/)
          .filter((x) => !['*', '1-0', '0-1', '1/2-1/2'].includes(x)),
      }
  }
}
async function puzzleMove(run: Run, mode: 'illegal' | 'correct' | 'wrong' | 'solve') {
  let p = await puzzle(run)
  if (mode === 'solve' && run.name !== 'public-browser') {
    const data = await (await (await run.page('admin')).request.get('/api/daily-puzzles?limit=100&depth=0', {headers:{Origin:base}})).json()
    const mate = data.docs?.find(
      (row: { solutionPgn: string; puzzleDate: string }) =>
        row.puzzleDate && Date.parse(row.puzzleDate) <= Date.now() && /#\s*$/.test(row.solutionPgn),
    )
    if (!mate) return blocked('No dated checkmate puzzle is available.')
    p = await run.visit('/puzzles?date=' + mate.puzzleDate.slice(0, 10))
    await expect(p.getByTestId('chessboard')).toHaveAttribute('data-position', new Chess(mate.fen).fen(), { timeout: 20000 })
  }
  const fixture = await matchingPuzzle(p, run.name === 'public-browser' ? p : await run.page('admin'))
  if (!fixture) return blocked('Displayed board has no matching dated puzzle fixture.')
  const { game, line } = fixture
  const expectedPieces = game.board().flat().flatMap(piece => piece
    ? [piece.square + ':' + piece.color + piece.type.toUpperCase()] : []).sort().join(' ')
  await expect.poll(() => pieces(p), {message:'Puzzle pieces did not finish rendering the loaded FEN.'}).toBe(expectedPieces)
  const options = game.moves({ verbose: true })
  const first = options.find((m) => m.san === line[0])
  if (!first)
    return blocked('Stored solution does not begin with a legal move in its supplied position.')
  if (mode === 'illegal') {
    const target = game
      .board()
      .flatMap((rank, i) => rank.map((piece, j) => ({ piece, s: 'abcdefgh'[j] + (8 - i) })))
      .find((x) => !x.piece && !options.some((m) => m.from === first.from && m.to === x.s))
    if (!target) return blocked('No empty illegal target for this fixture.')
    const before = await pieces(p)
    await square(p, first.from).dragTo(square(p, target.s))
    verify(before === (await pieces(p)), 'Illegal drag changed the board.')
    return pass('Illegal drag ' + first.from + '–' + target.s + ' preserved every piece square.')
  }
  if (mode === 'wrong') {
    const wrong = options.find((m) => m.san !== first.san)
    if (!wrong) return blocked('Fixture has only one legal move.')
    const before = await pieces(p)
    await square(p, wrong.from).click()
    await square(p, wrong.to).click()
    await expect(
      p.getByText(/incorrect move|try another tactical path|not the right move/i).first(),
    ).toBeVisible()
    await expect.poll(() => pieces(p), {message:'Incorrect move failed to restore the original position.'}).toBe(before)
    return pass(wrong.san + ' showed retry feedback and preserved the position.')
  }
  for (let i = 0; i < line.length; i++) {
    const move = game.move(line[i])
    if (i % 2 === 0) {
      await square(p, move.from).click()
      await square(p, move.to).click()
    } else {
      await expect(
        square(p, move.to).locator(
          '[data-piece="' + move.color + (move.promotion ?? move.piece).toUpperCase() + '"]',
        ),
      ).toBeVisible()
      if (mode === 'correct')
        return pass('Correct first move and automatic reply ' + move.san + ' verified on board.')
    }
  }
  await expect(p.getByText(/puzzle solved|excellent tactical vision/i).first()).toBeVisible()
  if (mode === 'solve') verify(game.isCheckmate(), 'Stored solution did not end in checkmate.')
  return pass('Played the stored solution through the visible victory state.')
}
export const chessChecks: Record<string, Check> = {
  '2-1': async (r) => {
    const p = await puzzle(r)
    const f = await matchingPuzzle(p, r.name === 'public-browser' ? p : await r.page('admin'))
    if (!f) return partial('64 squares rendered; fixture orientation unverified.')
    const color = f.game.turn() === 'w' ? 'white' : 'black'
    await expect(p.getByTestId('chessboard')).toHaveAttribute('data-orientation', color)
    await expect(p.getByText(new RegExp(color + ' to move', 'i')).first()).toBeVisible()
    return pass('Board placement, orientation and side-to-move label matched the puzzle.')
  },
  '2-2': (r) => puzzleMove(r, 'illegal'),
  '2-3': (r) => puzzleMove(r, 'correct'),
  '2-4': (r) => puzzleMove(r, 'wrong'),
  '2-5': (r) => puzzleMove(r, 'solve'),
  '2-6': async (r) => {
    const p = await puzzle(r)
    await button(p, /^hint\s*$/i).click()
    const hint = p.getByText(/^Hint:/i).first()
    await hint.waitFor()
    const move = (await hint.innerText()).replace(/^Hint: Candidate move is\s*/i, '').trim()
    const fen = await p.getByTestId('chessboard').getAttribute('data-position')
    verify(Boolean(fen && new Chess(fen).moves().includes(move)), 'Hint did not identify a legal candidate in the displayed position.')
    return pass('Hint displayed a legal candidate move: ' + move + '.')
  },
  '2-7': async (r) => {
    let p = await puzzle(r)
    const { docs } = await (await p.request.get('/api/daily-puzzles?limit=10')).json()
    const today = new Date().toISOString().slice(0, 10)
    const row = docs?.find((x: { puzzleDate?: string }) => x.puzzleDate && x.puzzleDate.slice(0, 10) < today)
    if (!row) return blocked('No dated archive fixture.')
    const date = row.puzzleDate.slice(0, 10)
    const followingDay = new Date(Date.parse(date) + 86_400_000).toISOString().slice(0, 10)
    p = await r.visit('/puzzles?date=' + followingDay)
    await p.getByTitle('Previous Day Puzzle').click()
    await expect(p).toHaveURL(url => url.searchParams.get('date') === date, { timeout: 20000 })
    await expect(p.getByTestId('chessboard')).toHaveAttribute('data-position', new Chess(row.fen).fen(), { timeout: 20000 })
    return pass('Selected archive date displayed the matching FEN.')
  },
  '3-1': async (r) => {
    const p = await studio(r)
    await expect(field(p)).toHaveValue(new Chess().fen())
    await expect(p.locator('[data-square] [data-piece]')).toHaveCount(32)
    await button(p, 'Clear Board').waitFor()
    await expect(p.locator('button[title^="White "][title*="(w"]')).toHaveCount(6)
    await expect(p.locator('button[title^="Black "][title*="(b"]')).toHaveCount(6)
    return pass('Both six-piece palettes, 32 board pieces, starting FEN and controls rendered.')
  },
  '3-2': async (r) => {
    const p = await studio(r)
    await position(p)
    const game = new Chess(italian)
    const layout = game
      .board()
      .flat()
      .filter((x) => x !== null)
      .map((x) => x.square + ':' + x.color + x.type.toUpperCase())
      .sort()
      .join(' ')
    verify(layout === (await pieces(p)), 'Rendered board differs from imported FEN.')
    return pass('Every rendered square matched the imported Italian Game FEN.')
  },
  '3-3': async (r) => {
    const p = await studio(r)
    const mode = p.locator('#free-mode')
    await expect(async () => {
      if ((await mode.getAttribute('aria-checked')) === 'true') await mode.click()
      await expect(mode).toHaveAttribute('aria-checked', 'false', { timeout: 1500 })
    }).toPass({ timeout: 20000 })
    await position(p)
    await square(p, 'c4').click()
    await square(p, 'f7').click()
    const game = new Chess(italian)
    game.move('Bxf7+')
    await expect(field(p)).toHaveValue(game.fen())
    await expect(square(p, 'f7').locator('[data-piece="wB"]')).toBeVisible()
    return pass('Bxf7+ captured the pawn and the full FEN matched, with Black to move.')
  },
  '3-4': async (r) => {
    const p = await studio(r)
    const left = await square(p, 'a1').boundingBox()
    await button(p, /Flip \(White\)/).click()
    await expect
      .poll(async () => (await square(p, 'a1').boundingBox())?.x ?? 0)
      .toBeGreaterThan(left!.x)
    await button(p, 'Clear Board').click()
    await expect(p.locator('[data-square] [data-piece]')).toHaveCount(0)
    await button(p, 'Initial Board').click()
    await expect(field(p)).toHaveValue(new Chess().fen())
    return pass('Flipped board geometry, cleared all pieces and restored starting FEN.')
  },
  '3-5': async (r) => {
    const p = await studio(r)
    await expect(p.getByText(/Depth [1-9]\d*\//).first()).toBeVisible({ timeout: 20000 })
    const worker = await p.request.get('/stockfish/stockfish.js')
    const wasm = await p.request.head('/stockfish/stockfish.wasm')
    verify(worker.ok() && wasm.ok() && wasm.headers()['content-type']?.includes('application/wasm'), 'Engine worker or WASM did not load correctly.')
    return pass('Stockfish reached positive search depth and the worker and WASM assets were served successfully.')
  },
  '3-6': async (r) => {
    const p = await studio(r)
    const panel = p.getByText('Stockfish 17 Engine', { exact: true }).locator('../../..')
    await expect(panel).toContainText(/Score(?: for White)?\s*[+−-]?\d+\.\d+/, {timeout: 20000})
    await expect(p.getByLabel(/Stockfish Evaluation:/i).first()).toBeVisible()
    return pass('Engine displayed a numeric score and the evaluation bar was visible.')
  },
  '3-7': async (r) => {
    const p = await studio(r)
    const recommendation = p.getByText('Best Move', { exact: true }).locator('..').locator('span').last()
    const legal = new Chess(await field(p).inputValue()).moves()
    await expect.poll(async () => legal.includes((await recommendation.innerText()).trim()), { timeout: 20000 }).toBe(true)
    return pass('Stockfish displayed a legal best move for the board position.')
  },
  '4-1': async (r) => {
    const p = await r.visit('/games')
    await detailLinks(p, '/games').first().waitFor()
    return pass('Games directory displayed linked game cards.')
  },
  '4-2': async (r) => {
    const p = await r.visit('/games')
    const input = p.getByPlaceholder('Search player, opening, event...')
    const cards = detailLinks(p, '/games')
    await cards.first().waitFor()
    const before = await cards.count()
    if (before < 2) return blocked('Player filtering requires at least two visible game cards.')
    const href = await cards.first().getAttribute('href')
    const game = await (await p.request.get('/api/games/' + href?.split('/').pop())).json()
    verify(Boolean(game.white?.name), 'First game has no named white player.')
    const start = await p.evaluate(() => performance.timeOrigin)
    await input.fill(game.white.name)
    await expect.poll(() => cards.count()).toBeLessThan(before)
    await expect(cards.first()).toContainText(game.white.name)
    verify(await p.evaluate(() => performance.timeOrigin) === start, 'Filtering reloaded the page.')
    return pass('Player search narrowed the visible cards to a matching player without reloading the document.')
  },
  '4-3': async (r) => {
    const p = await openDetail(r, '/games')
    await expect(p.locator('[data-square]')).toHaveCount(64)
    await button(p, 'Next move').waitFor()
    const game = await (await p.request.get('/api' + new URL(p.url()).pathname)).json()
    const replay = new Chess()
    replay.loadPgn(game.pgn)
    const moves = replay.history()
    verify(moves.length > 0, 'Replay fixture contains no notation.')
    const start = new Chess(game.initialFen || replay.getHeaders().FEN || undefined)
    const placement = start.board().flat().flatMap(piece => piece
      ? [piece.square + ':' + piece.color + piece.type.toUpperCase()] : []).sort().join(' ')
    await expect.poll(() => pieces(p)).toBe(placement)
    await expect(p.getByRole('region', {name: 'Move notation'}).getByRole('button')).toHaveText(moves)
    return pass('All starting pieces matched the game FEN and the sidebar showed all ' + moves.length + ' half-moves in PGN order.')
  },
  '4-4': async (r) => {
    const p = await openDetail(r, '/games')
    await button(p, 'Next move').waitFor()
    const start = await pieces(p)
    await button(p, 'Next move').click()
    await expect.poll(() => pieces(p)).not.toBe(start)
    await button(p, 'Previous move').click()
    await expect.poll(() => pieces(p)).toBe(start)
    return pass('Next changed the piece placement and Previous restored it.')
  },
  '4-5': async (r) => {
    if (!r.fixtures.has('DISPOSABLE_DATA')) return blocked('Requires a disposable annotated replay.')
    const admin = await r.page('admin')
    const title = 'Walkthrough notation ' + r.name
    const params = { 'where[title][equals]': title, depth: 0 }
    const existing = await admin.request.get('/api/games', { params })
    verify(existing.ok(), 'Could not look up the notation fixture.')
    const { docs } = await existing.json()
    verify(docs.length <= 1, 'Multiple notation fixtures matched the run.')
    let id = docs[0]?.id
    if (!id) {
      const initialFen = '4r2k/8/K7/8/8/8/8/8 w - - 0 1'
      const game = new Chess(initialFen)
      for (let cycle = 0; cycle < 12; cycle++) {
        for (const san of ['Ka5', 'Kh7', 'Ka6', 'Kh8']) game.move(san)
      }
      for (const san of ['Ka7', 'Re7+', 'Ka6']) game.move(san)
      const res = await admin.request.post('/api/games', {
        headers: { Origin: base },
        data: {title, initialFen, pgn: game.pgn(), gameType: 'coaching_exercise',
          white: {name: 'Fixture White'}, black: {name: 'Fixture Black'}, result: '*'},
      })
      verify(res.ok(), 'Could not create the notation fixture.')
      id = (await res.json()).doc.id
    }
    const p = await r.visit('/games/' + id)
    const move = button(p, 'Re7+')
    await move.click()
    await expect(square(p, 'e7').locator('[data-piece="bR"]')).toBeVisible()
    await expect(square(p, 'a7').locator('[data-piece="wK"]')).toBeVisible()
    await expect(move).toHaveClass(/font-bold/)
    return pass('Clicked 25...Re7+ directly. Black rook on e7, white king on a7 and selected notation highlighted.')
  },
  '4-6': async (r) => {
    const p = await openDetail(r, '/games')
    const play = button(p, 'Auto-play')
    await play.waitFor()
    const before = await pieces(p)
    await play.click()
    await expect.poll(() => pieces(p)).not.toBe(before)
    await button(p, 'Pause').click()
    return pass('Autoplay advanced the board and exposed a working pause control.')
  },
}
