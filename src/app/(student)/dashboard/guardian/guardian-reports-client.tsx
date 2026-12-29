'use client'

import { useState } from 'react'
import {
  Award,
  BookOpenCheck,
  CalendarCheck,
  ClipboardCheck,
  Flame,
  MessageSquareText,
  TrendingDown,
  TrendingUp,
  User,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/utilities/ui'

export interface GuardianStudentSummary {
  id: string
  name: string
  trend: [string, number][]
  note?: string | null
  reports: Array<{
    id: string
    month: string
    classesAttended: number
    puzzlesSolved: number
    quizzesCompleted: number
    puzzleRating?: number | null
  }>
  metrics: {
    classesAttended: string
    puzzlesSolved: number
    puzzleRating: number | string
    homeworkReviewed: number
    quizzesCompleted: number
  }
}

function RatingSparkline({ points }: { points: [string, number][] }) {
  // trend arrives newest-first from query; reverse for chronological left-to-right plot
  const ordered = [...points].reverse()
  if (ordered.length < 2) return null

  const values = ordered.map(([, r]) => r)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = Math.max(max - min, 10)
  const width = 260
  const height = 64
  const pad = 8

  const coords = ordered.map(([, val], idx) => {
    const x = pad + (idx / (ordered.length - 1)) * (width - pad * 2)
    const y = height - pad - ((val - min) / span) * (height - pad * 2)
    return { x, y, val, label: ordered[idx][0] }
  })

  const pathD = coords
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ')

  const delta = values[values.length - 1] - values[0]

  return (
    <div className="space-y-3 rounded-2xl border border-border/80 bg-background/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-foreground">Puzzle Rating Trend</h3>
          <p className="text-xs text-muted-foreground">Last {ordered.length} rated puzzle days</p>
        </div>
        <Badge
          variant="outline"
          className={cn(
            'gap-1 font-mono text-xs font-semibold',
            delta >= 0
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
          )}
        >
          {delta >= 0 ? (
            <TrendingUp aria-hidden="true" className="size-3.5" />
          ) : (
            <TrendingDown aria-hidden="true" className="size-3.5" />
          )}
          {delta >= 0 ? `+${delta}` : delta} pts
        </Badge>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-16 w-full overflow-visible"
        role="img"
        aria-label="Puzzle rating progression chart"
      >
        <path
          d={pathD}
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coords.map((pt, idx) => (
          <circle
            key={idx}
            cx={pt.x}
            cy={pt.y}
            r="3.5"
            fill="hsl(var(--card))"
            stroke="hsl(var(--primary))"
            strokeWidth="2"
          />
        ))}
      </svg>

      <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
        {ordered.map(([day, rating]) => (
          <div
            key={day}
            className="flex items-center justify-between rounded-lg bg-muted/40 px-2.5 py-1.5"
          >
            <span className="text-muted-foreground">{day}</span>
            <span className="font-mono font-semibold text-foreground">{rating}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function GuardianReportsClient({ summaries }: { summaries: GuardianStudentSummary[] }) {
  const [selectedId, setSelectedId] = useState(summaries[0]?.id ?? '')
  const active = summaries.find((s) => s.id === selectedId) ?? summaries[0]

  if (!active) return null

  const kpis = [
    {
      label: 'Classes attended',
      value: active.metrics.classesAttended,
      icon: CalendarCheck,
      tone: 'bg-emerald-500/10 text-emerald-500',
    },
    {
      label: 'Puzzles solved',
      value: active.metrics.puzzlesSolved,
      icon: Flame,
      tone: 'bg-primary/10 text-primary',
    },
    {
      label: 'Puzzle rating',
      value: active.metrics.puzzleRating,
      icon: Award,
      tone: 'bg-amber-500/10 text-amber-500',
    },
    {
      label: 'Homework reviewed',
      value: active.metrics.homeworkReviewed,
      icon: BookOpenCheck,
      tone: 'bg-blue-500/10 text-blue-500',
    },
    {
      label: 'Quizzes completed',
      value: active.metrics.quizzesCompleted,
      icon: ClipboardCheck,
      tone: 'bg-purple-500/10 text-purple-500',
    },
  ]

  return (
    <div className="space-y-6">
      {summaries.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {summaries.map((student) => {
            const isSelected = student.id === active.id
            return (
              <button
                key={student.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedId(student.id)}
                className={cn(
                  'inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl text-left [overflow-wrap:anywhere] border px-3.5 py-2 text-xs font-semibold transition-all',
                  isSelected
                    ? 'border-primary bg-primary/10 text-foreground shadow-xs'
                    : 'border-border/80 bg-card text-muted-foreground hover:text-foreground',
                )}
              >
                <User aria-hidden="true" className="size-3.5" />
                {student.name}
              </button>
            )
          })}
        </div>
      )}

      <section className="space-y-5 rounded-2xl border border-border/80 bg-card p-5 shadow-xs sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex shrink-0 size-10 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
              {active.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground [overflow-wrap:anywhere]">
                {active.name}
              </h2>
              <p className="text-xs text-muted-foreground">All-time totals · Updated on refresh</p>
            </div>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {kpis.map(({ label, value, icon: Icon, tone }) => (
            <div key={label} className="rounded-xl border border-border/70 bg-background/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                <span className={cn('rounded-lg p-1.5', tone)}>
                  <Icon aria-hidden="true" className="size-3.5" />
                </span>
              </div>
              <dd className="mt-2 font-mono text-xl font-bold tabular-nums text-foreground">
                {value}
              </dd>
            </div>
          ))}
        </dl>

        {active.note && (
          <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
              <MessageSquareText aria-hidden="true" className="size-4" />
              Note from the academy
            </div>
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-relaxed text-foreground">
              {active.note}
            </p>
          </div>
        )}

        <RatingSparkline points={active.trend} />

        {active.reports.length > 0 ? (
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Monthly reports
            </h3>
            <p className="text-sm text-muted-foreground">
              Snapshots for completed months. Later corrections may only appear in the all-time
              totals.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {active.reports.map((report) => (
                <div
                  key={report.id}
                  className="space-y-2 rounded-xl border border-border/70 bg-background/60 p-4 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-foreground">
                      {/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(report.month)
                        ? new Intl.DateTimeFormat('en-IN', {
                            month: 'long',
                            year: 'numeric',
                            timeZone: 'UTC',
                          }).format(new Date(report.month + '-01T00:00:00Z'))
                        : report.month}
                    </span>
                    {report.puzzleRating != null ? (
                      <Badge variant="outline" className="font-mono text-xs">
                        Rating {report.puzzleRating}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">No rating recorded</span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs text-muted-foreground">
                    <div>
                      <span className="block font-mono text-sm font-bold text-foreground">
                        {report.classesAttended}
                      </span>
                      Classes
                    </div>
                    <div>
                      <span className="block font-mono text-sm font-bold text-foreground">
                        {report.puzzlesSolved}
                      </span>
                      Puzzles
                    </div>
                    <div>
                      <span className="block font-mono text-sm font-bold text-foreground">
                        {report.quizzesCompleted}
                      </span>
                      Quizzes
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
            No monthly reports yet. Check back after the first month closes.
          </p>
        )}
      </section>
    </div>
  )
}
