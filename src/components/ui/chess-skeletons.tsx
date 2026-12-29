import React from 'react'
import { Skeleton } from './skeleton'
import { cn } from '@/utilities/ui'
import { Play, Trophy, Calendar, MapPin, Swords, Clock, User, Award, Flame, Lightbulb, ChevronRight } from 'lucide-react'

/**
 * Realistic 8x8 Chessboard Skeleton with rank & file coordinates
 */
export function ChessBoardSkeleton({ className, size = 'default' }: { className?: string; size?: 'default' | 'sm' | 'mini' }) {
  const isMini = size === 'mini'
  const isSm = size === 'sm'

  return (
    <div
      className={cn(
        "aspect-square w-full rounded-2xl overflow-hidden border border-border/70 shadow-lg bg-card/60 p-2 flex flex-col justify-between relative",
        isMini ? "max-w-[140px] p-1 rounded-lg" : isSm ? "max-w-[340px]" : "max-w-[480px]",
        className
      )}
    >
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full rounded-xl overflow-hidden border border-border/40">
        {Array.from({ length: 64 }).map((_, idx) => {
          const row = Math.floor(idx / 8)
          const col = idx % 8
          const isDark = (row + col) % 2 === 1
          return (
            <div
              key={idx}
              className={cn(
                "relative transition-colors",
                isDark ? "bg-muted/80" : "bg-card/90"
              )}
            >
              {/* Optional rank coordinate */}
              {!isMini && col === 0 && (
                <span className="absolute top-0.5 left-1 text-[9px] font-mono font-bold text-muted-foreground/30 select-none">
                  {8 - row}
                </span>
              )}
              {/* Optional file coordinate */}
              {!isMini && row === 7 && (
                <span className="absolute bottom-0.5 right-1 text-[9px] font-mono font-bold text-muted-foreground/30 select-none">
                  {String.fromCharCode(97 + col)}
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * High-fidelity Video Class Card Skeleton
 */
export function VideoCardSkeleton() {
  return (
    <div className="border border-border/70 rounded-2xl overflow-hidden bg-card/70 flex flex-col shadow-xs">
      {/* 16:9 Thumbnail with Video Watermark */}
      <div className="relative aspect-video w-full bg-muted/70 overflow-hidden flex items-center justify-center">
        <Skeleton className="absolute inset-0 rounded-none bg-muted/60" />
        
        {/* Play Button Watermark */}
        <div className="w-12 h-12 rounded-full bg-background/50 border border-white/20 backdrop-blur-sm flex items-center justify-center z-10 shadow-md">
          <Play className="w-5 h-5 text-muted-foreground/60 ml-0.5 fill-muted-foreground/20" />
        </div>

        {/* Top Badges */}
        <div className="absolute top-3 left-3 z-10">
          <Skeleton className="h-5 w-20 rounded-full bg-background/80" />
        </div>
        <div className="absolute top-3 right-3 z-10">
          <Skeleton className="h-5 w-16 rounded-full bg-background/80" />
        </div>

        {/* Duration Chip on Bottom Right */}
        <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 bg-black/60 px-2 py-0.5 rounded-md text-[10px] text-white/70 font-mono">
          <Clock className="w-3 h-3 text-white/60" />
          <Skeleton className="h-3 w-8 bg-white/20" />
        </div>
      </div>

      {/* Content */}
      <div className="p-5 space-y-3.5 flex-1 flex flex-col justify-between">
        <div className="space-y-2">
          <Skeleton className="h-5 w-4/5 rounded-md" />
          <Skeleton className="h-3.5 w-full rounded-md" />
          <Skeleton className="h-3.5 w-2/3 rounded-md" />
        </div>

        <div className="pt-3 border-t border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Skeleton className="w-6 h-6 rounded-full" />
            <Skeleton className="h-3.5 w-24 rounded-md" />
          </div>
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
      </div>
    </div>
  )
}

/**
 * High-fidelity Games Explorer Card Skeleton with miniature chessboard
 */
export function GameCardSkeleton() {
  return (
    <div className="border border-border/70 rounded-2xl p-5 bg-card/70 space-y-4 hover:border-primary/40 shadow-xs flex flex-col justify-between">
      {/* Top Meta Header: ECO + Event + Moves */}
      <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-3">
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
        <Skeleton className="h-4 w-16 rounded-md font-mono" />
      </div>

      {/* Game Title / Tournament */}
      <div className="space-y-1.5">
        <Skeleton className="h-5 w-3/4 rounded-md" />
        <Skeleton className="h-3.5 w-1/2 rounded-md" />
      </div>

      {/* Players Row with Rating and Titles */}
      <div className="p-3 rounded-xl bg-muted/40 border border-border/50 space-y-2.5">
        {/* White Player */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-zinc-200 border border-zinc-400 shrink-0" />
            <Skeleton className="h-4 w-10 rounded-sm" />
            <Skeleton className="h-4 w-28 rounded-md" />
          </div>
          <Skeleton className="h-4 w-12 rounded-md" />
        </div>

        {/* Black Player */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-zinc-800 border border-zinc-600 shrink-0" />
            <Skeleton className="h-4 w-10 rounded-sm" />
            <Skeleton className="h-4 w-24 rounded-md" />
          </div>
          <Skeleton className="h-4 w-12 rounded-md" />
        </div>
      </div>

      {/* Footer Link */}
      <div className="pt-2 border-t border-border/40 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground/70">
          <Calendar className="w-3.5 h-3.5" />
          <Skeleton className="h-3.5 w-20 rounded-md" />
        </div>
        <div className="flex items-center gap-1 text-xs text-primary font-medium">
          <Skeleton className="h-4 w-24 rounded-md" />
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
        </div>
      </div>
    </div>
  )
}

/**
 * Tournament Card Skeleton with Live / Upcoming Badges
 */
export function TournamentCardSkeleton() {
  return (
    <div className="border border-border/70 rounded-2xl p-5 bg-card/70 flex flex-col justify-between shadow-xs h-64">
      {/* Header Badges */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-5 w-20 rounded-full" />
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full border border-border bg-muted/40">
              <span className="w-2 h-2 rounded-full bg-primary/40 animate-pulse" />
              <Skeleton className="h-3 w-14 rounded-md" />
            </div>
          </div>
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <Skeleton className="h-6 w-5/6 rounded-md" />
          <Skeleton className="h-4 w-1/2 rounded-md" />
        </div>
      </div>

      {/* Meta details */}
      <div className="space-y-2 pt-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
          <Skeleton className="h-3.5 w-36 rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
          <Skeleton className="h-3.5 w-28 rounded-md" />
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 border-t border-border/40 flex items-center justify-between">
        <Skeleton className="h-4 w-32 rounded-md" />
        <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60" />
      </div>
    </div>
  )
}

/**
 * Olympic 3-Tier Podium Skeleton for Leaderboard
 */
export function LeaderboardPodiumSkeleton() {
  return (
    <div className="grid grid-cols-3 gap-3 md:gap-6 max-w-2xl mx-auto py-8 items-end">
      {/* #2 Rank (Silver - Left) */}
      <div className="border border-border/60 bg-card/60 rounded-3xl p-4 flex flex-col items-center gap-3 h-56 justify-end relative shadow-sm">
        <div className="w-7 h-7 rounded-full bg-slate-300 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center justify-center absolute -top-3 shadow-xs">
          2
        </div>
        <Skeleton className="w-14 h-14 rounded-full border-2 border-slate-300/40" />
        <Skeleton className="h-4 w-20 rounded-md" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>

      {/* #1 Rank (Gold - Center Tallest) */}
      <div className="border border-amber-500/40 bg-card/80 rounded-3xl p-5 flex flex-col items-center gap-3 h-68 justify-end relative shadow-lg ring-1 ring-amber-500/20">
        <div className="w-8 h-8 rounded-full bg-amber-400 text-amber-950 text-xs font-extrabold flex items-center justify-center absolute -top-4 shadow-md">
          👑 1
        </div>
        <Skeleton className="w-18 h-18 rounded-full border-2 border-amber-400/50" />
        <Skeleton className="h-5 w-24 rounded-md" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>

      {/* #3 Rank (Bronze - Right) */}
      <div className="border border-border/60 bg-card/60 rounded-3xl p-4 flex flex-col items-center gap-3 h-48 justify-end relative shadow-sm">
        <div className="w-7 h-7 rounded-full bg-amber-700/30 text-amber-600 dark:text-amber-400 text-xs font-bold flex items-center justify-center absolute -top-3 shadow-xs">
          3
        </div>
        <Skeleton className="w-12 h-12 rounded-full border-2 border-amber-700/30" />
        <Skeleton className="h-4 w-18 rounded-md" />
        <Skeleton className="h-5 w-14 rounded-full" />
      </div>
    </div>
  )
}

/**
 * Course Syllabus Card Skeleton
 */
export function CourseCardSkeleton() {
  return (
    <div className="border border-border/70 rounded-2xl overflow-hidden bg-card/70 flex flex-col shadow-xs">
      <Skeleton className="h-48 w-full rounded-none" />
      <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-4 w-16 rounded-md" />
          </div>
          <Skeleton className="h-6 w-4/5 rounded-md" />
          <Skeleton className="h-4 w-full rounded-md" />
        </div>

        {/* Progress Bar Placeholder */}
        <div className="space-y-1.5 pt-2">
          <div className="flex justify-between text-xs">
            <Skeleton className="h-3 w-20 rounded-md" />
            <Skeleton className="h-3 w-10 rounded-md" />
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
        </div>

        <div className="pt-3 border-t border-border/50 flex items-center justify-between">
          <Skeleton className="h-4 w-28 rounded-md" />
          <Skeleton className="h-9 w-28 rounded-full" />
        </div>
      </div>
    </div>
  )
}

/**
 * Daily Tactics Puzzle Screen Skeleton
 */
export function DailyPuzzleSkeleton() {
  return (
    <div className="grid lg:grid-cols-2 gap-10 items-start max-w-5xl mx-auto">
      {/* Board Column */}
      <div className="flex flex-col items-center space-y-6">
        <ChessBoardSkeleton size="default" />
        <div className="w-full max-w-[480px] flex items-center justify-between p-2 rounded-xl bg-card/40 border border-border/60">
          <Skeleton className="h-8 w-24 rounded-lg" />
          <Skeleton className="h-4 w-32 rounded-md" />
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>
      </div>

      {/* Details Card Column */}
      <div className="space-y-6">
        <div className="bg-card/60 border border-border/70 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-border/50">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-primary/60" />
              <Skeleton className="h-6 w-32 rounded-md" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </div>
          </div>

          <div className="flex gap-2">
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="p-3.5 bg-background/60 border border-border/60 rounded-xl space-y-1.5">
              <Skeleton className="h-3.5 w-16 rounded-md" />
              <Skeleton className="h-5 w-28 rounded-md" />
            </div>
            <div className="p-3.5 bg-background/60 border border-border/60 rounded-xl space-y-1.5">
              <Skeleton className="h-3.5 w-20 rounded-md" />
              <Skeleton className="h-5 w-24 rounded-md" />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  )
}
