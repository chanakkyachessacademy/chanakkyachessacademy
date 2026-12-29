'use client'

import React, { useMemo } from 'react'
import { cn } from '@/utilities/ui'

interface EvalBarProps {
  score: string // e.g. "+1.45", "-0.80", "M3", "-M2", "0.00", "–"
  orientation?: 'white' | 'black'
  className?: string
  height?: number | string
}

export function EvalBar({
  score,
  orientation = 'white',
  className,
  height = '100%',
}: EvalBarProps) {
  // Convert score to percentage for White (0% to 100%)
  const { whitePercent, displayText } = useMemo(() => {
    if (!score || score === '–' || score.includes('Error') || score.includes('Loading')) {
      return { whitePercent: 50, displayText: '–' }
    }

    if (score.startsWith('M')) {
      const mateMoves = parseInt(score.slice(1), 10)
      return {
        whitePercent: 98,
        displayText: `M${Math.abs(mateMoves) || 1}`,
      }
    }

    if (score.startsWith('-M')) {
      const mateMoves = parseInt(score.slice(2), 10)
      return {
        whitePercent: 2,
        displayText: `-M${Math.abs(mateMoves) || 1}`,
      }
    }

    const val = parseFloat(score)
    if (isNaN(val)) {
      return { whitePercent: 50, displayText: '0.0' }
    }

    // Sigmoid curve mapping centipawns to win percentage (Lichess model)
    const winRate = 1 / (1 + Math.pow(10, -val / 4))
    const pct = Math.min(97, Math.max(3, winRate * 100))

    const formatted = val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)

    return {
      whitePercent: pct,
      displayText: formatted,
    }
  }, [score])

  // Inverted percentage when board orientation is black
  const bottomBarPercent = orientation === 'white' ? whitePercent : 100 - whitePercent
  const topBarColor = orientation === 'white' ? 'bg-zinc-900 text-zinc-100' : 'bg-zinc-100 text-zinc-900'
  const bottomBarColor = orientation === 'white' ? 'bg-zinc-100 text-zinc-900' : 'bg-zinc-900 text-zinc-100'

  return (
    <div
      className={cn(
        'relative flex flex-col w-7 select-none overflow-hidden rounded-md border border-border/80 shadow-md transition-all duration-300 font-mono text-[10px] font-bold',
        className
      )}
      style={{ height }}
      title={`Stockfish Evaluation: ${displayText}`}
      aria-label={`Stockfish Evaluation: ${displayText}`}
    >
      {/* Top Half */}
      <div
        className={cn('w-full flex items-start justify-center pt-1 transition-all duration-500 ease-out', topBarColor)}
        style={{ height: `${100 - bottomBarPercent}%` }}
      >
        {bottomBarPercent < 45 && (
          <span className="leading-none px-0.5">{displayText}</span>
        )}
      </div>

      {/* Equality marker line */}
      <div className="absolute top-1/2 left-0 right-0 h-[1.5px] bg-amber-500/60 -translate-y-1/2 z-10 pointer-events-none" />

      {/* Bottom Half */}
      <div
        className={cn('w-full flex items-end justify-center pb-1 transition-all duration-500 ease-out', bottomBarColor)}
        style={{ height: `${bottomBarPercent}%` }}
      >
        {bottomBarPercent >= 45 && (
          <span className="leading-none px-0.5">{displayText}</span>
        )}
      </div>
    </div>
  )
}
export default EvalBar
