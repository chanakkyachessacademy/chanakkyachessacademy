'use client'

import { academyDate } from '@/lib/academy/calendar'
import { DraftNotice, useDeviceDraft } from '@/components/auth/device-draft'
import { usePortalDevice } from '@/components/auth/portal-device'
import { deletePortalEntry, readSnapshot, savePortalEntry } from '@/lib/db/portal'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Award,
  Calendar as CalendarIcon,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Flame,
  Send,
  XCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { PortalPageHeader, PortalTabSkeleton, formatAcademyDate } from '@/components/portal/portal-ui'
import { cn } from '@/utilities/ui'

interface AttendanceRecord {
  id: string
  sessionDate: string
  status: 'present' | 'absent' | 'late' | 'excused'
  remarks?: string
  session?: {
    id: string
    topic?: string
    notes?: string
  }
  batch?: {
    id: string
    name?: string
  }
}

interface Stats {
  totalSessions: number
  presentCount: number
  lateCount: number
  absentCount: number
  excusedCount: number
  attendedCount: number
  attendanceRate: number
  currentStreak: number
}

const statusMeta: Record<
  AttendanceRecord['status'],
  { label: string; cell: string; dot: string; badge: string }
> = {
  present: {
    label: 'Present',
    cell: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-bold',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  },
  late: {
    label: 'Late',
    cell: 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300 font-bold',
    dot: 'bg-amber-500',
    badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
  },
  absent: {
    label: 'Absent',
    cell: 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300 font-bold',
    dot: 'bg-rose-500',
    badge: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25',
  },
  excused: {
    label: 'Excused',
    cell: 'bg-indigo-500/15 border-indigo-500/40 text-indigo-700 dark:text-indigo-300 font-bold',
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25',
  },
}

export function StudentAttendanceView({
  batches,
  today,
  leaveDates = [],
}: {
  batches: { id: string; name: string }[]
  today: string
  leaveDates?: string[]
}) {
  const router = useRouter()
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentMonth, setCurrentMonth] = useState(() => new Date())
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null)
  const [leaveModalOpen, setLeaveModalOpen] = useState(false)
  const [leaveDate, setLeaveDate] = useState('')
  const [leaveReason, setLeaveReason] = useState('')
  const [leaveBatch, setLeaveBatch] = useState(batches.length === 1 ? batches[0].id : '')
  const [leaveError, setLeaveError] = useState('')
  const [submittingLeave, setSubmittingLeave] = useState(false)
  const [leaveSuccess, setLeaveSuccess] = useState(false)

  const identity = usePortalDevice()
  const [cachedAt, setCachedAt] = useState<number>()
  const [loadFailed, setLoadFailed] = useState(false)
  const leaveValues = { batch: leaveBatch, date: leaveDate, reason: leaveReason }
  const leaveDraft = useDeviceDraft('leave-request', (value: typeof leaveValues) => {
    if (batches.some(batch => batch.id === value.batch)) setLeaveBatch(value.batch)
    setLeaveDate(value.date)
    setLeaveReason(value.reason)
  })

  useEffect(() => {
    const controller = new AbortController()
    type View = { records: AttendanceRecord[]; stats: Stats }
    const apply = (view: View, savedAt?: number) => {
      if (controller.signal.aborted) return
      setRecords(view.records)
      setStats(view.stats)
      setCachedAt(savedAt)
      setSelectedDateKey(view.records[0]?.sessionDate ? academyDate(new Date(view.records[0].sessionDate)) : null)
      setLoading(false)
    }
    async function load() {
      setLoadFailed(false)
      if (identity) {
        const snapshot = await readSnapshot<View>(identity, 'my-attendance').catch(() => undefined)
        if (snapshot) apply(snapshot.data, snapshot.savedAt)
      }
      try {
        const response = await fetch('/routes/attendance/my-attendance', { signal: controller.signal, headers: identity ? { 'X-Portal-Owner': identity.owner } : undefined })
        if (response.status === 401 || response.status === 403) {
          if (identity) void deletePortalEntry(identity, 'my-attendance').catch(() => {})
          if (!controller.signal.aborted) {
            setRecords([])
            setStats(null)
            setCachedAt(undefined)
          }
        }
        if (!response.ok) throw new Error('Attendance could not be refreshed.')
        const data: View = await response.json()
        apply(data)
        if (identity && !controller.signal.aborted) {
          const summary = { stats: data.stats, records: data.records.map(({ id, status, sessionDate, batch }) => ({ id, status, sessionDate, batch })) }
          void savePortalEntry(identity, 'my-attendance', 'snapshot', summary).catch(() => {})
        }
      } catch {
        if (!controller.signal.aborted) setLoadFailed(true)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void load()
    window.addEventListener('online', load)
    return () => { controller.abort(); window.removeEventListener('online', load) }
  }, [identity])

  const prevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
  }

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
  }

  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()
  const firstDayIndex = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const recordsByDate = new Map<string, AttendanceRecord>()
  for (const r of records) {
    if (r.sessionDate) {
      recordsByDate.set(academyDate(new Date(r.sessionDate)), r)
    }
  }
  const leaveSet = new Set(leaveDates)

  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmittingLeave(true)
    setLeaveError('')
    try {
      const response = await fetch('/api/attendance-leave-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batch: leaveBatch, date: leaveDate, reason: leaveReason }),
      })
      if (!response.ok) {
        if (response.status === 409) throw new Error('A request already exists for this batch and date. Check My leave requests.')
        const data = await response.json().catch(() => null)
        const error = data?.errors?.[0]
        const fieldError = error?.data?.errors?.[0]?.message
        if (typeof fieldError === 'string' && /unique|duplicate/i.test(fieldError)) {
          throw new Error('Check My leave requests. You can submit only one request per batch and date.')
        }
        throw new Error(
          typeof fieldError === 'string'
            ? fieldError
            : 'Could not save your request. Check your saved requests before trying again.',
        )
      }
      await leaveDraft.clear()
      setLeaveSuccess(true)
      setLeaveModalOpen(false)
      setLeaveDate('')
      setLeaveReason('')
      router.refresh()
    } catch (error) {
      setLeaveError(error instanceof TypeError ? 'Check your connection and review My leave requests before retrying.' : error instanceof Error ? error.message : 'Could not save your request.')
    } finally {
      setSubmittingLeave(false)
    }
  }

  const selectedRecord = selectedDateKey ? recordsByDate.get(selectedDateKey) : undefined
  const rate = stats?.attendanceRate ?? 100

  if (loading) {
    return <PortalTabSkeleton kpis={4} rows={3} />
  }

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="My Attendance"
        description="Track your batch attendance consistency, session topics, and planned leave notices."
        actions={
          <Dialog
            open={leaveModalOpen}
            onOpenChange={(open) => {
              if (submittingLeave) return
              setLeaveModalOpen(open)
              if (open) {
                setLeaveError('')
                setLeaveSuccess(false)
              }
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5 rounded-xl text-xs font-semibold">
                <CalendarPlus aria-hidden="true" className="size-4" />
                Request leave
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Request planned leave</DialogTitle>
                <DialogDescription>
                  Share the date and reason with the coaches assigned to your batch.
                </DialogDescription>
              </DialogHeader>
              {!batches.length ? (
                <p className="text-sm text-muted-foreground">
                  Join an active batch before requesting leave.
                </p>
              ) : (
                <form onSubmit={handleLeaveSubmit} className="space-y-4">
                  <DraftNotice status={leaveDraft.status} discard={() => {
                    setLeaveBatch(batches.length === 1 ? batches[0].id : '')
                    setLeaveDate('')
                    setLeaveReason('')
                    void leaveDraft.clear()
                  }} />
                  <div className="space-y-2">
                    <label htmlFor="leave-batch" className="text-sm font-medium">
                      Batch
                    </label>
                    <select
                      id="leave-batch"
                      className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                      value={leaveBatch}
                      onChange={event => { setLeaveBatch(event.target.value); leaveDraft.save({ ...leaveValues, batch: event.target.value }) }}
                      required
                    >
                      <option value="" disabled>
                        Choose your batch
                      </option>
                      {batches.map((batch) => (
                        <option key={batch.id} value={batch.id}>
                          {batch.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="leave-date" className="text-sm font-medium">
                      Leave date
                    </label>
                    <Input
                      id="leave-date"
                      type="date"
                      min={today}
                      value={leaveDate}
                      onChange={event => { setLeaveDate(event.target.value); leaveDraft.save({ ...leaveValues, date: event.target.value }) }}
                      className="rounded-xl"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="leave-reason" className="text-sm font-medium">
                      Reason for absence
                    </label>
                    <Textarea
                      id="leave-reason"
                      value={leaveReason}
                      maxLength={500}
                      rows={3}
                      placeholder="School exam, tournament travel, family event..."
                      onChange={event => { setLeaveReason(event.target.value); leaveDraft.save({ ...leaveValues, reason: event.target.value }) }}
                      className="rounded-xl"
                      required
                    />
                  </div>
                  {leaveError && (
                    <p role="alert" className="text-sm text-destructive">
                      {leaveError}
                    </p>
                  )}
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={submittingLeave}
                      onClick={() => setLeaveModalOpen(false)}
                      className="rounded-xl"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={submittingLeave || !leaveReason.trim()}
                      className="gap-1.5 rounded-xl"
                    >
                      <Send aria-hidden="true" className="size-3.5" />
                      {submittingLeave ? 'Saving…' : 'Submit request'}
                    </Button>
                  </div>
                </form>
              )}
            </DialogContent>
          </Dialog>
        }
      />

      {(cachedAt !== undefined || loadFailed) && (
        <p role="status" className="text-sm text-muted-foreground">
          {cachedAt ? `Last updated ${new Date(cachedAt).toLocaleString()}` : 'Attendance could not be refreshed. Reconnect to try again.'}
        </p>
      )}
      {leaveSuccess && (
        <p
          role="status"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300"
        >
          Leave request saved.
        </p>
      )}

      {/* KPI Summary */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="rounded-2xl border-border/80 bg-card shadow-xs">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Attendance Rate</p>
                <h2 className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
                  {stats?.totalSessions ? `${rate}%` : '—'}
                </h2>
              </div>
              <div
                className={cn(
                  'rounded-xl p-2.5',
                  rate >= 85
                    ? 'bg-emerald-500/10 text-emerald-500'
                    : rate >= 75
                      ? 'bg-amber-500/10 text-amber-500'
                      : 'bg-rose-500/10 text-rose-500',
                )}
              >
                <Award aria-hidden="true" className="size-5" />
              </div>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-500',
                  rate >= 85 ? 'bg-emerald-500' : rate >= 75 ? 'bg-amber-500' : 'bg-rose-500',
                )}
                style={{ width: stats?.totalSessions ? `${rate}%` : '0%' }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/80 bg-card shadow-xs">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Classes Attended</p>
                <h2 className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
                  {stats?.attendedCount ?? 0}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">
                    / {stats?.totalSessions ?? 0}
                  </span>
                </h2>
              </div>
              <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                <CheckCircle2 aria-hidden="true" className="size-5" />
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {stats?.presentCount ?? 0} on time · {stats?.lateCount ?? 0} late
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/80 bg-card shadow-xs">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Current Streak</p>
                <h2 className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
                  {stats?.currentStreak ?? 0}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">{stats?.currentStreak === 1 ? 'class' : 'classes'}</span>
                </h2>
              </div>
              <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-500">
                <Flame aria-hidden="true" className="size-5" />
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {(stats?.currentStreak ?? 0) >= 5
                ? 'Outstanding consistency!'
                : 'Keep attending to build your streak'}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/80 bg-card shadow-xs">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Absences</p>
                <h2 className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
                  {stats?.absentCount ?? 0}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">missed</span>
                </h2>
              </div>
              <div className="rounded-xl bg-rose-500/10 p-2.5 text-rose-500">
                <XCircle aria-hidden="true" className="size-5" />
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {stats?.excusedCount ?? 0} excused {stats?.excusedCount === 1 ? 'absence' : 'absences'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Interactive Calendar + Recent Sessions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card className="h-full rounded-2xl border-border/80 bg-card shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg font-bold">
                    <CalendarIcon aria-hidden="true" className="size-5 text-primary" />
                    Monthly Attendance
                  </CardTitle>
                  <CardDescription>
                    Click any highlighted date to inspect session topic and coach remarks.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={prevMonth}
                    aria-label="Previous month"
                    className="size-8 rounded-lg"
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                  </Button>
                  <span className="min-w-[116px] text-center text-xs font-semibold">
                    {monthNames[month]} {year}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={nextMonth}
                    aria-label="Next month"
                    className="size-8 rounded-lg"
                  >
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
                <div>Sun</div>
                <div>Mon</div>
                <div>Tue</div>
                <div>Wed</div>
                <div>Thu</div>
                <div>Fri</div>
                <div>Sat</div>
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: firstDayIndex }).map((_, i) => (
                  <div key={`empty-${i}`} className="aspect-square" />
                ))}

                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1
                  const dayStr = day < 10 ? `0${day}` : `${day}`
                  const monthStr = month + 1 < 10 ? `0${month + 1}` : `${month + 1}`
                  const dateKey = `${year}-${monthStr}-${dayStr}`
                  const record = recordsByDate.get(dateKey)
                  const isToday = dateKey === today
                  const isSelected = dateKey === selectedDateKey
                  const hasLeave = leaveSet.has(dateKey)
                  const meta = record ? statusMeta[record.status] : null

                  return (
                    <button
                      key={dateKey}
                      type="button"
                      onClick={() => setSelectedDateKey(dateKey)}
                      aria-pressed={isSelected}
                      className={cn(
                        'relative flex aspect-square flex-col items-center justify-center rounded-xl border text-xs transition-all',
                        meta
                          ? meta.cell
                          : 'border-transparent bg-muted/25 text-muted-foreground hover:bg-muted/50',
                        isToday && 'ring-2 ring-primary/60 ring-offset-1 ring-offset-card',
                        isSelected && 'scale-[1.03] border-foreground/50 shadow-xs',
                      )}
                    >
                      <span>{day}</span>
                      {meta ? (
                        <span className={cn('mt-1 size-1.5 rounded-full', meta.dot)} />
                      ) : hasLeave ? (
                        <span
                          title="Leave requested"
                          className="mt-1 size-1.5 rounded-full bg-indigo-400"
                        />
                      ) : null}
                    </button>
                  )
                })}
              </div>

              {/* Selected Date Detail */}
              {selectedDateKey && (
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {formatAcademyDate(`${selectedDateKey}T12:00:00+05:30`, { dateStyle: 'full' })}
                    </span>
                    {selectedRecord ? (
                      <Badge
                        variant="outline"
                        className={cn('text-xs', statusMeta[selectedRecord.status].badge)}
                      >
                        {statusMeta[selectedRecord.status].label}
                      </Badge>
                    ) : leaveSet.has(selectedDateKey) ? (
                      <Badge variant="outline" className="border-indigo-500/30 bg-indigo-500/10 text-xs text-indigo-500">
                        Leave requested
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">No session logged</span>
                    )}
                  </div>
                  {selectedRecord?.session?.topic && (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">Topic:</span>{' '}
                      {selectedRecord.session.topic}
                    </p>
                  )}
                  {selectedRecord?.remarks && (
                    <p className="mt-2 rounded-lg bg-primary/5 p-2 text-xs italic text-primary">
                      &ldquo;{selectedRecord.remarks}&rdquo;
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-4 border-t border-border/50 pt-3 text-xs text-muted-foreground">
                {(['present', 'late', 'absent', 'excused'] as const).map((key) => (
                  <div key={key} className="flex items-center gap-1.5">
                    <span className={cn('size-2.5 rounded-full', statusMeta[key].dot)} />
                    <span>{statusMeta[key].label}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Session History */}
        <div className="lg:col-span-5">
          <Card className="flex h-full flex-col rounded-2xl border-border/80 bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg font-bold">
                <FileText aria-hidden="true" className="size-5 text-primary" />
                Recent Sessions
              </CardTitle>
              <CardDescription>Detailed session topics and coach feedback notes.</CardDescription>
            </CardHeader>

            <CardContent className="max-h-[460px] flex-1 space-y-3 overflow-y-auto pr-2">
              {records.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No attendance records logged yet.
                </div>
              ) : (
                records.slice(0, 15).map((rec) => {
                  const dateStr = rec.sessionDate
                    ? formatAcademyDate(rec.sessionDate, { dateStyle: 'medium' })
                    : 'Class Session'
                  const meta = statusMeta[rec.status]

                  return (
                    <div
                      key={rec.id}
                      className="space-y-2 rounded-xl border border-border/60 bg-background/60 p-3.5 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">{dateStr}</span>
                        <Badge variant="outline" className={cn('text-xs capitalize', meta.badge)}>
                          {meta.label}
                        </Badge>
                      </div>

                      {rec.session?.topic && (
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">Topic:</span>{' '}
                          {rec.session.topic}
                        </p>
                      )}

                      {rec.remarks && (
                        <p className="rounded-lg bg-primary/5 p-2 text-xs italic text-primary">
                          &ldquo;{rec.remarks}&rdquo;
                        </p>
                      )}
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
