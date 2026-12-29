'use client'

import Link from 'next/link'
import { Chess, type Square } from 'chess.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import ChessBoard from '@/components/chess/chess-board'
import { Button } from '@/components/ui/button'
import { simulClock, simulPosition, type Side, type SimulBoardView, type SimulResult } from '@/lib/chess/simul'
import { flattenPresenceState, getSupabaseRealtimeClient } from '@/lib/supabase/realtime'

function clockText(ms: number) {
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

type SimulPresence = {
  board: string
  side: string
}

export function SimulBoardClient({ id, board, number }: { id: string; board: string; number: number }) {
  const [position, setPosition] = useState<SimulBoardView>()
  const [selected, setSelected] = useState<Square>()
  const [promotion, setPromotion] = useState<{ from: Square; to: Square }>()
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [copyFailed, setCopyFailed] = useState(false)
  const [finishedLoading, setFinishedLoading] = useState(false)
  const [now, setNow] = useState(0)
  const [realtimeConnected, setRealtimeConnected] = useState(false)
  const [boardOnlineCount, setBoardOnlineCount] = useState(0)
  const adjustment = useRef(0)
  const pending = useRef(false)
  const revision = useRef(0)
  const channelRef = useRef<RealtimeChannel | null>(null)
  const presenceKey = useRef(typeof crypto !== 'undefined' ? `${board}:${crypto.randomUUID()}` : board)
  const endpoint = `/api/simuls/${id}/${board}`

  const show = useCallback((data: SimulBoardView, preserveViewer = false) => {
    setStatus(previous => previous.startsWith('Connection interrupted') ? '' : previous)
    adjustment.current = data.serverNow - Date.now()
    setNow(data.serverNow)
    setPosition((prev) => {
      if (!preserveViewer) return data
      if (!prev) return prev
      return {
        ...data,
        side: prev.side,
        canJoin: !prev.side && !data.opponentName,
      }
    })
  }, [])

  useEffect(() => {
    const supabase = getSupabaseRealtimeClient()
    if (!supabase) return

    const channel = supabase.channel(`simul:${id}`, {
      config: {
        broadcast: { self: false },
        presence: { key: presenceKey.current },
      },
    })
    channelRef.current = channel

    channel
      .on('broadcast', { event: 'board_update' }, ({ payload }) => {
        if (!payload || typeof payload !== 'object' || pending.current) return
        const msg = payload as { board?: string; state?: SimulBoardView }
        if (msg.board !== board || !msg.state || typeof msg.state.fen !== 'string' || typeof msg.state.serverNow !== 'number') return
        revision.current++
        show(msg.state, true)
      })
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'live_simul_boards',
          filter: `simul_id=eq.${id}`,
        },
        ({ new: row }) => {
          if (!row || typeof row !== 'object' || pending.current) return
          const record = row as {
            board_key?: string
            host_name?: string
            minutes?: number
            opponent_name?: string | null
            fen?: string
            pgn?: string
            turn?: Side
            started_at?: number | null
            white_ms?: number
            black_ms?: number
            result?: SimulResult | null
          }
          if (record.board_key !== board || typeof record.fen !== 'string') return
          const nowMs = Date.now()
          const minutes = typeof record.minutes === 'number' ? record.minutes : 0
          const computed = simulPosition(
            {
              key: board,
              opponentName: record.opponent_name ?? undefined,
              fen: record.fen,
              pgn: record.pgn ?? '',
              turn: record.turn === 'black' ? 'black' : 'white',
              startedAt: record.started_at ?? undefined,
              whiteMs: record.white_ms ?? 0,
              blackMs: record.black_ms ?? 0,
              result: record.result ?? undefined,
            },
            minutes,
            nowMs,
          )
          revision.current++
          show(
            {
              ...computed,
              hostName: record.host_name ?? 'Host',
              minutes,
              side: null,
              canJoin: false,
              serverNow: nowMs,
            },
            true,
          )
        },
      )
      .on('presence', { event: 'sync' }, () => {
        const count = flattenPresenceState<SimulPresence>(channel).filter((p) => p.board === board).length
        setBoardOnlineCount(count)
      })
      .subscribe((subStatus) => {
        if (subStatus === 'SUBSCRIBED') {
          setRealtimeConnected(true)
          void channel.track({ board, side: 'participant' })
        } else if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT' || subStatus === 'CLOSED') {
          setRealtimeConnected(false)
        }
      })

    return () => {
      setRealtimeConnected(false)
      setBoardOnlineCount(0)
      channelRef.current = null
      void supabase.removeChannel(channel)
    }
  }, [id, board, show])

  useEffect(() => {
    const controller = new AbortController()
    let loading = false
    async function refresh() {
      if (loading || pending.current || document.hidden) return
      loading = true
      const requestedRevision = revision.current
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: 'no-store' })
        if (response.status === 404) {
          setPosition(undefined)
          return
        }
        if (!response.ok) throw new Error()
        const state: SimulBoardView = await response.json()
        if (!pending.current && requestedRevision === revision.current) show(state)
      } catch {
        if (!controller.signal.aborted) setStatus('Connection interrupted. Reconnecting…')
      } finally {
        loading = false
        if (!controller.signal.aborted) setFinishedLoading(true)
      }
    }
    void refresh()
    const polling = window.setInterval(refresh, realtimeConnected ? 30_000 : 2_000)
    const ticker = window.setInterval(() => setNow(Date.now() + adjustment.current), 500)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      controller.abort()
      window.clearInterval(polling)
      window.clearInterval(ticker)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [endpoint, realtimeConnected, show])

  async function send(data: object) {
    if (pending.current) return
    pending.current = true
    revision.current++
    setBusy(true)
    setStatus('')
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      })
      const result: SimulBoardView & { error?: string } = await response.json()
      if (!response.ok) throw new Error(result.error || 'The board is unavailable.')
      show(result)
      setSelected(undefined)
      setPromotion(undefined)
      if (channelRef.current) {
        void channelRef.current.send({
          type: 'broadcast',
          event: 'board_update',
          payload: { board, state: { ...result, side: null, canJoin: false } },
        })
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The board is unavailable.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  const myTurn = Boolean(position?.opponentName && position.side === position.turn && !position.result && !busy && !promotion)
  function requestMove(from: Square, to: Square) {
    if (!myTurn || !position) return false
    const moves = new Chess(position.fen).moves({ square: from, verbose: true })
    const move = moves.find((candidate) => candidate.to === to)
    if (!move) return false
    if (move.promotion) setPromotion({ from, to })
    else void send({ action: 'move', from, to, position: position.fen })
    return true
  }

  const clocks = position ? simulClock(position, position.minutes, now) : null
  return (
    <main className="min-h-screen bg-background px-4 pb-20 pt-24">
      <div className="mx-auto max-w-5xl space-y-5">
        <header className="space-y-2">
          <Link href={position?.side === 'white' ? `/play/simuls/${id}` : '/play'} className="text-sm font-medium text-primary hover:underline">
            {position?.side === 'white' ? 'All exhibition boards' : 'Play chess'}
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">Simultaneous exhibition board {number}</h1>
            {realtimeConnected && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Live · {Math.max(1, boardOnlineCount)} online
              </span>
            )}
          </div>
        </header>
        {!position ? (
          <p>{finishedLoading ? 'This invitation or board is unavailable.' : 'Loading board…'}</p>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,33rem)_19rem] lg:justify-center">
            <ChessBoard position={position.fen} boardOrientation={position.side === 'black' ? 'black' : 'white'}
              allowDragging={myTurn}
              canDragPiece={({ piece }) => piece.pieceType.startsWith(position.side === 'white' ? 'w' : 'b')}
              squareStyles={selected ? { [selected]: { boxShadow: 'inset 0 0 0 4px hsl(var(--primary))' } } : undefined}
              onPieceDrop={({ sourceSquare, targetSquare }) => {
                if (targetSquare) requestMove(sourceSquare as Square, targetSquare as Square)
                return false
              }}
              onSquareClick={(square) => {
                if (!myTurn) return
                const target = square as Square
                if (selected && target !== selected && requestMove(selected, target)) return
                const piece = new Chess(position.fen).get(target)
                setSelected(piece?.color === (position.side === 'white' ? 'w' : 'b') && target !== selected ? target : undefined)
              }} />
            <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Board {number} · {position.minutes ? position.minutes + ' min' : 'Untimed'}
              </p>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-2"><dt>{position.hostName} · White</dt>
                  {position.minutes > 0 && clocks && <dd>{clockText(clocks.whiteMs)}</dd>}
                </div>
                <div className="flex justify-between gap-2"><dt>{position.opponentName || 'Open seat'} · Black</dt>
                  {position.minutes > 0 && clocks && <dd>{clockText(clocks.blackMs)}</dd>}
                </div>
              </dl>
              <p aria-live="polite" className="rounded-lg bg-muted p-3 text-sm font-semibold">{position.result ? `Game ended ${position.result}`
                : position.canJoin ? 'You’re invited to play Black.' : !position.opponentName ? 'Waiting for opponent'
                  : position.side === position.turn ? 'Your move' : 'Opponent’s move'}</p>
              {position.canJoin && <Button disabled={busy} onClick={() => send({ action: 'join' })}>Join board</Button>}
              {position.side === 'white' && !position.opponentName && (
                <Button variant="outline" onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href)
                    setCopyFailed(false)
                    setStatus('Invitation link copied.')
                  } catch {
                    setCopyFailed(true)
                  }
                }}>Copy invitation link</Button>
              )}
              {copyFailed && <p className="text-sm">Copy the invitation from your browser address bar.</p>}
              {status && <p role="status" className="text-sm">{status}</p>}
              {promotion && <div className="flex flex-wrap gap-2">
                {(['q', 'r', 'b', 'n'] as const).map((value, index) => (
                  <Button key={value} size="sm" variant="outline" disabled={busy}
                    onClick={() => send({ action: 'move', ...promotion, promotion: value, position: position.fen })}>
                    {['Queen', 'Rook', 'Bishop', 'Knight'][index]}
                  </Button>
                ))}
                <Button size="sm" variant="ghost" onClick={() => setPromotion(undefined)}>Cancel</Button>
              </div>}
            </section>
          </div>
        )}
      </div>
    </main>
  )
}
