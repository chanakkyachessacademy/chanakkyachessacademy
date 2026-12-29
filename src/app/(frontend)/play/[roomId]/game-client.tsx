'use client'

import { useActiveSessionGuard } from '@/hooks/useActiveSessionGuard'
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import Link from 'next/link'
import { Chess, type Square } from 'chess.js'
import ChessBoard from '@/components/chess/chess-board'
import BoardThemeSelector from '@/components/chess/board-theme-selector'
import { getSavedBoardTheme, BoardThemeKey } from '@/lib/chess/board-themes'
import { playMoveSound, playCaptureSound, playCheckSound } from '@/lib/chess/sound'
import { MaterialGraveyard } from '@/components/chess/material-graveyard'
import { WebRTCChessPeer, PeerMessage, type RoomState } from '@/lib/chess/webrtc-peer'
import {
  Copy,
  Check,
  Share2,
  RotateCcw,
  Flag,
  Handshake,
  Trophy,
  Sparkles,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { academyConfig } from '@/config/academy.config'
import { Card, CardContent } from '@/components/ui/card'
import { toast } from 'sonner'
import { cn } from '@/utilities/ui'
import { savePlayedGameLocally } from '@/lib/db'

const subscribeOrigin = () => () => {}
interface OnlineGameClientProps {
  tournament?: { name: string; href: string }
  initialGame: import('@/payload-types').OnlineGame
  isHost: boolean
  user: { name?: string | null } | null
}

function formatClockTime(seconds: number): string {
  if (seconds <= 0) return '00:00'
  const whole = Math.ceil(seconds)
  const mins = Math.floor(whole / 60)
  const secs = whole % 60
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`)
  return `${pad(mins)}:${pad(secs)}`
}

export function OnlineGameClient({ initialGame, isHost, user, tournament }: OnlineGameClientProps) {
  const roomId = initialGame.roomId
  const hostColor: 'white' | 'black' = initialGame.hostColor === 'black' ? 'black' : 'white'
  const myColor: 'white' | 'black' = isHost ? hostColor : hostColor === 'white' ? 'black' : 'white'
  const opponentColor: 'white' | 'black' = myColor === 'white' ? 'black' : 'white'

  // Board theme
  const [boardTheme, setBoardTheme] = useState<BoardThemeKey>(() => getSavedBoardTheme())
  const [boardOrientation, setBoardOrientation] = useState<'white' | 'black'>(myColor)

  // Chess Game State
  const [game, setGame] = useState(() => {
    if (!initialGame.pgn) return new Chess(initialGame.fen || undefined)
    const board = new Chess()
    board.loadPgn(initialGame.pgn)
    return board
  })
  const [gameStatus, setGameStatus] = useState<string>(initialGame.status || 'waiting')
  const [winner, setWinner] = useState<string | null>(initialGame.winner || null)
  const [archivedGameId, setArchivedGameId] = useState<string | number | null>(null)

  // WebRTC Peer Connection State
  const [direct, setDirect] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const peerRef = useRef<WebRTCChessPeer | null>(null)

  // Clocks
  const initialSeconds = initialGame.initialTimeSeconds || 600
  const incrementSeconds = initialGame.incrementSeconds || 0
  const hasClock = initialGame.timeControl !== 'casual' && initialSeconds > 0

  const [whiteTime, setWhiteTime] = useState<number>(
    initialGame.whiteTimeRemaining ?? initialSeconds,
  )
  const [blackTime, setBlackTime] = useState<number>(
    initialGame.blackTimeRemaining ?? initialSeconds,
  )
  const [taken, setTaken] = useState(false)
  const reloadFinished = useActiveSessionGuard(gameStatus === 'active' && !taken)
  const [joined, setJoined] = useState(false)
  const pending = useRef(false)
  const ending = useRef(false)
  const clock = useRef({ at: 0, white: whiteTime, black: blackTime })
  const restore = (pgn?: string) => {
    const board = new Chess()
    if (pgn) board.loadPgn(pgn)
    return board
  }
  // Interactive Click-to-Move and highlights state
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null)
  const [legalMoves, setLegalMoves] = useState<string[]>([])
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null)

  // Draw offer state
  const [drawOfferedByMe, setDrawOfferedByMe] = useState(false)
  const [drawOfferedToMe, setDrawOfferedToMe] = useState(false)

  // Copy Link helpers
  const [copiedLink, setCopiedLink] = useState(false)
  const shareUrl = React.useSyncExternalStore(
    subscribeOrigin,
    () => window.location.origin + '/play/' + roomId,
    () => '',
  )

  // Player Names
  const myName = user?.name || (myColor === 'white' ? 'White Player' : 'Black Player')
  const [opponentName, setOpponentName] = useState<string>(
    (myColor === 'white' ? initialGame.blackName : initialGame.whiteName) || 'Opponent',
  )

  // Sync terminal state with Payload API to archive game, and save locally into Dexie
  // A reload can interrupt the guest's IndexedDB write immediately after a result.
  // Restore the server-confirmed result without changing the order of older games.
  useEffect(() => {
    const { status, winner, updatedAt, pgn, fen, timeControl } = initialGame
    if (user || !roomId.startsWith('spar-') || !winner || !status || status === 'waiting' || status === 'active') return
    void savePlayedGameLocally({
      guest: true, roomId, datePlayed: updatedAt, status, winner, myColor, opponentName,
      result: winner === 'draw' ? '1/2-1/2' : winner === 'white' ? '1-0' : '0-1',
      pgn: pgn ?? '', finalFen: fen ?? undefined, timeControl: timeControl ?? undefined,
    }, Date.parse(updatedAt)).catch(() => {})
  }, [initialGame, myColor, opponentName, roomId, user])

  const syncTerminalState = async (
    status: string,
    winSide: string,
    finalFen?: string,
    finalPgn?: string,
    saveOnServer = true,
  ) => {
    ending.current = true
    setIsConnected(false)
    peerRef.current?.destroy()
    // Signed-in players retrieve history from their account.
    if (!user) savePlayedGameLocally({
      guest: true,
      roomId,
      datePlayed: new Date().toISOString(),
      result: winSide === 'draw' ? '1/2-1/2' : winSide === 'white' ? '1-0' : '0-1',
      winner: winSide,
      status,
      myColor,
      opponentName,
      timeControl: initialGame.timeControl,
      pgn: finalPgn || game.pgn(),
      finalFen: finalFen || game.fen(),
    }).catch(() => {})

    if (!saveOnServer) return
    try {
      const res = await fetch(`/api/play/${roomId}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: isHost ? 'host' : 'challenger',
          key: peerRef.current?.key,
          status,
          winner: winSide,
          fen: finalFen || game.fen(),
          pgn: finalPgn || game.pgn(),
          whiteTimeRemaining: whiteTime,
          blackTimeRemaining: blackTime,
        }),
      })
      if (!res.ok) {
        reloadFinished()
        return
      }
      const data = await res.json()
      if (data.archivedGameId) {
        setArchivedGameId(data.archivedGameId)
      }
    } catch (err) {
      console.warn('Sync terminal state error:', err)
    }
  }

  // Handle incoming peer messages
  const handlePeerMessage = React.useEffectEvent((msg: PeerMessage) => {
    if (msg.type === 'MOVE') {
      try {
        const nextGame = restore(game.pgn())
        if (game.turn() === myColor[0]) return
        nextGame.move({ from: msg.from, to: msg.to, promotion: 'q' })
        if (nextGame.fen() !== msg.fen) return
        clock.current = { at: Date.now(), white: msg.whiteTime, black: msg.blackTime }
        setGame(nextGame)
        if (msg.from && msg.to) {
          setLastMove({ from: msg.from, to: msg.to })
        }
        setSelectedSquare(null)
        setLegalMoves([])

        // Sound
        if (nextGame.inCheck()) playCheckSound()
        else playMoveSound()

        // Sync clocks
        setWhiteTime(msg.whiteTime)
        setBlackTime(msg.blackTime)

        // Check terminal state
        if (nextGame.isGameOver()) {
          let outcome = 'draw'
          let winSide = 'draw'
          if (nextGame.isCheckmate()) {
            outcome = 'checkmate'
            winSide = nextGame.turn() === 'w' ? 'black' : 'white'
          }
          setGameStatus(outcome)
          setWinner(winSide)
          syncTerminalState(outcome, winSide, nextGame.fen(), nextGame.pgn())
        }
      } catch (err) {
        console.warn('Error applying received move:', err)
      }
    } else if (msg.type === 'RESIGN') {
      const winningSide = msg.playerColor === 'white' ? 'black' : 'white'
      setGameStatus('resigned')
      setWinner(winningSide)
      toast.info(`Opponent resigned. ${winningSide.toUpperCase()} wins!`)
      syncTerminalState('resigned', winningSide, msg.fen, msg.pgn, false)
    } else if (msg.type === 'OFFER_DRAW') {
      setDrawOfferedToMe(true)
      toast.info('Opponent offered a draw.')
    } else if (msg.type === 'ACCEPT_DRAW') {
      setGameStatus('draw')
      setWinner('draw')
      setDrawOfferedByMe(false)
      toast.success('Draw agreed! Game drawn.')
      syncTerminalState('draw', 'draw', msg.fen, msg.pgn, false)
    } else if (msg.type === 'DECLINE_DRAW') {
      setDrawOfferedByMe(false)
      toast.info('Opponent declined draw offer.')
    } else if (msg.type === 'TIME_SYNC') {
      setWhiteTime(msg.whiteTime)
      setBlackTime(msg.blackTime)
    }
  })

  const reportFinished = React.useEffectEvent(
    (status: string, winner: string, board: Chess) =>
      void syncTerminalState(status, winner, board.fen(), board.pgn()),
  )
  const applyRoom = React.useEffectEvent((state: RoomState) => {
    if (ending.current || pending.current) return
    if (state.finished && state.outcome && state.winner && state.pgn) {
      const board = restore(state.pgn)
      setGame(board)
      setGameStatus(state.outcome)
      setWinner(state.winner)
      void syncTerminalState(state.outcome, state.winner, board.fen(), state.pgn, false)
      return
    }
    setJoined(Boolean(state.other))
    if (state.other && state.name?.startsWith('Waiting')) setOpponentName('Opponent')
    if (state.name && !state.name.startsWith('Waiting')) setOpponentName(state.name)
    if (!state.active) return
    setIsConnected(true)
    setGameStatus('active')
    setDrawOfferedByMe(state.draw === myColor)
    setDrawOfferedToMe(state.draw === opponentColor)
    const changed =
      !clock.current.at || (state.pgn || '') !== (game.history().length ? game.pgn() : '')
    const board = changed ? restore(state.pgn) : game
    const white = hasClock
      ? Math.max(0, state.white - (board.turn() === 'w' ? state.elapsed : 0))
      : 0
    const black = hasClock
      ? Math.max(0, state.black - (board.turn() === 'b' ? state.elapsed : 0))
      : 0
    clock.current = { at: Date.now(), white, black }
    setWhiteTime(Math.ceil(white))
    setBlackTime(Math.ceil(black))
    if (!changed) return
    const last = board.history({ verbose: true }).at(-1)
    setLastMove(last ? { from: last.from, to: last.to } : null)
    if (board.isGameOver()) {
      const result = board.isCheckmate() ? 'checkmate' : 'draw'
      const victor = board.isCheckmate() ? (board.turn() === 'w' ? 'black' : 'white') : 'draw'
      setGame(board)
      setGameStatus(result)
      setWinner(victor)
      reportFinished(result, victor, board)
      return
    }
    setGame(board)

    setSelectedSquare(null)
    setLegalMoves([])
  })
  // Initialize WebRTC Connection
  useEffect(() => {
    if (initialGame.status && !['waiting', 'active'].includes(initialGame.status)) return

    const peer = new WebRTCChessPeer({
      roomId,
      role: isHost ? 'host' : 'challenger',
      challengerName: myName,
      onFinishedReload: reloadFinished,
      onTaken: () => {
        setTaken(true)
        setIsConnected(false)
      },
      onState: (state) => applyRoom(state),
      onConnect: () => setDirect(true),
      onDisconnect: () => setDirect(false),
      onMessage: (msg) => handlePeerMessage(msg),
    })

    peerRef.current = peer
    const startTimer = setTimeout(() => void peer.start(), 0)

    return () => {
      clearTimeout(startTimer)
      peer.destroy()
    }
  }, [roomId, isHost, myName, hasClock, initialGame.status, reloadFinished])

  const reportTimeout = React.useEffectEvent(
    (winner: string) => void syncTerminalState('timeout', winner),
  )
  // Clock countdown timer
  useEffect(() => {
    if (!hasClock || gameStatus !== 'active' || taken) return
    const timer = setInterval(() => {
      if (ending.current || pending.current || !clock.current.at) return
      const white = game.turn() === 'w'
      const c = clock.current
      const left = Math.max(0, Math.ceil((white ? c.white : c.black) - (Date.now() - c.at) / 1000))
      if (white) setWhiteTime(left)
      else setBlackTime(left)
      if (!left) {
        const winner = white ? 'black' : 'white'
        setWinner(winner)
        setGameStatus('timeout')
        reportTimeout(winner)
      }
    }, 250)
    return () => clearInterval(timer)
  }, [game, gameStatus, hasClock, taken])

  // Execute Move (Shared by Drag & Drop and Click-to-Move)
  const makeGameMove = (sourceSquare: string, targetSquare: string): boolean => {
    if (gameStatus !== 'active' || !isConnected) return false

    // Check if it's my turn
    const isMyTurn =
      (game.turn() === 'w' && myColor === 'white') || (game.turn() === 'b' && myColor === 'black')
    if (!isMyTurn) return false

    try {
      if (pending.current || taken) return false
      const nextGame = restore(game.pgn())
      const move = nextGame.move({
        from: sourceSquare,
        to: targetSquare,
        promotion: 'q',
      })

      if (!move) return false

      // Play sound
      if (nextGame.inCheck()) playCheckSound()
      else if (move.captured) playCaptureSound()
      else playMoveSound()

      // Add increment
      let newWhiteTime = whiteTime
      let newBlackTime = blackTime
      if (hasClock && incrementSeconds > 0) {
        if (myColor === 'white') {
          newWhiteTime += incrementSeconds
          setWhiteTime(newWhiteTime)
        } else {
          newBlackTime += incrementSeconds
          setBlackTime(newBlackTime)
        }
      }

      setGame(nextGame)
      setLastMove({ from: sourceSquare, to: targetSquare })
      setSelectedSquare(null)
      setLegalMoves([])

      pending.current = true
      const peer = peerRef.current!
      const save = async () => {
        for (let i = 0; i < 4; i++) {
          try {
            const saved = await peer.request('move', {
              move: { from: sourceSquare, to: targetSquare, ply: game.history().length },
            })
            if (saved.finished) {
              pending.current = false
              if (!saved.outcome || !saved.pgn || !saved.winner) {
                reloadFinished()
                return
              }
              const board = restore(saved.pgn)
              setGame(board)
              setGameStatus(saved.outcome)
              setWinner(saved.winner)
              setArchivedGameId(saved.archivedGameId ?? null)
              await syncTerminalState(saved.outcome, saved.winner, board.fen(), saved.pgn, false)
              return
            }
            const state =
              typeof saved.white === 'number' && typeof saved.black === 'number'
                ? saved
                : await peer.request('poll')
            if (state.finished) {
              reloadFinished()
              return
            }
            const w = Math.ceil(state.white),
              b = Math.ceil(state.black)
            clock.current = {
              at: Date.now() - (state.elapsed || 0) * 1000,
              white: state.white,
              black: state.black,
            }
            setWhiteTime(w)
            setBlackTime(b)
            pending.current = false
            peer.send({
              type: 'MOVE',
              from: sourceSquare,
              to: targetSquare,
              fen: nextGame.fen(),
              pgn: nextGame.pgn(),
              whiteTime: w,
              blackTime: b,
            })
            if (nextGame.isGameOver()) {
              const outcome = nextGame.isCheckmate() ? 'checkmate' : 'draw'
              const winner = nextGame.isCheckmate() ? myColor : 'draw'
              setGameStatus(outcome)
              setWinner(winner)
              await syncTerminalState(outcome, winner, nextGame.fen(), nextGame.pgn())
            }
            return
          } catch (e) {
            if (String(e).includes('403')) return
            await new Promise((r) => setTimeout(r, 400))
          }
        }
        // Reconcile the optimistic move with the next authoritative poll.
        pending.current = false
        clock.current.at = 0
        setIsConnected(false)
        toast.info('Checking the last move with the server…')
      }
      void save()
      return true
    } catch {
      return false
    }
  }

  // Handle Piece Drop
  const handlePieceDrop = (args: {
    sourceSquare: string
    targetSquare: string | null
    piece: unknown
  }) => {
    const { sourceSquare, targetSquare } = args
    if (!targetSquare) return false
    return makeGameMove(sourceSquare, targetSquare)
  }

  // Handle Click-to-Move
  const handleSquareClick = (square: string) => {
    if (gameStatus !== 'active' || !isConnected) return
    const isMyTurn =
      (game.turn() === 'w' && myColor === 'white') || (game.turn() === 'b' && myColor === 'black')
    if (!isMyTurn) return

    const myColorChar = myColor === 'white' ? 'w' : 'b'

    if (selectedSquare) {
      if (selectedSquare === square) {
        setSelectedSquare(null)
        setLegalMoves([])
        return
      }

      if (legalMoves.includes(square)) {
        makeGameMove(selectedSquare, square)
        return
      }

      const clickedPiece = game.get(square as Square)
      if (clickedPiece && clickedPiece.color === myColorChar) {
        setSelectedSquare(square)
        const moves = game.moves({ square: square as Square, verbose: true })
        setLegalMoves(moves.map((m) => m.to))
        return
      }

      setSelectedSquare(null)
      setLegalMoves([])
      return
    }

    const piece = game.get(square as Square)
    if (piece && piece.color === myColorChar) {
      setSelectedSquare(square)
      const moves = game.moves({ square: square as Square, verbose: true })
      setLegalMoves(moves.map((m) => m.to))
    }
  }

  // Only allow dragging own pieces on own turn
  const canDragPiece = useCallback(
    ({ piece }: { piece: { pieceType: string } }) => {
      if (gameStatus !== 'active' || !isConnected) return false
      const isMyTurn =
        (game.turn() === 'w' && myColor === 'white') || (game.turn() === 'b' && myColor === 'black')
      if (!isMyTurn) return false
      const myColorChar = myColor === 'white' ? 'w' : 'b'
      return piece.pieceType.startsWith(myColorChar)
    },
    [gameStatus, isConnected, game, myColor],
  )

  // Compute square highlight styles (last move, check, selection, legal destination dots)
  const squareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {}

    // 1. Highlight last move (from & to)
    if (lastMove) {
      styles[lastMove.from] = {
        backgroundColor: 'rgba(250, 204, 21, 0.35)',
      }
      styles[lastMove.to] = {
        backgroundColor: 'rgba(250, 204, 21, 0.45)',
      }
    }

    // 2. Highlight King when in check
    if (game.inCheck()) {
      const board = game.board()
      const turn = game.turn()
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = board[r][c]
          if (p && p.type === 'k' && p.color === turn) {
            const sq = `${'abcdefgh'[c]}${8 - r}`
            styles[sq] = {
              background:
                'radial-gradient(circle at center, rgba(239, 68, 68, 0.85) 0%, rgba(239, 68, 68, 0.3) 55%, transparent 70%)',
              borderRadius: '50%',
            }
            break
          }
        }
      }
    }

    // 3. Highlight currently selected square (derived from academy brand primary)
    if (selectedSquare) {
      styles[selectedSquare] = {
        backgroundColor: 'hsl(var(--primary) / 0.45)',
        boxShadow: 'inset 0 0 0 3px hsl(var(--primary) / 0.9)',
      }
    }

    // 4. Highlight legal destination moves (dots for empty, rings for captures)
    for (const targetSq of legalMoves) {
      const pieceAtTarget = game.get(targetSq as Square)
      if (pieceAtTarget) {
        styles[targetSq] = {
          boxShadow: 'inset 0 0 0 3px rgba(239, 68, 68, 0.85)',
          borderRadius: '50%',
          cursor: 'pointer',
        }
      } else {
        styles[targetSq] = {
          background: 'radial-gradient(circle, hsl(var(--primary) / 0.7) 24%, transparent 25%)',
          cursor: 'pointer',
        }
      }
    }

    return styles
  }, [game, lastMove, selectedSquare, legalMoves])

  // Handle Resign
  const handleResign = () => {
    if (confirm('Are you sure you want to resign the game?')) {
      const winSide = opponentColor
      setGameStatus('resigned')
      setWinner(winSide)
      peerRef.current?.send({
        type: 'RESIGN',
        playerColor: myColor,
        fen: game.fen(),
        pgn: game.pgn(),
      })
      syncTerminalState('resigned', winSide)
      toast.info('You resigned the game.')
    }
  }

  // Handle Draw Offer
  const handleOfferDraw = async () => {
    await peerRef.current?.request('draw')
    setDrawOfferedByMe(true)
    peerRef.current?.send({ type: 'OFFER_DRAW', playerColor: myColor })
    toast.info('Draw offer sent to opponent.')
  }

  const handleAcceptDraw = () => {
    setGameStatus('draw')
    setWinner('draw')
    setDrawOfferedToMe(false)
    peerRef.current?.send({ type: 'ACCEPT_DRAW', fen: game.fen(), pgn: game.pgn() })
    syncTerminalState('draw', 'draw')
    toast.success('Draw accepted!')
  }

  const handleDeclineDraw = async () => {
    await peerRef.current?.request('decline')
    setDrawOfferedToMe(false)
    peerRef.current?.send({ type: 'DECLINE_DRAW' })
    toast.info('Draw declined.')
  }

  // Copy share URL
  const copyShareLink = async () => {
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
    } catch {
      toast.error('Clipboard unavailable. Select and copy the invitation link manually.')
      return
    }
    setCopiedLink(true)
    toast.success('Game link copied to clipboard!')
    setTimeout(() => setCopiedLink(false), 2000)
  }

  // WhatsApp share
  const whatsappUrl = useMemo(() => {
    if (!shareUrl) return '#'
    const text = encodeURIComponent(
      `♟️ Play chess with me online on ${academyConfig.name}! Click to join: ${shareUrl}`,
    )
    return `https://wa.me/?text=${text}`
  }, [shareUrl])

  const isMyTurn =
    (game.turn() === 'w' && myColor === 'white') || (game.turn() === 'b' && myColor === 'black')
  const topColor = boardOrientation === 'white' ? 'black' : 'white'
  const bottomColor = boardOrientation === 'white' ? 'white' : 'black'

  const topTime = topColor === 'white' ? whiteTime : blackTime
  const bottomTime = bottomColor === 'white' ? whiteTime : blackTime
  const topName = topColor === myColor ? myName : opponentName || 'Opponent'
  const bottomName = bottomColor === myColor ? myName : opponentName || 'Opponent'

  return (
    <div className="space-y-6">
      {/* Top Banner & Room Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <Badge variant="outline" className="font-mono text-xs">
              {tournament ? 'Tournament game' : 'Room: ' + roomId}
            </Badge>
            <Badge variant="secondary" className="font-mono text-xs">
              {initialGame.timeControl === 'casual'
                ? 'Casual'
                : `${initialGame.timeControl} Blitz/Rapid`}
            </Badge>
            <div className="flex items-center gap-1.5 text-xs">
              <span className="relative flex h-2 w-2">
                {isConnected || (gameStatus !== 'active' && gameStatus !== 'waiting') ? (
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                ) : (
                  <>
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                  </>
                )}
              </span>
              <span className="text-muted-foreground font-medium">
                {gameStatus !== 'active' && gameStatus !== 'waiting' ? 'Game finished' : isConnected
                  ? direct
                    ? 'Opponent Connected'
                    : 'Connected via server'
                  : taken
                    ? 'Game resumed on another device'
                    : gameStatus === 'active'
                      ? 'Reconnecting… Your saved moves are safe.'
                      : joined
                        ? 'Opponent joined. Connecting...'
                        : gameStatus === 'waiting'
                          ? 'Waiting for opponent to connect...'
                          : 'Game finished'}
              </span>
            </div>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">
            {tournament?.name ?? 'Live Online Match'}
          </h1>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <BoardThemeSelector currentTheme={boardTheme} onThemeChange={setBoardTheme} compact />

          <Button
            variant="outline"
            size="sm"
            onClick={() => setBoardOrientation((o) => (o === 'white' ? 'black' : 'white'))}
            title="Flip Board perspective"
            className="text-xs h-8 gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Flip</span>
          </Button>

          {tournament ? (
            <Button asChild variant="outline" size="sm">
              <Link href={tournament.href}>Tournament page</Link>
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={copyShareLink}
                className="text-xs h-8 gap-1"
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5 text-green-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedLink ? 'Copied!' : 'Share Link'}
              </Button>

              <Button
                asChild
                size="sm"
                className="text-xs h-8 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">WhatsApp</span>
                </a>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* WAITING FOR OPPONENT OVERLAY BANNER */}
      {tournament && !taken && gameStatus === 'waiting' && (
        <p role="status" className="rounded-xl border bg-muted p-4">
          Waiting for {opponentName} to join. Your board will unlock when both players are
          connected.
        </p>
      )}
      {!tournament && !taken && !joined && !isConnected && gameStatus === 'waiting' && (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-primary/15 via-primary/10 to-card border border-primary/30 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Waiting for Opponent to Join</span>
            </div>
            <h2 className="text-lg md:text-xl font-bold text-foreground">
              Share this invite link with your friend
            </h2>
            <p className="text-xs text-muted-foreground">
              They don&apos;t even need to download anything — clicking the link starts the match
              immediately in their browser!
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5 shrink-0">
            <div className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-mono max-w-[280px] truncate text-muted-foreground select-all">
              {shareUrl}
            </div>
            <Button
              size="sm"
              onClick={copyShareLink}
              className="rounded-xl gap-1.5 w-full sm:w-auto"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Copied' : 'Copy Link'}
            </Button>
          </div>
        </div>
      )}

      {/* DRAW OFFER BANNER */}
      {drawOfferedToMe && gameStatus === 'active' && (
        <div className="p-4 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <Handshake className="w-4 h-4 text-primary" />
            <span>Opponent offered a draw. Do you accept?</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={handleAcceptDraw}
              className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700"
            >
              Accept Draw
            </Button>
            <Button size="sm" variant="outline" onClick={handleDeclineDraw} className="h-7 text-xs">
              Decline
            </Button>
          </div>
        </div>
      )}

      {/* MAIN GAME STAGE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Board & Clocks */}
        <div className="lg:col-span-8 flex flex-col items-center">
          {/* Top Player Banner & Clock */}
          <div className="w-full max-w-[540px] mb-2 px-3.5 py-2.5 rounded-xl border bg-card border-border/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  'w-3.5 h-3.5 rounded-full border',
                  topColor === 'white'
                    ? 'bg-zinc-100 border-zinc-300'
                    : 'bg-zinc-800 border-zinc-700',
                )}
              />
              <div>
                <span className="font-bold text-sm text-foreground">{topName}</span>
                <span className="text-[11px] text-muted-foreground block capitalize">
                  {topColor === myColor ? '(You)' : '(Opponent)'}
                </span>
              </div>
            </div>

            {hasClock && (
              <div
                data-testid={`clock-${topColor}`}
                aria-label={`${topColor} clock`}
                className={cn(
                  'px-3 py-1.5 rounded-lg font-mono text-base font-extrabold border transition-colors',
                  game.turn() === (topColor === 'white' ? 'w' : 'b') && isConnected
                    ? topTime < 30
                      ? 'bg-red-500/20 text-red-500 border-red-500/40 animate-pulse'
                      : 'bg-primary/20 text-primary border-primary/40'
                    : 'bg-muted/40 text-muted-foreground border-border/60',
                )}
              >
                {formatClockTime(topTime)}
              </div>
            )}
          </div>

          {/* Chessboard */}
          <div className="w-full max-w-[540px] flex flex-col items-center">
            <ChessBoard
              position={game.fen()}
              boardOrientation={boardOrientation}
              boardTheme={boardTheme}
              arePiecesDraggable={gameStatus === 'active' && isConnected && isMyTurn}
              canDragPiece={canDragPiece}
              customSquareStyles={squareStyles}
              onPieceDrop={handlePieceDrop}
              onSquareClick={handleSquareClick}
            />
            {gameStatus === 'active' && isConnected && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted/60 border border-border/60 text-[11px] font-medium text-muted-foreground mt-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Tap or drag pieces to move • Dots show legal moves</span>
              </div>
            )}
          </div>

          {/* Bottom Player Banner & Clock (You) */}
          <div className="w-full max-w-[540px] mt-2 px-3.5 py-2.5 rounded-xl border bg-card border-border/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  'w-3.5 h-3.5 rounded-full border',
                  bottomColor === 'white'
                    ? 'bg-zinc-100 border-zinc-300'
                    : 'bg-zinc-800 border-zinc-700',
                )}
              />
              <div>
                <span className="font-bold text-sm text-foreground">{bottomName}</span>
                <span className="text-[11px] text-muted-foreground block capitalize">
                  {bottomColor === myColor ? '(You)' : '(Opponent)'}
                </span>
              </div>
            </div>

            {hasClock && (
              <div
                className={cn(
                  'px-3 py-1.5 rounded-lg font-mono text-base font-extrabold border transition-colors',
                  game.turn() === (bottomColor === 'white' ? 'w' : 'b') && isConnected
                    ? bottomTime < 30
                      ? 'bg-red-500/20 text-red-500 border-red-500/40 animate-pulse'
                      : 'bg-primary/20 text-primary border-primary/40'
                    : 'bg-muted/40 text-muted-foreground border-border/60',
                )}
              >
                <span data-testid={`clock-${bottomColor}`} aria-label={`${bottomColor} clock`}>
                  {formatClockTime(bottomTime)}
                </span>
              </div>
            )}
          </div>

          {/* Captured Graveyard */}
          <div className="w-full max-w-[540px] mt-2">
            <MaterialGraveyard fen={game.fen()} />
          </div>

          {/* In-Game Action Bar */}
          <div className="w-full max-w-[540px] mt-4 p-2 bg-card border border-border/80 rounded-xl flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleOfferDraw}
                disabled={gameStatus !== 'active' || !isConnected || drawOfferedByMe}
                className="text-xs h-8 gap-1"
              >
                <Handshake className="w-3.5 h-3.5 text-primary" />
                {drawOfferedByMe ? 'Draw Offered' : 'Offer Draw'}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleResign}
                disabled={gameStatus !== 'active' || !isConnected}
                className="text-xs h-8 gap-1 text-destructive hover:text-destructive"
              >
                <Flag className="w-3.5 h-3.5" />
                Resign
              </Button>
            </div>

            <div className="text-xs font-mono font-medium text-muted-foreground px-2">
              {gameStatus !== 'active' && gameStatus !== 'waiting' ? (
                'Game over'
              ) : !isConnected ? (
                'Waiting for connection'
              ) : isMyTurn ? (
                <span className="text-primary font-bold animate-pulse">Your Turn</span>
              ) : (
                <span>Opponent&apos;s Turn</span>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Move Notation & Game Outcome */}
        <div className="lg:col-span-4 space-y-4">
          {/* Game Outcome Modal Card (when game finishes) */}
          {gameStatus !== 'waiting' && gameStatus !== 'active' && (
            <Card className="rounded-2xl border-primary/40 bg-gradient-to-br from-primary/10 via-card to-card shadow-lg overflow-hidden">
              <CardContent className="p-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-primary/20 text-primary flex items-center justify-center mx-auto">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-foreground capitalize">
                    {gameStatus === 'checkmate'
                      ? `Checkmate — ${winner?.toUpperCase()} Wins!`
                      : gameStatus === 'resigned'
                        ? `Resignation — ${winner?.toUpperCase()} Wins!`
                        : gameStatus === 'timeout'
                          ? `Time Out — ${winner?.toUpperCase()} Wins!`
                          : 'Game Drawn'}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {tournament
                      ? 'Return to the tournament for standings and your next pairing.'
                      : 'Review the moves below or reopen this match from Recent Match History.'}
                  </p>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  {archivedGameId && (
                    <Button asChild size="sm" className="rounded-xl gap-1.5 h-10 font-bold">
                      <Link href={`/games/${archivedGameId}`}>
                        <Sparkles className="w-4 h-4" />
                        Analyze with Stockfish & Coach
                      </Link>
                    </Button>
                  )}
                  <Button asChild variant="outline" size="sm" className="rounded-xl gap-1.5 h-10">
                    <Link href={tournament?.href ?? '/play'}>
                      <RotateCcw className="w-4 h-4" />
                      {tournament ? 'View tournament standings' : 'Play Another Match'}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Move History Strip */}
          <Card className="rounded-2xl border-border shadow-xs overflow-hidden">
            <div className="p-3.5 bg-muted/30 border-b border-border/60 flex items-center justify-between">
              <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
                Live Move History
              </h3>
              <span className="text-[10px] font-mono text-muted-foreground">
                Move {Math.ceil(game.history().length / 2)}
              </span>
            </div>
            <CardContent className="p-3 max-h-[300px] overflow-y-auto font-mono text-xs">
              {game.history().length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">No moves played yet.</div>
              ) : (
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  {(() => {
                    const history = game.history()
                    const pairs: { moveNum: number; white: string; black?: string }[] = []
                    for (let i = 0; i < history.length; i += 2) {
                      pairs.push({
                        moveNum: Math.floor(i / 2) + 1,
                        white: history[i],
                        black: history[i + 1],
                      })
                    }
                    return pairs.map((pair) => (
                      <div
                        key={pair.moveNum}
                        className="flex items-center justify-between py-0.5 px-2 rounded hover:bg-muted/40"
                      >
                        <span className="text-muted-foreground w-6">{pair.moveNum}.</span>
                        <span className="font-semibold text-foreground flex-1">{pair.white}</span>
                        <span className="text-muted-foreground flex-1">{pair.black || ''}</span>
                      </div>
                    ))
                  })()}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
