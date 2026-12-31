import React from 'react'
import styles from './chess-loader.module.css'
import { cn } from '@/utilities/ui'
import { academyConfig } from '@/config/academy.config'

interface ChessLoaderProps {
  /** Size variant for the loader */
  size?: 'sm' | 'default' | 'lg'
  /** Primary loading message (defaults to academyConfig.name) */
  message?: string
  /** Secondary subtitle / hint */
  subtext?: string
  /** Whether the loader occupies the full viewport height */
  fullScreen?: boolean
  /** Additional CSS classes */
  className?: string
}

export function ChessLoader({
  size = 'default',
  message = academyConfig.name,
  subtext = 'Setting up the board...',
  fullScreen = false,
  className,
}: ChessLoaderProps) {
  const isSm = size === 'sm'
  const isLg = size === 'lg'

  const knightDimensions = isSm ? 56 : isLg ? 96 : 76

  return (
    <div
      role="status"
      aria-label={`${message} - ${subtext}`}
      className={cn(
        'flex flex-col items-center justify-center text-center select-none',
        fullScreen ? 'min-h-[85vh] w-full px-4' : 'py-8 w-full',
        className
      )}
    >
      <div aria-hidden="true" className={styles.stage} style={{ width: knightDimensions }}>
        <svg className={styles.knight} viewBox="0 0 100 100" fill="currentColor">
          <g stroke="hsl(var(--background))" strokeWidth="2.5" strokeLinejoin="round">
            <path d="M25 80C26 65 47 59 49 40L35 45L24 57Q19 62 14 57L9 52Q6 49 10 43L26 20L24 6L36 13L44 4L47 12C75 13 87 37 85 80Z" />
            <path d="M22 78H84Q88 78 88 83V86H18V83Q18 78 22 78Z" />
            <path d="M18 86H88L94 96H12Z" />
          </g>
          <g fill="hsl(var(--background))">
            <path d="M46 17Q78 24 74 74H80Q81 23 46 17M52 33Q48 43 33 46Q49 46 52 33" />
            <circle cx="32" cy="26" r="3.4" />
            <ellipse cx="16" cy="47" rx="2" ry="2.8" />
            <path d="M16 56L28 49L20 58Z" />
          </g>
        </svg>
      </div>

      {/* Typography: Academy Brand Title & Context Message */}
      <div className="space-y-2 max-w-sm px-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-primary motion-safe:animate-ping" />
          {message}
        </div>

        {subtext && (
          <p className="text-sm text-muted-foreground font-medium motion-safe:animate-pulse tracking-wide">
            {subtext}
          </p>
        )}

        {/* Tactical Mini Progress Track */}
        <div className="w-32 h-1 bg-muted/60 rounded-full mx-auto overflow-hidden relative mt-3">
          <div
            className="absolute inset-y-0 left-0 bg-primary/80 rounded-full"
            style={{
              animation: 'skeleton-shimmer 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite',
              width: '50%',
            }}
          />
        </div>
      </div>
    </div>
  )
}
