'use client'

import { Chess, type Square } from 'chess.js'
import { useEffect, useRef, useState } from 'react'
import ChessBoard from '@/components/chess/chess-board'
import GameViewer from '@/components/chess/game-viewer'
import { Button } from '@/components/ui/button'
import { humanStyleMove } from '@/lib/chess/human-style'

type Side = 'white' | 'black'
type Opponent = 'stockfish' | 'human' | 'maia'
type Promotion = 'q' | 'r' | 'b' | 'n'
type BoardMove = { from: Square; to: Square }

const promotions: { value: Promotion; label: string }[] = [
  { value: 'q', label: 'Queen' },
  { value: 'r', label: 'Rook' },
  { value: 'b', label: 'Bishop' },
  { value: 'n', label: 'Knight' },
]

function snapshot(game: Chess) {
  return {
    fen: game.fen(), turn: game.turn(), check: game.inCheck(),
    finished: game.isGameOver(), checkmate: game.isCheckmate(),
    history: game.history(), pgn: game.pgn(),
  }
}

export function ComputerGame({ canPlayMaia = false }: { canPlayMaia?: boolean }) {
  const board = useRef<Chess | null>(null)
  const [position, setPosition] = useState(() => snapshot(new Chess()))
  const [side, setSide] = useState<Side>('white')
  const [level, setLevel] = useState(5)
  const [opponent, setOpponent] = useState<Opponent>('stockfish')
  const [session, setSession] = useState<{ side: Side; level: number; opponent: Opponent }>()
  const [selected, setSelected] = useState<Square>()
  const [promotion, setPromotion] = useState<BoardMove>()
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [review, setReview] = useState(false)
  const playerColor = session?.side === 'black' ? 'b' : 'w'
  const { fen, finished, checkmate } = position
  const computerTurn = Boolean(session && !finished && position.turn !== playerColor)
  const playerTurn = Boolean(session && !computerTurn && !finished && !promotion)

  useEffect(() => {
    const game = board.current
    if (!session || !computerTurn || !game) return
    if (session.opponent === 'maia') {
      const controller = new AbortController()
      void fetch('/api/play/maia', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ moves: game.history({ verbose: true }).map((move) => move.lan) }),
      }).then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error)
        if (controller.signal.aborted || board.current !== game) return
        game.move(data.move)
        setPosition(snapshot(game))
      }).catch((error: unknown) => {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Maia is unavailable.')
      })
      return () => controller.abort()
    }
    if (session.opponent === 'human') {
      const timer = window.setTimeout(() => {
        if (board.current !== game) return
        const move = humanStyleMove(game, session.level)
        if (!move) return
        game.move(move)
        setPosition(snapshot(game))
      }, 500)
      return () => window.clearTimeout(timer)
    }
    let engine: Worker
    try {
      engine = new Worker('/stockfish/stockfish.js')
    } catch {
      const errorTimer = window.setTimeout(() => setError('Stockfish could not start.'), 0)
      return () => window.clearTimeout(errorTimer)
    }

    function stop() {
      window.clearTimeout(timeout)
      engine.terminate()
    }

    function fail() {
      stop()
      setError('Stockfish could not complete its move.')
    }

    const timeout = window.setTimeout(fail, 15_000)
    engine.onerror = fail
    engine.onmessage = ({ data }) => {
      if (typeof data !== 'string' || board.current !== game) return
      if (data.trim() === 'uciok') {
        engine.postMessage(`setoption name Skill Level value ${session.level}`)
        engine.postMessage('isready')
      } else if (data.trim() === 'readyok') {
        const moves = game.history({ verbose: true }).map((move) => move.lan).join(' ')
        engine.postMessage(moves ? `position startpos moves ${moves}` : 'position startpos')
        engine.postMessage(`go movetime ${250 + session.level * 25}`)
      } else if (data.startsWith('bestmove')) {
        const move = data.match(/^bestmove ([a-h][1-8])([a-h][1-8])([qrbn])?(?:\s|$)/)
        if (!move) {
          fail()
          return
        }

        try {
          game.move({ from: move[1], to: move[2], promotion: move[3] })
          setPosition(snapshot(game))
          stop()
        } catch {
          fail()
        }
      }
    }
    engine.postMessage('uci')
    return stop
  }, [computerTurn, fen, retry, session])

  function start() {
    board.current = new Chess()
    setPosition(snapshot(board.current))
    setSession({ side, level, opponent })
    setSelected(undefined)
    setPromotion(undefined)
    setError('')
    setReview(false)
  }

  function movePiece(move: BoardMove, piece?: Promotion) {
    const game = board.current
    if (!game) return false
    try {
      game.move({ ...move, promotion: piece })
      setPosition(snapshot(game))
      setPromotion(undefined)
      setSelected(undefined)
      return true
    } catch {
      return false
    }
  }

  function requestMove(from: Square, to: Square) {
    const game = board.current
    if (!playerTurn || !game || game.turn() !== playerColor) return false
    const moves = game.moves({ square: from, verbose: true })
    if (moves.some((move) => move.to === to && move.promotion)) {
      setPromotion({ from, to })
      return false
    }
    return movePiece({ from, to })
  }

  const opponentName = session?.opponent === 'maia' ? 'Maia' : session?.opponent === 'human' ? 'Human-style opponent' : 'Stockfish'
  const result = checkmate ? (position.turn === 'w' ? '0-1' : '1-0') : finished ? '1/2-1/2' : '*'
  const status = !session ? 'Choose a side and level to start.'
    : checkmate ? (position.turn === playerColor ? `${opponentName} wins by checkmate.` : 'You win by checkmate.')
    : finished ? 'Game drawn.'
    : promotion ? 'Choose a promotion piece.'
    : error || (computerTurn ? `${opponentName} is thinking…` : position.check ? 'Your move. You are in check.' : 'Your move.')

  if (review && session) {
    const white = session.side === 'white' ? 'You' : opponentName
    const black = session.side === 'black' ? 'You' : opponentName
    return (
      <>
        <Button variant="outline" onClick={() => setReview(false)}>Back to practice board</Button>
        <GameViewer game={{ id: 'computer-practice', title: `Practice against ${opponentName}`, pgn: position.pgn, result,
          white: { name: white }, black: { name: black } }} />
      </>
    )
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <ChessBoard
        position={fen}
        boardOrientation={session?.side ?? side}
        allowDragging={playerTurn}
        canDragPiece={({ piece }) => piece.pieceType.startsWith(playerColor)}
        squareStyles={selected ? { [selected]: { boxShadow: 'inset 0 0 0 4px hsl(var(--primary))' } } : undefined}
        onPieceDrop={({ sourceSquare, targetSquare }) => Boolean(targetSquare && requestMove(sourceSquare as Square, targetSquare as Square))}
        onSquareClick={(square) => {
          if (!playerTurn) return
          const target = square as Square
          if (selected && selected !== target && requestMove(selected, target)) return
          setSelected(board.current?.get(target)?.color === playerColor && selected !== target ? target : undefined)
        }}
      />
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); start() }}>
          <label className="block space-y-2 text-sm font-semibold">
            <span>Opponent</span>
            <select value={opponent} onChange={(event) => {
              const value = event.target.value
              setOpponent(value === 'human' || value === 'maia' ? value : 'stockfish')
            }}
              className="block w-full rounded-lg border bg-background p-2">
              <option value="stockfish">Stockfish</option>
              <option value="human">Human-style opponent</option>
              {canPlayMaia && <option value="maia">Maia (human-trained)</option>}
            </select>
          </label>
          <label className="block space-y-2 text-sm font-semibold">
            <span>Play as</span>
            <select value={side} onChange={(event) => setSide(event.target.value === 'black' ? 'black' : 'white')}
              className="block w-full rounded-lg border bg-background p-2">
              <option value="white">White</option>
              <option value="black">Black</option>
            </select>
          </label>
          {opponent !== 'maia' && <label className="block space-y-2 text-sm font-semibold">
            <span>{opponent === 'stockfish' ? 'Stockfish level' : 'Human-style level'}</span>
            <select value={level} onChange={(event) => setLevel(Number(event.target.value))}
              className="block w-full rounded-lg border bg-background p-2">
              {Array.from({ length: 20 }, (_, index) => index + 1).map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </label>}
          <Button type="submit" className="w-full">{session ? 'New game' : 'Start game'}</Button>
        </form>
        <p role="status" className="text-sm font-medium">{status}</p>
        {error && (
          <Button variant="outline" onClick={() => { setError(''); setRetry((count) => count + 1) }}>Retry move</Button>
        )}
        {promotion && (
          <div className="flex flex-wrap gap-2">
            {promotions.map(({ value, label }) => (
              <Button key={value} variant="outline" size="sm" onClick={() => movePiece(promotion, value)}>{label}</Button>
            ))}
            <Button variant="ghost" size="sm" onClick={() => setPromotion(undefined)}>Cancel</Button>
          </div>
        )}
        {position.history.length > 0 && (
          <p className="max-h-32 overflow-auto rounded-lg bg-muted p-3 font-mono text-sm">{position.history.join(' ')}</p>
        )}
        {finished && <Button variant="outline" onClick={() => setReview(true)}>Analyze game</Button>}
      </section>
    </div>
  )
}
