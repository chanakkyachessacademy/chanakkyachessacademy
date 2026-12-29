'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CalendarClock, LockKeyhole, Plus, Radio, Users, Video } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PortalEmptyState, PortalPageHeader } from '@/components/portal/portal-ui'
import { cn } from '@/utilities/ui'
import { SnapshotStatus, usePortalSnapshot } from '@/components/auth/device-snapshot'
import { CopyStudentLink } from './copy-student-link'

export interface ClassroomItem {
  id: string
  title: string
  startsAt: string
  active?: boolean | null
  privateLesson?: boolean
}

function relativeHint(startsAt: string, nowMs: number, active?: boolean | null) {
  if (active) return 'Session in progress'
  const diffMins = Math.round((new Date(startsAt).getTime() - nowMs) / 60000)
  if (diffMins >= 0 && diffMins < 60) return `Starts in ${diffMins} min`
  const diffHrs = Math.round(diffMins / 60)
  if (diffHrs >= 1 && diffHrs < 24) return `Starts in ${diffHrs}h`
  return null
}

export function ClassroomsListClient({
  basePath,
  isCoach,
  nowMs: initialTime,
}: {
  basePath: string
  isCoach: boolean
  nowMs: number
}) {
  const { view, cachedAt, failed } = usePortalSnapshot<ClassroomItem[]>('classrooms', '/routes/portal-summary?kind=classrooms', isCoach ? undefined : 15_000)
  const [nowMs, setNowMs] = useState(initialTime)
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming')

  const dateFormat = useMemo(
    () =>
      new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Kolkata',
      }),
    [],
  )

  const { upcomingAndLive, past } = useMemo(() => {
    const up: ClassroomItem[] = []
    const prev: ClassroomItem[] = []
    for (const room of view ?? []) {
      const time = new Date(room.startsAt).getTime()
      if (room.active || time >= nowMs) {
        up.push(room)
      } else {
        prev.push(room)
      }
    }
    up.sort((a, b) => {
      if (Boolean(a.active) !== Boolean(b.active)) return a.active ? -1 : 1
      return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
    })
    return { upcomingAndLive: up, past: prev }
  }, [view, nowMs])

  const activeList = tab === 'upcoming' ? upcomingAndLive : past
  const liveCount = upcomingAndLive.filter((r) => r.active && Date.parse(r.startsAt) <= nowMs).length

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Live classrooms"
        description={
          isCoach
            ? 'Create and run live chess lessons for a batch or an individual student.'
            : 'Open a live class to join the call and follow your coach’s chessboard.'
        }
        actions={isCoach ? <Button asChild className="h-11"><Link href="/coach/classrooms/new"><Plus aria-hidden="true" className="size-4" /> Create classroom</Link></Button> : undefined}
        badge={
          liveCount > 0 ? (
            <Badge className="gap-1.5 border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Radio aria-hidden="true" className="size-3 animate-pulse" />
              {liveCount} Live now
            </Badge>
          ) : undefined
        }
      />

      <SnapshotStatus cachedAt={cachedAt} failed={failed} />
      {!view && !failed && <p role="status" className="text-sm text-muted-foreground">Loading classrooms…</p>}
      {(view?.length ?? 0) > 0 && (
        <div className="inline-flex max-w-full rounded-xl bg-muted/70 p-1 text-xs">
          <button
            type="button"
            aria-pressed={tab === 'upcoming'}
            onClick={() => setTab('upcoming')}
            className={cn(
              'rounded-lg px-3 py-1.5 font-medium transition-all',
              tab === 'upcoming'
                ? 'bg-card font-semibold text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            Upcoming &amp; Live ({upcomingAndLive.length})
          </button>
          <button
            type="button"
            aria-pressed={tab === 'past'}
            onClick={() => setTab('past')}
            className={cn(
              'rounded-lg px-3 py-1.5 font-medium transition-all',
              tab === 'past'
                ? 'bg-card font-semibold text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            Past Sessions ({past.length})
          </button>
        </div>
      )}

      {view?.length === 0 ? (
        <PortalEmptyState
          icon={Video}
          title={isCoach ? 'No classrooms scheduled yet' : 'No class is live right now'}
          description={
            isCoach
              ? 'Create a classroom for an assigned batch or a student on its roster.'
              : 'Keep this page open. Your classroom will appear here automatically when your coach starts it.'
          }
          action={
            <Button asChild variant="outline" className="rounded-xl">
              <Link href={isCoach ? '/coach/schedule' : '/dashboard/attendance'}>
                {isCoach ? 'View Schedule' : 'View Attendance & Batches'}
              </Link>
            </Button>
          }
        />
      ) : view && activeList.length === 0 ? (
        <PortalEmptyState
          icon={CalendarClock}
          title={tab === 'upcoming' ? 'No upcoming classrooms' : 'No earlier classrooms'}
          description={
            tab === 'upcoming'
              ? 'All scheduled sessions have concluded. Check past sessions or your batch timetable.'
              : 'Classrooms with earlier start times will show up here.'
          }
        />
      ) : view && (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {activeList.map((room) => {
            const live = room.active && Date.parse(room.startsAt) <= nowMs
            const hint = relativeHint(room.startsAt, nowMs, live)
            return (
              <li
                key={room.id}
                className={cn(
                  'flex flex-col justify-between gap-4 rounded-2xl border bg-card p-5 shadow-xs transition-all',
                  live
                    ? 'border-emerald-500/45 bg-gradient-to-br from-emerald-500/10 via-card to-card'
                    : 'border-border/80 hover:border-primary/40',
                )}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {live ? (
                      <Badge className="gap-1.5 border-emerald-500/30 bg-emerald-500 text-white">
                        <Radio aria-hidden="true" className="size-3 animate-pulse" />
                        LIVE NOW
                      </Badge>
                    ) : tab === 'upcoming' ? (
                      <Badge variant="outline" className="text-[11px] font-medium">
                        {hint || 'Scheduled'}
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[11px] font-medium">
                        Room closed
                      </Badge>
                    )}
                    <span className="font-mono text-xs text-muted-foreground">
                      {dateFormat.format(new Date(room.startsAt))} IST
                    </span>
                  </div>
                  <h2 className="break-words text-lg font-bold text-foreground">{room.title}</h2>
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    {room.privateLesson ? <LockKeyhole aria-hidden="true" className="size-4" /> : <Users aria-hidden="true" className="size-4" />}
                    {room.privateLesson ? 'Private lesson' : 'Batch lesson'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
                  {isCoach && room.active && <CopyStudentLink id={room.id} />}

                  <Button
                    asChild
                    variant={live ? 'default' : 'outline'}
                    className={cn(
                      'ml-auto min-h-10 rounded-xl font-semibold',
                      !isCoach && 'min-h-12 w-full sm:w-auto',
                      live && 'bg-emerald-600 text-white hover:bg-emerald-700',
                    )}
                  >
                    <a href={`${basePath}/${room.id}`}>
                      {live ? 'Join Live Room' : isCoach ? 'Open Classroom' : 'Enter Room'}
                      <ArrowRight aria-hidden="true" className="ml-1.5 size-3.5" />
                    </a>
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
