'use client'

import { savePortalEntry } from '@/lib/db/portal'
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { Chess } from 'chess.js'
import ChessBoard from './chess-board'
import StockfishPanel from '../analysis/stockfish-panel'
import EvalBar from '../analysis/eval-bar'
import BoardThemeSelector from './board-theme-selector'
import { getSavedBoardTheme, BoardThemeKey } from '@/lib/chess/board-themes'
import { cn } from '@/utilities/ui'
import LichessLinks from '../analysis/lichess-links'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { academyConfig } from '@/config/academy.config'
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  Cpu,
  Copy,
  Check,
  BookOpen,
  Award,
  CircleDot,
} from 'lucide-react'
import Link from 'next/link'
import { playMoveSound, playCaptureSound, playCheckSound } from '@/lib/chess/sound'
import { SoundToggle } from '@/components/sound-toggle'
import { MaterialGraveyard } from '@/components/chess/material-graveyard'

export interface GameViewerProps {
  game: {
    id: string | number
    title: string
    gameType?: string | null
    tournament?: {
      id?: string | number
      name?: string
      slug?: string
    } | null
    round?: string | null
    datePlayed?: string | null
    result: string
    eco?: string | null
    openingName?: string | null
    pgn: string
    initialFen?: string | null
    totalMoves?: number | null
    white?: {
      name?: string | null
      fideTitle?: string | null
      rating?: number | null
      student?: any
    } | null
    black?: {
      name?: string | null
      fideTitle?: string | null
      rating?: number | null
      student?: any
    } | null
    keyThemes?: string[] | null
    coachSummary?: any
    relatedVideo?: any
  }
}

interface MoveInfo {
  san: string
  from: string
  to: string
  color: 'w' | 'b'
  after: string
}

const THEME_LABELS: Record<string, string> = {
  opening_novelty: 'Opening Novelty & Prep',
  tactical_brilliancy: 'Tactical Brilliancy',
  endgame_technique: 'Endgame Technique',
  pawn_structure: 'Pawn Structure',
  attacking_king: 'Attacking the King',
  blunder_prevention: 'Blunder Prevention',
  piece_activity: 'Piece Activity & Coordination',
  time_management: 'Time Management',
}

function PlayerTitleBadge({ title }: { title?: string | null }) {
  if (!title || title === 'None') return null
  const colors: Record<string, string> = {
    GM: 'bg-amber-500/20 text-amber-500 border-amber-500/40 dark:text-amber-400',
    WGM: 'bg-amber-500/20 text-amber-500 border-amber-500/40 dark:text-amber-400',
    IM: 'bg-slate-400/20 text-slate-700 border-slate-400/40 dark:text-slate-300',
    WIM: 'bg-slate-400/20 text-slate-700 border-slate-400/40 dark:text-slate-300',
    FM: 'bg-yellow-500/20 text-yellow-600 border-yellow-500/40 dark:text-yellow-400',
    WFM: 'bg-yellow-500/20 text-yellow-600 border-yellow-500/40 dark:text-yellow-400',
    CM: 'bg-orange-500/20 text-orange-600 border-orange-500/40 dark:text-orange-400',
  }
  const badgeClass = colors[title] || 'bg-primary/20 text-primary border-primary/40'
  return (
    <span className={cn('px-1.5 py-0.5 rounded text-[10px] font-extrabold border font-mono tracking-wider', badgeClass)}>
      {title}
    </span>
  )
}

