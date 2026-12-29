'use client'

import React, { useMemo } from 'react'
import { cn } from '@/utilities/ui'

interface MaterialGraveyardProps {
  fen: string
  className?: string
  playerOrientation?: 'white' | 'black'
}

// Initial full piece count
const STARTING_PIECES = {
  p: 8,
  n: 2,
  b: 2,
  r: 2,
  q: 1,
}

const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
}

// Unicode or SVG chess piece representations
const PIECE_GLYPHS: Record<string, string> = {
  // White pieces (captured by Black)
  P: '♙',
  N: '♘',
  B: '♗',
  R: '♖',
  Q: '♕',
  // Black pieces (captured by White)
  p: '♟',
  n: '♞',
  b: '♝',
  r: '♜',
  q: '♛',
}

export function MaterialGraveyard({ fen, className }: MaterialGraveyardProps) {
  const { whiteCaptured, blackCaptured, whiteScore, blackScore } = useMemo(() => {
    // Current pieces present on board from FEN
    const boardPart = fen.split(' ')[0] || ''
    const currentCounts: Record<string, number> = {
      P: 0, N: 0, B: 0, R: 0, Q: 0,
      p: 0, n: 0, b: 0, r: 0, q: 0,
    }

    for (const char of boardPart) {
      if (char in currentCounts) {
        currentCounts[char]++
      }
    }

    // Pieces captured by White (i.e., missing black pieces)
    const whiteCapturedList: string[] = []
    let whiteMaterial = 0
    // Pieces captured by Black (i.e., missing white pieces)
    const blackCapturedList: string[] = []
    let blackMaterial = 0

    // Check black pieces
    for (const [piece, startCount] of Object.entries(STARTING_PIECES)) {
      const current = currentCounts[piece] || 0
      const capturedCount = Math.max(0, startCount - current)
      for (let i = 0; i < capturedCount; i++) {
        whiteCapturedList.push(piece)
        whiteMaterial += PIECE_VALUES[piece] || 0
      }
    }

    // Check white pieces
    for (const [piece, startCount] of Object.entries(STARTING_PIECES)) {
      const upper = piece.toUpperCase()
      const current = currentCounts[upper] || 0
      const capturedCount = Math.max(0, startCount - current)
      for (let i = 0; i < capturedCount; i++) {
        blackCapturedList.push(upper)
        blackMaterial += PIECE_VALUES[piece] || 0
      }
    }

    return {
      whiteCaptured: whiteCapturedList,
      blackCaptured: blackCapturedList,
      whiteScore: whiteMaterial - blackMaterial,
      blackScore: blackMaterial - whiteMaterial,
    }
  }, [fen])

  return (
    <div className={cn('flex flex-col gap-1.5 w-full text-xs select-none', className)}>
      {/* Top Graveyard: White's captured trophies (Black pieces taken) */}
      <div className="flex items-center justify-between px-2 py-1 rounded bg-muted/30 border border-border/40 min-h-[28px]">
        <div className="flex items-center gap-0.5 flex-wrap">
          {whiteCaptured.length > 0 ? (
            whiteCaptured.map((p, idx) => (
              <span key={idx} className="text-sm leading-none opacity-80" title={`Captured ${p}`}>
                {PIECE_GLYPHS[p]}
              </span>
            ))
          ) : (
            <span className="text-[11px] text-muted-foreground/60 italic">No pieces captured</span>
          )}
        </div>
        {whiteScore > 0 && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            +{whiteScore}
          </span>
        )}
      </div>

      {/* Bottom Graveyard: Black's captured trophies (White pieces taken) */}
      <div className="flex items-center justify-between px-2 py-1 rounded bg-muted/30 border border-border/40 min-h-[28px]">
        <div className="flex items-center gap-0.5 flex-wrap">
          {blackCaptured.length > 0 ? (
            blackCaptured.map((p, idx) => (
              <span key={idx} className="text-sm leading-none opacity-80" title={`Captured ${p}`}>
                {PIECE_GLYPHS[p]}
              </span>
            ))
          ) : (
            <span className="text-[11px] text-muted-foreground/60 italic">No pieces captured</span>
          )}
        </div>
        {blackScore > 0 && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            +{blackScore}
          </span>
        )}
      </div>
    </div>
  )
}
