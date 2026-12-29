'use client'
import { useEffect, useState, useRef } from 'react'
import { Chess } from 'chess.js'
import ChessBoard from '@/components/chess/chess-board'
import { position, type Chapter, type Score, assess } from '@/lib/openings/study'

export function Trainer({
  ch,
  done,
  score,
  save,
  initial,
}: {
  ch: Chapter
  done: () => void
  score?: Score
  save: (mode: string, side: string, log: string[]) => Promise<void>
  initial: string
}) {
  const [mode, setMode] = useState(initial),
    [side, choose] = useState(new Chess(ch.fen).turn() as string)
  const [running, run] = useState(false),
    [path, go] = useState<number[]>([]),
    [log, setLog] = useState<string[]>([])
  const [message, say] = useState(''),
    [input, enter] = useState(''),
    [tap, select] = useState(''),
    [timer, tick] = useState(15)
  const [result, finish] = useState(''),
    [sync, status] = useState(''),
    [engineFen, setFen] = useState(''),
    [thinking, think] = useState(false)
  const [focus, focusOn] = useState('')
  const worker = useRef<Worker | null>(null)
  const { node, game } = position(ch, path)
  const board = engineFen ? new Chess(engineFen) : game
  useEffect(() => () => worker.current?.terminate(), [])
  useEffect(() => {
    if (!running || mode !== 'Speed') return
    const id = setTimeout(() => {
      if (timer <= 1) {
        say('Time is up. Try the chapter again.')
        run(false)
      } else tick(timer - 1)
    }, 1000)
    return () => clearTimeout(id)
  }, [timer, running, mode, path])
  function reply(fen: string) {
    if (new Chess(fen).isGameOver()) {
      say('Game over')
      return
    }
    think(true)
    try {
      const w = (worker.current ??= new Worker('/stockfish/stockfish.js'))
      w.onerror = () => {
        think(false)
        say('Engine unavailable. Check the engine files.')
      }
      w.onmessage = (e) => {
        const line = String(e.data)
        if (line.startsWith('bestmove')) {
          think(false)
          const g = new Chess(fen)
          try {
            g.move(line.split(' ')[1])
            setFen(g.fen())
            say(g.isGameOver() ? 'Game over' : 'Your turn')
          } catch {
            say('No reply available')
          }
        }
      }
      w.postMessage('position fen ' + fen)
      w.postMessage('go depth 7')
    } catch {
      think(false)
      say('Engine unavailable')
    }
  }
  function start() {
    const p: number[] = [],
      moves: string[] = []
    let next = ch.root
    if (mode === 'Engine') {
      setFen(ch.fen)
      run(true)
      if (game.turn() !== side) reply(ch.fen)
      return
    }
    if (mode === 'Review' && focus) {
      for (const san of focus.split(' ')) {
        const i = next.next.findIndex((n) => n.san === san)
        if (i < 0) break
        p.push(i)
        moves.push(san)
        next = next.next[i]
      }
    }
    if (side !== position(ch, p).game.turn() && side !== 'both' && next.next.length) {
      const i = mode === 'Random' ? Math.floor(Math.random() * next.next.length) : 0
      p.push(i)
      moves.push(next.next[i].san)
      next = next.next[i]
    }
    if (!next.next.length) {
      say('Choose the other colour for this line.')
      return
    }
    run(true)
    setLog(moves)
    go(p)
    say('')
    tick(15)
    finish('')
    status('')
  }
  async function submit(moves: string[]) {
    status('Saving…')
    try {
      await save(mode, side, moves)
      status('Progress saved')
    } catch {
      status('Save failed')
    }
  }
  function play(raw: string) {
    if (!running || thinking || !raw) return false
    let san = ''
    const g = new Chess(board.fen())
    try {
      san = g.move(raw).san
    } catch {
      say('That move is not legal here.')
      return false
    }
    if (engineFen) {
      setFen(g.fen())
      reply(g.fen())
      return true
    }
    const i = node.next.findIndex((n) => n.san === san)
    const moves = [...log, san]
    if (i < 0) {
      setLog(moves)
      say('Outside this line. Try again.')
      return false
    }
    const p = [...path, i]
    let next = node.next[i]
    if (next.next.length && side !== 'both') {
      const j = mode === 'Random' ? Math.floor(Math.random() * next.next.length) : 0
      p.push(j)
      next = next.next[j]
      moves.push(next.san)
    }
    setLog(moves)
    go(p)
    tick(15)
    say(mode === 'Test' ? '' : next.note || 'Correct')
    if (!next.next.length) {
      const grade = assess(ch, side, moves)
      finish('Complete · ' + grade.correct + '/' + grade.attempts + ' correct')
      run(false)
      void submit(moves)
    }
    return true
  }
  return (
    <div className="oa-grid">
      <section>
        <ChessBoard
          position={board.fen()}
          boardOrientation={side === 'b' ? 'black' : 'white'}
          allowDragging={running && !thinking}
          squareStyles={tap ? { [tap]: { backgroundColor: '#2dd4bf88' } } : undefined}
          onSquareClick={(s) => {
            if (tap) {
              play(tap + s)
              select('')
            } else select(s)
          }}
          onPieceDrop={({ sourceSquare, targetSquare }) =>
            Boolean(targetSquare && play(sourceSquare + targetSquare))
          }
        />
      </section>
      <section className="oa-card">
        <button onClick={done}>← Back to study</button>
        <h2>{ch.title}</h2>
        {!running && !result ? (
          <>
            <label>
              Training mode
              <select
                value={mode}
                onChange={(e) => {
                  if (e.target.value === 'Engine' && side === 'both')
                    choose(new Chess(ch.fen).turn())
                  setMode(e.target.value)
                }}
              >
                {['Practice', 'Test', 'Random', 'Speed', 'Review', 'Engine'].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            {mode === 'Review' && (
              <label>
                Missed position
                <select value={focus} onChange={(e) => focusOn(e.target.value)}>
                  <option value="">Start</option>
                  {score?.mistakes.filter(Boolean).map((line) => (
                    <option key={line}>{line}</option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Play as
              <select value={side} onChange={(e) => choose(e.target.value)}>
                <option value="w">White</option>
                <option value="b">Black</option>
                {mode !== 'Engine' && <option value="both">Both sides</option>}
              </select>
            </label>
            <p>
              {
                {
                  Practice: 'Play the line with hints and automatic replies.',
                  Test: 'Complete the line without hints.',
                  Random: 'The opponent picks among the recorded variations.',
                  Speed: 'You have 15 seconds per move.',
                  Review: 'Revisit missed positions from your last attempt.',
                  Engine:
                    'Play from this chapter against Stockfish on your device. No scores saved.',
                }[mode]
              }
            </p>
            <button className="oa-main" onClick={start}>
              Start training
            </button>
          </>
        ) : null}
        {running && (
          <>
            <h3>
              {thinking ? 'Thinking…' : board.turn() === 'w' ? 'White to move' : 'Black to move'}{' '}
              {mode === 'Speed' && timer + 's'}
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                play(input.trim())
                enter('')
              }}
            >
              <input
                aria-label="Your move"
                autoCapitalize="off"
                autoComplete="off"
                placeholder="Move, e.g. Nf3"
                value={input}
                onChange={(e) => enter(e.target.value)}
              />
              <button className="oa-main" disabled={thinking}>
                Play move
              </button>
            </form>
            {['Practice', 'Review'].includes(mode) && (
              <button
                onClick={() =>
                  say(
                    (node.hint || ch.root.hint || '') +
                      ' · Try ' +
                      node.next.map((n) => n.san).join(' or '),
                  )
                }
              >
                Show hint
              </button>
            )}
          </>
        )}
        <p role="status">{message}</p>
        {result && (
          <>
            <h2>{result}</h2>
            <p>{sync}</p>
            {sync === 'Save failed' && <button onClick={() => submit(log)}>Retry save</button>}
            <button
              disabled={sync === 'Saving…'}
              onClick={() => {
                finish('')
                go([])
                say('')
              }}
            >
              Train again
            </button>
          </>
        )}
      </section>
    </div>
  )
}
