'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Building2, CalendarDays, Clock, MapPin, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/utilities/ui'
import { SnapshotStatus, usePortalSnapshot } from '@/components/auth/device-snapshot'
import { PortalEmptyState } from '@/components/portal/portal-ui'

export interface ScheduleBatch {
  id: string
  name: string
  branchName: string
  branchLocation?: string | null
  scheduleDays: string[]
  timing?: string | null
  coaches: string[]
}

const WEEKDAYS = [
  { key: 'monday', label: 'Mon' },
  { key: 'tuesday', label: 'Tue' },
  { key: 'wednesday', label: 'Wed' },
  { key: 'thursday', label: 'Thu' },
  { key: 'friday', label: 'Fri' },
  { key: 'saturday', label: 'Sat' },
  { key: 'sunday', label: 'Sun' },
]

export function ScheduleClient({ todayKey }: { todayKey: string }) {
  type Branch = { key: string; name: string; location?: string | null; batches: ScheduleBatch[] }
  const { view: snapshot, cachedAt, failed } = usePortalSnapshot<(ScheduleBatch & { branchKey: string })[]>('coach-schedule', '/routes/portal-summary?kind=schedule')
  const batches = snapshot ?? []
  const groups = new Map<string, Branch>()
  for (const batch of batches) {
    const group = groups.get(batch.branchKey) ?? {
      key: batch.branchKey, name: batch.branchName, location: batch.branchLocation, batches: [],
    }
    group.batches.push(batch)
    groups.set(batch.branchKey, group)
  }
  const branchGroups = [...groups.values()]
  const [view, setView] = useState<'weekly' | 'branches'>('weekly')

  return (
    <div className="space-y-5">
      <SnapshotStatus cachedAt={cachedAt} failed={failed} />
      {!snapshot && !failed && <p role="status" className="text-sm text-muted-foreground">Loading schedule…</p>}
      {snapshot?.length === 0 && <PortalEmptyState icon={CalendarDays} title="No active batches assigned" description="Active training batches assigned to your profile will appear here." />}
      <div className="inline-flex rounded-xl bg-muted/70 p-1 text-xs">
        <button
          type="button"
          onClick={() => setView('weekly')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all',
            view === 'weekly'
              ? 'bg-card font-semibold text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <CalendarDays aria-hidden="true" className="size-3.5" />
          Weekly Timetable
        </button>
        <button
          type="button"
          onClick={() => setView('branches')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all',
            view === 'branches'
              ? 'bg-card font-semibold text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Building2 aria-hidden="true" className="size-3.5" />
          By Branch ({branchGroups.length})
        </button>
      </div>

      {view === 'weekly' ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {WEEKDAYS.map((day) => {
            const dayBatches = batches.filter((b) =>
              b.scheduleDays.some((d) => d.toLowerCase() === day.key),
            )
            const isToday = day.key === todayKey
            return (
              <section
                key={day.key}
                className={cn(
                  'flex flex-col rounded-2xl border bg-card p-3.5 shadow-xs',
                  isToday ? 'border-primary/50 bg-primary/5' : 'border-border/80',
                )}
              >
                <header className="mb-3 flex items-center justify-between border-b border-border/60 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                    {day.label}
                  </span>
                  {isToday && (
                    <Badge className="bg-primary px-1.5 py-0 text-[10px] font-bold text-primary-foreground">
                      Today
                    </Badge>
                  )}
                </header>
                {dayBatches.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground/75">No classes</p>
                ) : (
                  <ul className="space-y-2.5">
                    {dayBatches.map((batch) => (
                      <li key={batch.id}>
                        <Link
                          href={`/coach/attendance?batch=${encodeURIComponent(batch.id)}`}
                          className="block space-y-1.5 rounded-xl border border-border/70 bg-background/80 p-2.5 text-xs transition-colors hover:border-primary/45"
                        >
                          <p className="font-semibold text-foreground">{batch.name}</p>
                          {batch.timing && (
                            <p className="flex items-center gap-1 font-mono text-[11px] text-primary">
                              <Clock aria-hidden="true" className="size-3" />
                              {batch.timing}
                            </p>
                          )}
                          <p className="truncate text-[11px] text-muted-foreground">
                            {batch.branchName}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {branchGroups.map((branch) => (
            <section
              key={branch.key}
              className="space-y-3 rounded-2xl border border-border/80 bg-card p-5 shadow-xs"
            >
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                <div>
                  <h2 className="text-base font-bold text-foreground">{branch.name}</h2>
                  {branch.location && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin aria-hidden="true" className="size-3.5" />
                      {branch.location}
                    </p>
                  )}
                </div>
                <Badge variant="outline" className="text-xs">
                  {branch.batches.length} {branch.batches.length === 1 ? 'batch' : 'batches'}
                </Badge>
              </header>
              <ul className="divide-y divide-border/60">
                {branch.batches.map((batch) => (
                  <li
                    key={batch.id}
                    className="flex flex-col justify-between gap-2 py-3 text-sm sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <Link
                        href={`/coach/attendance?batch=${encodeURIComponent(batch.id)}`}
                        className="font-semibold text-foreground hover:text-primary"
                      >
                        {batch.name}
                      </Link>
                      {batch.coaches.length > 0 && (
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Users aria-hidden="true" className="size-3" />
                          {batch.coaches.join(', ')}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {batch.scheduleDays.map((d) => (
                        <span
                          key={d}
                          className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-foreground"
                        >
                          {d.slice(0, 3)}
                        </span>
                      ))}
                      {batch.timing && (
                        <span className="font-mono text-xs text-muted-foreground">
                          {batch.timing}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
