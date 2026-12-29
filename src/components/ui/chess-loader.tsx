import React from 'react'
import Image from 'next/image'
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
  const boardSize = isSm ? 'w-24 h-6' : isLg ? 'w-48 h-12' : 'w-36 h-9'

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
      {/* Container for Ambient Glow and Animated 3D Knight */}
      <div className="relative flex flex-col items-center justify-center mb-6">
        {/* Soft Radial Brand Glow Aura */}
        <div
          className={cn(
            'absolute rounded-full bg-primary/25 blur-3xl pointer-events-none transition-all duration-700 animate-pulse',
            isSm ? 'w-28 h-28' : isLg ? 'w-64 h-64' : 'w-48 h-48'
          )}
          style={{ animationDuration: '3s' }}
        />

        {/* Realistic Floating 3D Chess Knight Piece */}
        <div
          className="relative z-10 animate-bounce transition-transform duration-500 ease-in-out motion-reduce:animate-none"
          style={{
            animationDuration: '2.2s',
            width: knightDimensions,
            height: knightDimensions,
          }}
        >
          <div className="relative w-full h-full theme-piece-filter">
            <Image
              src="/images/3d/3d-knight.webp"
              alt="Chess Knight"
              fill
              sizes={`${knightDimensions}px`}
              className="object-contain dark:brightness-100 brightness-95 contrast-105"
              priority
            />
          </div>
        </div>

        {/* 3D Isometric Mini-Pedestal Base with Alternating Tiles */}
        <div
          className={cn(
            'relative -mt-2 rounded-full border border-primary/30 bg-card/70 backdrop-blur-xs flex items-center justify-center shadow-lg overflow-hidden',
            boardSize
          )}
        >
          {/* Subtle Checkerboard Light Pattern */}
          <div className="absolute inset-0 grid grid-cols-6 grid-rows-1 opacity-40">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  'h-full transition-opacity duration-500',
                  i % 2 === 0 ? 'bg-primary/30' : 'bg-transparent'
                )}
              />
            ))}
          </div>

          {/* Pedestal Shimmer Shadow */}
          <div className="w-3/4 h-1.5 rounded-full bg-primary/40 blur-xs animate-pulse" />
        </div>
      </div>

      {/* Typography: Academy Brand Title & Context Message */}
      <div className="space-y-2 max-w-sm px-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
          {message}
        </div>

        {subtext && (
          <p className="text-sm text-muted-foreground font-medium animate-pulse tracking-wide">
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
