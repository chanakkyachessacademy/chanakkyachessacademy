import { Chess, DEFAULT_POSITION } from 'chess.js'

export type Side = 'white' | 'black'
export type SimulResult = '1-0' | '0-1' | '1/2-1/2'

export type SimulBoard = {
  key: string
  opponentId?: string
  opponentName?: string
  fen: string
  pgn: string
  turn: Side
  startedAt?: number
  whiteMs: number
  blackMs: number
  result?: SimulResult
}

export type SimulBoardView = Omit<SimulBoard, 'opponentId'> & {
  hostName: string
  side: Side | null
  minutes: number
  canJoin: boolean
  serverNow: number
}

export function blankSimulBoard(key: string, minutes: number): SimulBoard {
  return {
    key, fen: DEFAULT_POSITION, pgn: '', turn: 'white',
    whiteMs: minutes * 60_000, blackMs: minutes * 60_000,
  }
}

export function simulClock(board: Pick<SimulBoard, 'turn' | 'startedAt' | 'result' | 'whiteMs' | 'blackMs'>, minutes: number, now: number) {
  const elapsed = minutes && board.startedAt && !board.result ? Math.max(0, now - board.startedAt) : 0
  return {
    whiteMs: Math.max(0, board.whiteMs - (board.turn === 'white' ? elapsed : 0)),
    blackMs: Math.max(0, board.blackMs - (board.turn === 'black' ? elapsed : 0)),
  }
}

export function simulPosition(board: SimulBoard, minutes: number, now: number): SimulBoard {
  const clocks = simulClock(board, minutes, now)
  if (minutes && board.startedAt && !board.result && (!clocks.whiteMs || !clocks.blackMs)) {
    const game = new Chess(board.fen)
    // Keep bare-king and common insufficient-material flag falls drawn.
    const winner = board.turn === 'white' ? 'b' : 'w'
    const material = game.board().flat().filter((piece) => piece?.color === winner && piece.type !== 'k')
    const draw = game.isInsufficientMaterial() || !material.length
    return { ...board, ...clocks, result: draw ? '1/2-1/2' : board.turn === 'white' ? '0-1' : '1-0' }
  }
  return board
}

export function simulMove(board: SimulBoard, side: Side, move: { from: string; to: string; promotion?: string }, minutes: number, now: number): SimulBoard | null {
  if (!board.opponentId || board.result || side !== board.turn) return null
  const current = simulPosition(board, minutes, now)
  if (current.result) return current
  const game = new Chess()
  try {
    if (board.pgn) game.loadPgn(board.pgn)
    game.move(move)
  } catch {
    return null
  }
  const turn = game.turn() === 'w' ? 'white' : 'black'
  const result = game.isCheckmate() ? (turn === 'white' ? '0-1' : '1-0') : game.isDraw() ? '1/2-1/2' : undefined
  if (result) game.setHeader('Result', result)
  return { ...board, ...simulClock(board, minutes, now), fen: game.fen(), pgn: game.pgn(), turn, result, startedAt: now }
}