export default function GameViewer({ game }: GameViewerProps) {
  useEffect(() => {
    if (game.gameType !== 'popular_tournament' || !game.pgn) return
    void savePortalEntry({ owner: 'public-games', portal: 'coach' }, String(game.id), 'snapshot', {
      title: game.title, pgn: game.pgn, fen: game.initialFen || undefined,
    }).catch(() => {})
  }, [game.id, game.gameType, game.title, game.pgn, game.initialFen])
  const [boardOrientation, setBoardOrientation] = useState<'white' | 'black'>('white')
  const [boardTheme, setBoardTheme] = useState<BoardThemeKey>(() => getSavedBoardTheme())
  const [evalScore, setEvalScore] = useState<string>('0.0')
  const [bestMove, setBestMove] = useState<string>('–')
  const [currentPly, setCurrentPly] = useState<number>(0)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [showEngine, setShowEngine] = useState<boolean>(true)
  const [copiedType, setCopiedType] = useState<'fen' | 'pgn' | null>(null)

  const movesContainerRef = useRef<HTMLDivElement>(null)
  const activeMoveRef = useRef<HTMLButtonElement>(null)

  // Parse moves and FEN positions from PGN
  const { moves, positions, parseError } = useMemo(() => {
    try {
      const chess = new Chess(game.initialFen || undefined)
      chess.loadPgn(game.pgn)

      const history = chess.history({ verbose: true }) as any[]
      const startFen = game.initialFen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

      const moveList: MoveInfo[] = history.map((m) => ({
        san: m.san,
        from: m.from,
        to: m.to,
        color: m.color,
        after: m.after,
      }))

      const posList = [startFen, ...moveList.map((m) => m.after)]

      return { moves: moveList, positions: posList, parseError: null }
    } catch (err: any) {
      return {
        moves: [],
        positions: [game.initialFen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'],
        parseError: err?.message || 'Failed to parse game notation',
      }
    }
  }, [game.pgn, game.initialFen])

  const totalPlies = moves.length
  const currentFen = positions[currentPly] || positions[0]

  // Highlight active move squares (from & to) and King when in check
  const squareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {}

    if (currentPly > 0 && moves[currentPly - 1]) {
      const activeMove = moves[currentPly - 1]
      styles[activeMove.from] = {
        backgroundColor: 'rgba(250, 204, 21, 0.35)',
      }
      styles[activeMove.to] = {
        backgroundColor: 'rgba(250, 204, 21, 0.45)',
      }
    }

    try {
      const tempChess = new Chess(currentFen)
      if (tempChess.inCheck()) {
        const board = tempChess.board()
        const turn = tempChess.turn()
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const piece = board[r][c]
            if (piece && piece.type === 'k' && piece.color === turn) {
              const file = String.fromCharCode(97 + c)
              const rank = String(8 - r)
              styles[`${file}${rank}`] = {
                background: 'radial-gradient(circle, rgba(239, 68, 68, 0.85) 0%, rgba(220, 38, 38, 0.45) 55%, transparent 75%)',
                borderRadius: '50%',
              }
            }
          }
        }
      }
    } catch {
      // Ignore fen parsing for check highlight
    }

    return styles
  }, [currentPly, moves, currentFen])

  // Auto-scroll move list internally without scrolling the entire window
  useEffect(() => {
    if (activeMoveRef.current && movesContainerRef.current) {
      const container = movesContainerRef.current
      const element = activeMoveRef.current
      const containerTop = container.scrollTop
      const containerBottom = containerTop + container.clientHeight
      const elemTop = element.offsetTop - container.offsetTop
      const elemBottom = elemTop + element.clientHeight

      if (elemTop < containerTop) {
        container.scrollTo({ top: Math.max(0, elemTop - 8), behavior: 'smooth' })
      } else if (elemBottom > containerBottom) {
        container.scrollTo({ top: elemBottom - container.clientHeight + 8, behavior: 'smooth' })
      }
    }
  }, [currentPly])

  // Play sound on move step
  const prevPlyRef = useRef<number>(currentPly)
  useEffect(() => {
    if (currentPly !== prevPlyRef.current) {
      if (currentPly > 0 && moves[currentPly - 1]) {
        const move = moves[currentPly - 1]
        if (move.san.includes('x')) {
          playCaptureSound()
        } else if (move.san.includes('+') || move.san.includes('#')) {
          playCheckSound()
        } else {
          playMoveSound()
        }
      }
      prevPlyRef.current = currentPly
    }
  }, [currentPly, moves])

  // Navigation handlers
  const goToStart = useCallback(() => {
    setIsPlaying(false)
    setCurrentPly(0)
  }, [])

  const goToEnd = useCallback(() => {
    setIsPlaying(false)
    setCurrentPly(totalPlies)
  }, [totalPlies])

  const prevMove = useCallback(() => {
    setIsPlaying(false)
    setCurrentPly((curr) => Math.max(0, curr - 1))
  }, [])

  const nextMove = useCallback(() => {
    setCurrentPly((curr) => {
      if (curr >= totalPlies) {
        setIsPlaying(false)
        return curr
      }
      return curr + 1
    })
  }, [totalPlies])

  // Autoplay timer
  useEffect(() => {
    if (!isPlaying) return

    const timer = setInterval(() => {
      setCurrentPly((curr) => {
        if (curr >= totalPlies) {
          setIsPlaying(false)
          return curr
        }
        return curr + 1
      })
    }, 1200)

    return () => clearInterval(timer)
  }, [isPlaying, totalPlies])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['input', 'textarea'].includes((e.target as HTMLElement).tagName.toLowerCase())) {
        return
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prevMove()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        nextMove()
      } else if (e.key === 'Home') {
        e.preventDefault()
        goToStart()
      } else if (e.key === 'End') {
        e.preventDefault()
        goToEnd()
      } else if (e.key === ' ' || e.key === 'p') {
        e.preventDefault()
        setIsPlaying((p) => !p)
      } else if (e.key === 'f') {
        e.preventDefault()
        setBoardOrientation((o) => (o === 'white' ? 'black' : 'white'))
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [prevMove, nextMove, goToStart, goToEnd])

  // Copy helpers
  const handleCopy = (type: 'fen' | 'pgn') => {
    const text = type === 'fen' ? currentFen : game.pgn
    navigator.clipboard.writeText(text)
    setCopiedType(type)
    setTimeout(() => setCopiedType(null), 2000)
  }

  // Render move notation list grouped by pairs
  const movePairs = useMemo(() => {
    const pairs: { moveNumber: number; whitePly?: number; blackPly?: number; whiteSan?: string; blackSan?: string }[] = []
    for (let i = 0; i < moves.length; i += 2) {
      pairs.push({
        moveNumber: Math.floor(i / 2) + 1,
        whitePly: i + 1,
        whiteSan: moves[i]?.san,
        blackPly: i + 2 <= moves.length ? i + 2 : undefined,
        blackSan: moves[i + 1]?.san,
      })
    }
    return pairs
  }, [moves])

  return (
    <div className="w-full space-y-6">
      {/* Top Banner / Match Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <Badge variant="outline" className="capitalize text-xs font-semibold">
              {game.gameType === 'popular_tournament'
                ? 'Popular Tournament'
                : game.gameType === 'student_game'
                ? 'Academy Student Game'
                : 'Masterclass'}
            </Badge>

            {game.eco && (
              <Badge variant="secondary" className="font-mono text-xs">
                {game.eco}
              </Badge>
            )}

            {game.tournament?.name && (
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <span>•</span>
                {game.tournament.slug ? (
                  <Link href={`/tournaments/${game.tournament.slug}`} className="hover:underline text-primary">
                    {game.tournament.name}
                  </Link>
                ) : (
                  <span>{game.tournament.name}</span>
                )}
                {game.round && <span>(Round {game.round})</span>}
              </span>
            )}
          </div>

          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            {game.title}
          </h1>

          {game.openingName && (
            <p className="text-sm text-muted-foreground mt-0.5">{game.openingName}</p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <BoardThemeSelector
            currentTheme={boardTheme}
            onThemeChange={setBoardTheme}
          />

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleCopy('fen')}
            className="text-xs h-8"
            title="Copy current position FEN"
          >
            {copiedType === 'fen' ? <Check className="w-3.5 h-3.5 mr-1 text-green-500" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
            {copiedType === 'fen' ? 'FEN Copied!' : 'Copy FEN'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleCopy('pgn')}
            className="text-xs h-8"
            title="Copy full game PGN"
          >
            {copiedType === 'pgn' ? <Check className="w-3.5 h-3.5 mr-1 text-green-500" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
            {copiedType === 'pgn' ? 'PGN Copied!' : 'Copy PGN'}
          </Button>

          <Button
            variant={showEngine ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowEngine((prev) => !prev)}
            className="text-xs h-8"
          >
            <Cpu className="w-3.5 h-3.5 mr-1" />
            {showEngine ? 'Hide Engine' : 'Stockfish'}
          </Button>

          <SoundToggle size="sm" showLabel className="border border-border h-8 px-2.5 text-xs" />
        </div>
      </div>

      {parseError && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded text-red-500 text-sm">
          {parseError}
        </div>
      )}

      {/* Main Interactive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Board & Player Panels */}
        <div className="lg:col-span-7 flex flex-col items-center">
          {/* Top Player Card (Based on Board Orientation) */}
          {(() => {
            const isWhiteTurn = currentPly % 2 === 0
            const topIsWhite = boardOrientation === 'black'
            const topPlayer = topIsWhite ? game.white : game.black
            const topIsTurn = topIsWhite ? isWhiteTurn : !isWhiteTurn
            const topWon = topIsWhite ? game.result === '1-0' : game.result === '0-1'

            return (
              <div
                className={cn(
                  "w-full max-w-[600px] mb-2 px-3.5 py-2 rounded-xl border transition-all duration-200 flex items-center justify-between",
                  topIsTurn
                    ? "bg-card border-primary/40 shadow-xs ring-1 ring-primary/30"
                    : "bg-muted/40 border-border/60"
                )}
              >
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <span className="relative flex h-3 w-3 shrink-0">
                    {topIsTurn && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                    )}
                    <span
                      className={cn(
                        "relative inline-flex rounded-full h-3 w-3 border",
                        topIsWhite ? "bg-zinc-100 border-zinc-300" : "bg-zinc-800 border-zinc-700"
                      )}
                    />
                  </span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <PlayerTitleBadge title={topPlayer?.fideTitle} />
                    <span className="text-sm font-semibold text-foreground truncate max-w-[110px] sm:max-w-xs">
                      {topPlayer?.name || (topIsWhite ? 'White' : 'Black')}
                    </span>
                    {topPlayer?.rating && (
                      <span className="text-xs text-muted-foreground font-mono shrink-0">
                        ({topPlayer.rating})
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  {topWon && (
                    <Badge className="bg-primary text-primary-foreground text-xs font-bold gap-1 py-0.5 px-1.5 sm:px-2.5 shrink-0" title="Winner">
                      <span>🏆</span>
                      <span className="hidden sm:inline">Winner</span>
                    </Badge>
                  )}
                  {game.result === '1/2-1/2' && (
                    <span className="text-xs font-mono text-muted-foreground font-medium shrink-0">Draw</span>
                  )}
                  {topIsTurn && (
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-primary uppercase tracking-wider bg-primary/10 px-1.5 sm:px-2 py-0.5 rounded-full border border-primary/20 shrink-0"
                      title="To Move"
                    >
                      <CircleDot className="w-3 h-3 text-primary animate-pulse" />
                      <span className="hidden sm:inline">To Move</span>
                    </span>
                  )}
                </div>
              </div>
            )
          })()}

          {/* Chessboard & Eval Bar Container */}
          <div data-position={currentFen} className="w-full max-w-[600px] flex items-stretch justify-center gap-1.5 sm:gap-3">
            {showEngine && (
              <div className="flex flex-shrink-0 py-0.5">
                <EvalBar score={evalScore} orientation={boardOrientation} className="w-5 sm:w-7 text-[9px] sm:text-[10px]" />
              </div>
            )}
            <div className="flex-1 w-full flex justify-center">
              <ChessBoard
                position={currentFen}
                boardOrientation={boardOrientation}
                boardTheme={boardTheme}
                arePiecesDraggable={false}
                customSquareStyles={squareStyles}
              />
            </div>
          </div>

          {/* Bottom Player Card (Based on Board Orientation) */}
          {(() => {
            const isWhiteTurn = currentPly % 2 === 0
            const bottomIsWhite = boardOrientation === 'white'
            const bottomPlayer = bottomIsWhite ? game.white : game.black
            const bottomIsTurn = bottomIsWhite ? isWhiteTurn : !isWhiteTurn
            const bottomWon = bottomIsWhite ? game.result === '1-0' : game.result === '0-1'

            return (
              <div
                className={cn(
                  "w-full max-w-[600px] mt-2 px-3.5 py-2 rounded-xl border transition-all duration-200 flex items-center justify-between",
                  bottomIsTurn
                    ? "bg-card border-primary/40 shadow-xs ring-1 ring-primary/30"
                    : "bg-muted/40 border-border/60"
                )}
              >
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <span className="relative flex h-3 w-3 shrink-0">
                    {bottomIsTurn && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                    )}
                    <span
                      className={cn(
                        "relative inline-flex rounded-full h-3 w-3 border",
                        bottomIsWhite ? "bg-zinc-100 border-zinc-300" : "bg-zinc-800 border-zinc-700"
                      )}
                    />
                  </span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <PlayerTitleBadge title={bottomPlayer?.fideTitle} />
                    <span className="text-sm font-semibold text-foreground truncate max-w-[110px] sm:max-w-xs">
                      {bottomPlayer?.name || (bottomIsWhite ? 'White' : 'Black')}
                    </span>
                    {bottomPlayer?.rating && (
                      <span className="text-xs text-muted-foreground font-mono shrink-0">
                        ({bottomPlayer.rating})
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  {bottomWon && (
                    <Badge className="bg-primary text-primary-foreground text-xs font-bold gap-1 py-0.5 px-1.5 sm:px-2.5 shrink-0" title="Winner">
                      <span>🏆</span>
                      <span className="hidden sm:inline">Winner</span>
                    </Badge>
                  )}
                  {game.result === '1/2-1/2' && (
                    <span className="text-xs font-mono text-muted-foreground font-medium shrink-0">Draw</span>
                  )}
                  {bottomIsTurn && (
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-primary uppercase tracking-wider bg-primary/10 px-1.5 sm:px-2 py-0.5 rounded-full border border-primary/20 shrink-0"
                      title="To Move"
                    >
                      <CircleDot className="w-3 h-3 text-primary animate-pulse" />
                      <span className="hidden sm:inline">To Move</span>
                    </span>
                  )}
                </div>
              </div>
            )
          })()}

          {/* Captured Pieces Graveyard */}
          <div className="w-full max-w-[600px] mt-2">
            <MaterialGraveyard fen={currentFen} />
          </div>

          {/* Stepping and Play Controls */}
          <div className="w-full max-w-[600px] mt-4 flex items-center justify-between bg-card border border-border p-2 rounded-lg">
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={goToStart}
                disabled={currentPly === 0}
                aria-label="First move"
                title="First move (Home)"
                className="h-8 w-8"
              >
                <ChevronFirst className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={prevMove}
                disabled={currentPly === 0}
                aria-label="Previous move"
                title="Previous move (Left arrow)"
                className="h-8 w-8"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant={isPlaying ? 'default' : 'ghost'}
                size="icon"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? 'Pause' : 'Auto-play'}
                title={isPlaying ? 'Pause (Space)' : 'Auto-play (Space)'}
                className="h-8 w-8"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={nextMove}
                disabled={currentPly >= totalPlies}
                aria-label="Next move"
                title="Next move (Right arrow)"
                className="h-8 w-8"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={goToEnd}
                disabled={currentPly >= totalPlies}
                aria-label="Last move"
                title="Last move (End)"
                className="h-8 w-8"
              >
                <ChevronLast className="w-4 h-4" />
              </Button>
            </div>

            <div className="text-xs font-mono text-muted-foreground px-2">
              Move {Math.ceil(currentPly / 2)} / {Math.ceil(totalPlies / 2)}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setBoardOrientation((o) => (o === 'white' ? 'black' : 'white'))}
              aria-label="Flip board"
                title="Flip Board perspective (F)"
              className="text-xs h-8"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Flip Board
            </Button>
          </div>

          {/* Keyboard Shortcuts Legend */}
          <div className="hidden sm:flex items-center justify-center gap-3 mt-2 text-[11px] text-muted-foreground/60 select-none">
            <span>
              <kbd className="font-mono text-[10px] px-1 py-0.5 rounded border border-border bg-muted">←</kbd> / <kbd className="font-mono text-[10px] px-1 py-0.5 rounded border border-border bg-muted">→</kbd> Step
            </span>
            <span>
              <kbd className="font-mono text-[10px] px-1 py-0.5 rounded border border-border bg-muted">Space</kbd> Auto-play
            </span>
            <span>
              <kbd className="font-mono text-[10px] px-1 py-0.5 rounded border border-border bg-muted">F</kbd> Flip
            </span>
          </div>
        </div>

        {/* Right Column: Move Notation & Analysis */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Stockfish Engine Panel (if toggled) */}
          {showEngine && (
            <Card>
              <CardHeader className="py-2.5 px-4 flex flex-row flex-wrap items-center justify-between border-b">
                <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-primary" /> Stockfish 17 Engine Analysis
                </CardTitle>
                <div className="flex items-center gap-1.5">
                  {bestMove && bestMove !== '–' && (
                    <Badge variant="secondary" className="text-xs font-mono font-bold text-primary">
                      Best: {bestMove}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-3">
                <StockfishPanel
                  key={currentFen}
                  fen={currentFen}
                  onEvalUpdate={(score, move) => {
                    setEvalScore(score)
                    setBestMove(move)
                  }}
                />
              </CardContent>
            </Card>
          )}

          {/* Move List / Notation Table */}
          <Card className="flex flex-col">
            <CardHeader className="py-2.5 px-4 border-b flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-primary" /> Move Notation
              </CardTitle>
              <div className="text-xs font-mono text-muted-foreground">
                Result: <span className="font-bold text-foreground">{game.result}</span>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div
                role="region" aria-label="Move notation"
                ref={movesContainerRef}
                className="max-h-[340px] overflow-y-auto divide-y divide-border text-sm font-mono"
              >
                {movePairs.map((pair) => {
                  const isWhiteActive = currentPly === pair.whitePly
                  const isBlackActive = currentPly === pair.blackPly

                  return (
                    <div
                      key={pair.moveNumber}
                      className="grid grid-cols-12 items-center px-3 py-1.5 hover:bg-muted/30"
                    >
                      <div className="col-span-2 text-xs text-muted-foreground select-none">
                        {pair.moveNumber}.
                      </div>

                      <div className="col-span-5">
                        {pair.whiteSan && (
                          <button
                            ref={isWhiteActive ? activeMoveRef : undefined}
                            onClick={() => {
                              setIsPlaying(false)
                              setCurrentPly(pair.whitePly!)
                            }}
                            className={`w-full text-left px-2 py-0.5 rounded text-sm transition-colors ${
                              isWhiteActive
                                ? 'bg-primary text-primary-foreground font-bold shadow-sm'
                                : 'hover:bg-muted text-foreground'
                            }`}
                          >
                            {pair.whiteSan}
                          </button>
                        )}
                      </div>

                      <div className="col-span-5">
                        {pair.blackSan && (
                          <button
                            ref={isBlackActive ? activeMoveRef : undefined}
                            onClick={() => {
                              setIsPlaying(false)
                              setCurrentPly(pair.blackPly!)
                            }}
                            className={`w-full text-left px-2 py-0.5 rounded text-sm transition-colors ${
                              isBlackActive
                                ? 'bg-primary text-primary-foreground font-bold shadow-sm'
                                : 'hover:bg-muted text-foreground'
                            }`}
                          >
                            {pair.blackSan}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}

                {movePairs.length === 0 && (
                  <div className="p-4 text-center text-sm text-muted-foreground font-sans">
                    No move notation loaded.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Educational Themes & Coach Analysis */}
          {game.keyThemes && game.keyThemes.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Key Educational Themes
              </span>
              <div className="flex flex-wrap gap-1.5">
                {game.keyThemes.map((theme) => (
                  <Badge key={theme} variant="secondary" className="text-xs">
                    <Award className="w-3 h-3 mr-1 text-primary" />
                    {THEME_LABELS[theme] || theme}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Coach Summary */}
          {game.coachSummary && (
            <Card className="bg-primary/5 border-primary/20">
              <CardHeader className="py-2 px-4 border-b border-primary/10">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5" /> Coach {academyConfig.coach.name}&apos;s Key Takeaways
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 text-sm leading-relaxed text-foreground">
                {typeof game.coachSummary === 'string' ? (
                  <p>{game.coachSummary}</p>
                ) : (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    {/* Render rich text or summary */}
                    <p>Detailed analysis and tactical review prepared by {academyConfig.coach.name}.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* External Links: Lichess */}
          <div className="pt-2">
            <LichessLinks fen={currentFen} />
          </div>
        </div>
      </div>
    </div>
  )
}
