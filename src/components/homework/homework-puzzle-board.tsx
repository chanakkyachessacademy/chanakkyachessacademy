'use client'

import React, { useMemo, useState } from 'react'
import { PromotionChoice } from '@/components/chess/promotion-choice'
import { Chess, type Square } from 'chess.js'
import { Check, Copy, RotateCcw, RotateCw } from 'lucide-react'
import { ChessBoard } from '@/components/chess/chess-board'
import { Button } from '@/components/ui/button'
import { validateFen } from '@/lib/chess/fen-utils'

interface HomeworkPuzzleBoardProps {
  onMoves?: (moves: string[]) => void
  fen: string
  interactive?: boolean
  compact?: boolean
}

function getTurnFromFen(fen: string): 'white' | 'black' {
  return fen.trim().split(/\s+/)[1] === 'b' ? 'black' : 'white'
}

export function HomeworkPuzzleBoard({
  fen,
  onMoves,
  interactive = true,
  compact = false,
}: HomeworkPuzzleBoardProps) {
  const trimmedFen = fen.trim()
  return (
    <HomeworkPuzzleBoardInner
      key={trimmedFen}
      fen={trimmedFen}
      onMoves={onMoves}
      interactive={interactive}
      compact={compact}
    />
  )
}

function HomeworkPuzzleBoardInner({
  onMoves,
  fen: trimmedFen,
  interactive,
  compact,
}: {
  fen: string
  onMoves?: (moves: string[]) => void
  interactive: boolean
  compact: boolean
}) {
  const isValid = useMemo(() => validateFen(trimmedFen), [trimmedFen])
  const sideToMove = useMemo(() => getTurnFromFen(trimmedFen), [trimmedFen])

  const [promotion, setPromotion] = useState('q')
  const [currentFen, setCurrentFen] = useState(trimmedFen)
  const [orientation, setOrientation] = useState<'white' | 'black'>(sideToMove)
  const [moveHistory, setMoveHistory] = useState<string[]>([])
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null)
  const [legalTargets, setLegalTargets] = useState<string[]>([])
  const [copiedFen, setCopiedFen] = useState(false)

  const squareStyles = useMemo(() => {
    if (!interactive) return undefined
    const styles: Record<string, React.CSSProperties> = {}
    if (selectedSquare) {
      styles[selectedSquare] = { backgroundColor: 'rgba(245, 158, 11, 0.4)' }
    }
    for (const target of legalTargets) {
      styles[target] = {
        background: 'radial-gradient(circle, rgba(245, 158, 11, 0.45) 24%, transparent 25%)',
      }
    }
    return styles
  }, [interactive, selectedSquare, legalTargets])

  if (!isValid) {
    return (
      <div
        data-testid="homework-puzzle-board"
        data-fen={trimmedFen}
        className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive"
      >
        Invalid puzzle FEN: <code className="font-mono break-all">{trimmedFen}</code>
      </div>
    )
  }

  function tryMove(from: string, to: string): boolean {
    try {
      const game = new Chess(currentFen)
      const move = game.move({ from, to, promotion })
      if (!move) return false
      onMoves?.([...moveHistory, move.san])
      setCurrentFen(game.fen())
      setMoveHistory((prev) => [...prev, move.san])
      setSelectedSquare(null)
      setLegalTargets([])
      return true
    } catch {
      return false
    }
  }

  function handlePieceDrop({
    sourceSquare,
    targetSquare,
  }: {
    sourceSquare: string
    targetSquare: string | null
  }): boolean {
    if (!interactive || !targetSquare) return false
    return tryMove(sourceSquare, targetSquare)
  }

  function handleSquareClick(square: string) {
    if (!interactive) return
    if (selectedSquare) {
      if (selectedSquare === square) {
        setSelectedSquare(null)
        setLegalTargets([])
        return
      }
      if (tryMove(selectedSquare, square)) return
    }

    try {
      const game = new Chess(currentFen)
      const piece = game.get(square as Square)
      if (piece && piece.color === game.turn()) {
        const moves = game.moves({ square: square as Square, verbose: true }).map((m) => m.to)
        setSelectedSquare(square)
        setLegalTargets(moves)
        return
      }
    } catch {
      // Ignore malformed board state
    }
    setSelectedSquare(null)
    setLegalTargets([])
  }

  function resetPosition() {
    setCurrentFen(trimmedFen)
    onMoves?.([])
    setMoveHistory([])
    setSelectedSquare(null)
    setLegalTargets([])
  }

  function copyFen() {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(trimmedFen).catch(() => {})
      setCopiedFen(true)
      setTimeout(() => setCopiedFen(false), 2000)
    }
  }

  return (
    <div
      data-testid="homework-puzzle-board"
      data-fen={trimmedFen}
      className="rounded-lg border border-border bg-muted/20 p-3 space-y-2.5"
    >
      {interactive && <PromotionChoice fen={currentFen} value={promotion} onChange={setPromotion} />}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
          <span
            aria-hidden="true"
            className={`inline-block h-2.5 w-2.5 rounded-full border border-border ${
              sideToMove === 'white' ? 'bg-white' : 'bg-zinc-900'
            }`}
          />
          {sideToMove === 'white' ? 'White to move' : 'Black to move'}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs gap-1"
            onClick={() => setOrientation((prev) => (prev === 'white' ? 'black' : 'white'))}
          >
            <RotateCw className="h-3 w-3" />
            Flip
          </Button>
          {interactive && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 px-2 text-xs gap-1"
              onClick={resetPosition}
              disabled={moveHistory.length === 0}
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs gap-1"
            onClick={copyFen}
          >
            {copiedFen ? (
              <Check className="h-3 w-3 text-emerald-500" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            {copiedFen ? 'Copied' : 'Copy FEN'}
          </Button>
        </div>
      </div>

      <div className={compact ? 'max-w-[240px]' : 'max-w-[300px]'}>
        <ChessBoard
          position={currentFen}
          boardOrientation={orientation}
          arePiecesDraggable={interactive}
          onPieceDrop={handlePieceDrop}
          onSquareClick={handleSquareClick}
          customSquareStyles={squareStyles}
          className="mx-0 shadow-md"
        />
      </div>

      {interactive && moveHistory.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Tried moves: <span className="font-mono text-foreground">{moveHistory.join(' ')}</span>
        </p>
      )}

      <p className="text-[11px] font-mono text-muted-foreground break-all">FEN: {trimmedFen}</p>
    </div>
  )
}
