'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Search,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PortalEmptyState, PortalPageHeader } from '@/components/portal/portal-ui'
import { cn } from '@/utilities/ui'

interface ReviewItem {
  id: string
  status: 'pending' | 'in-review' | 'completed'
  requestNote?: string
  createdAt: string
  completedAt?: string
  student?: {
    id?: string
    name?: string
    email?: string
  }
  game?: {
    id?: string
    title?: string
    result?: string
    timeControl?: string
  }
}

interface ReviewsListClientProps {
  initialReviews: ReviewItem[]
}

const statusConfig: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  pending: {
    label: 'Pending Review',
    icon: AlertCircle,
    className: 'text-amber-600 dark:text-amber-400 bg-amber-500/15 border-amber-500/30',
  },
  'in-review': {
    label: 'In Progress',
    icon: Clock,
    className: 'text-blue-600 dark:text-blue-400 bg-blue-500/15 border-blue-500/30',
  },
  completed: {
    label: 'Completed',
    icon: CheckCircle2,
    className: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
  },
}

export function ReviewsListClient({ initialReviews }: ReviewsListClientProps) {
  const [nowMs] = useState(() => Date.now())
  const [filter, setFilter] = useState<'all' | 'pending' | 'in-review' | 'completed'>('all')
  const [search, setSearch] = useState('')
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest')

  const pendingCount = initialReviews.filter((r) => r.status === 'pending').length
  const inProgressCount = initialReviews.filter((r) => r.status === 'in-review').length
  const completedCount = initialReviews.filter((r) => r.status === 'completed').length

  const filteredReviews = useMemo(() => {
    const q = search.toLowerCase()
    const list = initialReviews.filter((rev) => {
      const studentName = rev.student?.name || rev.student?.email || ''
      const gameTitle = rev.game?.title || ''
      const note = rev.requestNote || ''

      const matchesSearch =
        studentName.toLowerCase().includes(q) ||
        gameTitle.toLowerCase().includes(q) ||
        note.toLowerCase().includes(q)

      const matchesFilter = filter === 'all' || rev.status === filter
      return matchesSearch && matchesFilter
    })

    if (sortOrder === 'oldest') {
      return [...list].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      )
    }
    return list
  }, [initialReviews, filter, search, sortOrder])

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Game Review Queue"
        description="Analyze student games, highlight turning points, and send actionable study plans."
        actions={
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="border-amber-500/30 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400"
            >
              {pendingCount} Pending
            </Badge>
            <Badge
              variant="outline"
              className="border-blue-500/30 px-3 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400"
            >
              {inProgressCount} In Progress
            </Badge>
          </div>
        }
      />

      {/* Filter Tabs & Search */}
      <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-xs xl:flex-row xl:items-center">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            aria-hidden="true"
            className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            placeholder="Search by student, game title, or note..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 rounded-xl bg-background/80 pl-10 text-sm"
          />
        </div>

        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex max-w-full flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `All (${initialReviews.length})` },
              { id: 'pending', label: `Pending (${pendingCount})` },
              { id: 'in-review', label: `In Progress (${inProgressCount})` },
              { id: 'completed', label: `Completed (${completedCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={filter === tab.id}
                onClick={() => setFilter(tab.id as typeof filter)}
                className={cn(
                  'whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-medium transition-all',
                  filter === tab.id
                    ? 'bg-primary font-semibold text-primary-foreground shadow-xs'
                    : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
            className="rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Sort: {sortOrder === 'newest' ? 'Newest' : 'Oldest first'}
          </button>
        </div>
      </div>

      {/* List */}
      {filteredReviews.length === 0 ? (
        <PortalEmptyState
          icon={ClipboardList}
          title="No game reviews match your filter"
          description={
            search || filter !== 'all'
              ? 'Try clearing your search or switching status filters to view more reviews.'
              : 'When students submit games for analysis, they will appear in this queue.'
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredReviews.map((review) => {
            const cfg = statusConfig[review.status] || statusConfig.pending
            const StatusIcon = cfg.icon
            const student = review.student
            const game = review.game
            const daysAgo = Math.max(
              0,
              Math.floor((nowMs - new Date(review.createdAt).getTime()) / 86400000),
            )
            const isAging = review.status === 'pending' && daysAgo >= 3

            return (
              <div
                key={review.id}
                className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border/80 bg-card p-5 shadow-xs transition-all hover:border-primary/40 sm:flex-row sm:items-center"
              >
                <div className="flex w-full min-w-0 items-start gap-3.5 sm:w-auto sm:flex-1 sm:items-center">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/15 text-sm font-bold text-primary">
                    {(student?.name || student?.email || 'S').charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="min-w-0 break-words text-sm font-bold text-foreground sm:text-base">
                        {student?.name || student?.email || 'Unknown Student'}
                      </h2>
                      <Badge
                        variant="outline"
                        className={cn('text-[10px] font-bold uppercase', cfg.className)}
                      >
                        <StatusIcon aria-hidden="true" className="mr-1 inline-block size-3" />
                        {cfg.label}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="min-w-0 break-words">
                        Game: <strong className="text-foreground">{game?.title || 'Untitled Game'}</strong>
                      </span>
                      {game?.result && (
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                          {game.result}
                        </span>
                      )}
                      {game?.timeControl && (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] capitalize text-muted-foreground">
                          {game.timeControl}
                        </span>
                      )}
                    </div>

                    {review.requestNote && (
                      <p className="max-w-xl break-words text-xs italic text-muted-foreground">
                        &ldquo;{review.requestNote}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 self-end sm:self-center">
                  <span
                    className={cn(
                      'font-mono text-xs',
                      isAging ? 'font-semibold text-amber-500' : 'text-muted-foreground',
                    )}
                  >
                    {daysAgo === 0 ? 'Today' : `${daysAgo}d ago`}
                  </span>

                  <Button asChild size="sm" className="gap-1.5 rounded-xl text-xs font-semibold">
                    <Link href={`/coach/reviews/${review.id}`}>
                      {review.status === 'completed' ? 'View Review' : 'Open Review'}
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
