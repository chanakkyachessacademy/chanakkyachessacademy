'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Check,
  CheckCircle2,
  AlertCircle,
  Clock,
  XCircle,
  Search,
  Calendar,
  Users,
  BookOpen,
  Save,
  Loader2,
  UserCheck,
  Wifi,
  WifiOff,
  RefreshCw,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { usePortalDevice } from '@/components/auth/portal-device'
import { deletePortalEntry, listPortalEntries, readSnapshot, savePortalEntry } from '@/lib/db/portal'
import { attendanceKey, pendingAttendance, queueAttendance, syncAttendance } from '@/lib/db/attendance'
import { academyDate } from '@/lib/academy/calendar'

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'

interface StudentRecord {
  summary?: string
  studentId: string
  name: string
  email?: string
  attendance?: {attended:number; total:number}
  status: AttendanceStatus
  remarks: string
}

interface Batch {
  id: string
  name: string
  level: string
  timing?: string
  scheduleDays?: string[]
  startsAtLocal?: string
  students?: Array<{
    id: string
    name?: string
    summary?: string
    email?: string
    attendance?: {attended:number; total:number}
  }>
}

interface LeaveAlert {
  studentId: string
  batchId: string
  date: string
  reason: string
}

export function CoachAttendanceSheet({
  initialBatchId,
  leaveAlerts = [],
}: {
  initialBatchId?: string
  leaveAlerts?: LeaveAlert[]
} = {}) {
  const identity = usePortalDevice()
  const [baseVersion, setBaseVersion] = useState<string | null>(null)
  const [queueAvailable, setQueueAvailable] = useState(true)
  const [storageUnavailable, setStorageUnavailable] = useState(false)
  const [reloading, setReloading] = useState(0)
  const [needsReview, setNeedsReview] = useState(false)
  const [batches, setBatches] = useState<Batch[]>([])
  const [selectedBatchId, setSelectedBatchId] = useState<string>(initialBatchId || '')
  const [sessionDate, setSessionDate] = useState<string>(
    academyDate(new Date())
  )
  const [topic, setTopic] = useState<string>('')
  const [notes, setNotes] = useState<string>('')
  const [records, setRecords] = useState<StudentRecord[]>([])
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [loadingBatches, setLoadingBatches] = useState<boolean>(true)
  const [loadingSession, setLoadingSession] = useState<boolean>(false)
  const [saving, setSaving] = useState<boolean>(false)
  const [syncing, setSyncing] = useState<boolean>(false)
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0)
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const activeKey = useRef('')
  activeKey.current = attendanceKey(selectedBatchId, sessionDate)
  const dirty = useRef(false)
  const [edited, setEdited] = useState(false)
  const changeDraft = (value: boolean) => {
    dirty.current = value
    setEdited(value)
    if (value) setFeedback(null)
  }

  const handleSyncNow = useCallback(async (manual = false) => {
    if (!identity || !navigator.onLine) return
    setSyncing(true)
    try {
      const result = await syncAttendance(identity, manual)
      setPendingSyncCount(result.pending)
      if (result.blockedKeys.includes(activeKey.current)) setNeedsReview(true)
      if (!dirty.current && result.syncedKeys.includes(activeKey.current)) setReloading(value => value + 1)
      if (result.issue) setFeedback({ type: 'error', message: result.issue })
      else if (result.synced) setFeedback({ type: 'success', message: 'Attendance saved & synced to cloud.' })
    } catch {
      setStorageUnavailable(true)
    } finally {
      setSyncing(false)
    }
  }, [identity])

  useEffect(() => {
    if (!identity) return
    let active = true
    void listPortalEntries(identity, 'attendance').count().then(count => {
      if (active) setPendingSyncCount(count)
    }).catch(() => { if (active) setStorageUnavailable(true) })
    void handleSyncNow()
    const online = () => { setIsOnline(true); void handleSyncNow() }
    const offline = () => setIsOnline(false)
    const retry = window.setInterval(() => { void handleSyncNow() }, 15000)
    window.addEventListener('online', online)
    window.addEventListener('offline', offline)
    return () => {
      active = false
      window.clearInterval(retry)
      window.removeEventListener('online', online)
      window.removeEventListener('offline', offline)
    }
  }, [identity, handleSyncNow])

  useEffect(() => {
    const controller = new AbortController()
    const show = (available: Batch[]) => {
      if (controller.signal.aborted) return
      setBatches(available)
      setSelectedBatchId(previous => available.some(batch => batch.id === previous) ? previous : available[0]?.id || '')
      setLoadingBatches(false)
    }
    async function load() {
      if (identity) {
        const cached = await readSnapshot<Batch[]>(identity, 'attendance-rosters').catch(() => undefined)
        // A newly linked batch may not be in the device snapshot yet.
        if (cached && (!initialBatchId || cached.data.some(batch => batch.id === initialBatchId))) {
          show(cached.data)
        }
      }
      try {
        const response = await fetch('/routes/attendance/batches', { signal: controller.signal, headers: identity ? { 'X-Portal-Owner': identity.owner } : undefined })
        if (response.status === 401 || response.status === 403) {
          show([])
          if (identity) void deletePortalEntry(identity, 'attendance-rosters').catch(() => {})
        }
        if (!response.ok) return
        const { batches: fresh, queueAvailable }: { batches: Batch[]; queueAvailable: boolean } = await response.json()
        if (!controller.signal.aborted) setQueueAvailable(queueAvailable)
        show(fresh)
        if (identity && !controller.signal.aborted) {
          const minimal = fresh.map(({ id, name, level, timing, scheduleDays, startsAtLocal, students }) => ({
            id, name, level, timing, scheduleDays, startsAtLocal,
            students: students?.map(student => ({ id: student.id, name: student.name || 'Student' })),
          }))
          void savePortalEntry(identity, 'attendance-rosters', 'snapshot', minimal).catch(() => {})
        }
      } catch {
        // The last authorized roster stays visible during a connection failure.
      } finally {
        if (!controller.signal.aborted) setLoadingBatches(false)
      }
    }
    void load()
    const refreshRoster = () => { if (!dirty.current) void load() }
    window.addEventListener('online', refreshRoster)
    return () => { controller.abort(); window.removeEventListener('online', refreshRoster) }
  }, [identity, initialBatchId])

  useEffect(() => {
    const currentBatch = batches.find(batch => batch.id === selectedBatchId)
    if (!currentBatch) { setRecords([]); return }
    const controller = new AbortController()
    const apply = (values: Array<{ studentId: string; status: AttendanceStatus; remarks?: string }>, version: string | null, topic = '', notes = '') => {
      if (controller.signal.aborted) return
      const marked = new Map(values.map(record => [record.studentId, record]))
      setBaseVersion(version)
      setTopic(topic)
      setNotes(notes)
      setRecords((currentBatch.students ?? []).map(student => ({
        studentId: student.id, summary: student.summary, name: student.name || student.email?.split('@')[0] || 'Student',
        email: student.email, attendance: student.attendance, status: marked.get(student.id)?.status ?? 'present',
        remarks: marked.get(student.id)?.remarks ?? '',
      })))
    }
    async function load() {
      setLoadingSession(true)
      changeDraft(false)
      setNeedsReview(false)
      const key = attendanceKey(selectedBatchId, sessionDate)
      const pending = identity ? await pendingAttendance(identity, selectedBatchId, sessionDate).catch(() => undefined) : undefined
      if (controller.signal.aborted) return
      if (pending) {
        apply(pending.data.records, pending.data.expectedVersion, pending.data.topic, pending.data.notes)
        setNeedsReview(Boolean(pending.data.paused))
        setLoadingSession(false)
        return
      }
      type SessionView = {
        records: Array<{ studentId: string; status: AttendanceStatus; remarks?: string }>
        version: string | null
        topic?: string
        notes?: string
      }
      const snapshot = identity ? await readSnapshot<SessionView>(identity, `session-view:${key}`).catch(() => undefined) : undefined
      if (snapshot) apply(snapshot.data.records, snapshot.data.version, snapshot.data.topic, snapshot.data.notes)
      else apply([], null)
      if (!navigator.onLine) {
        if (!controller.signal.aborted) setLoadingSession(false)
        return
      }
      try {
        const response = await fetch(`/routes/attendance/session?${new URLSearchParams({ batchId: selectedBatchId, date: sessionDate })}`, { signal: controller.signal, headers: identity ? { 'X-Portal-Owner': identity.owner } : undefined })
        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            if (!controller.signal.aborted) setRecords([])
            if (identity) void deletePortalEntry(identity, `session-view:${key}`).catch(() => {})
          }
          return
        }
        const data = await response.json()
        if (controller.signal.aborted) return
        const values: SessionView = {
          version: data.version, topic: data.session?.topic, notes: data.session?.notes,
          records: data.records.map((record: { student: string; status: AttendanceStatus; remarks?: string }) =>
            ({ studentId: record.student, status: record.status, remarks: record.remarks })),
        }
        apply(values.records, values.version, values.topic, values.notes)
        if (identity) void savePortalEntry(identity, `session-view:${key}`, 'snapshot', values).catch(() => {})
      } catch {
        // Offline marks use the cached version or request a conflict check for a new session.
      } finally {
        if (!controller.signal.aborted) setLoadingSession(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [selectedBatchId, sessionDate, batches, identity, reloading])

  // Bulk status update
  const setAllStatus = (newStatus: AttendanceStatus) => {
    changeDraft(true)
    setRecords((prev) =>
      prev.map((rec) => ({
        ...rec,
        status: newStatus,
      }))
    )
  }

  // Individual student update
  const updateStudentStatus = (studentId: string, status: AttendanceStatus) => {
    changeDraft(true)
    setRecords((prev) =>
      prev.map((rec) => (rec.studentId === studentId ? { ...rec, status } : rec))
    )
  }

  const updateStudentRemarks = (studentId: string, remarks: string) => {
    changeDraft(true)
    setRecords((prev) =>
      prev.map((rec) => (rec.studentId === studentId ? { ...rec, remarks } : rec))
    )
  }

  const handleSave = async () => {
    if (!selectedBatchId || !sessionDate || !records.length || !identity) return
    setSaving(true)
    changeDraft(false)
    setFeedback(null)
    const data = {
      batchId: selectedBatchId, sessionDate, topic, notes,
      records: records.map(({ studentId, status, remarks }) => ({ studentId, status, remarks })),
    }
    try {
      if (queueAvailable && !storageUnavailable) {
        try {
          await queueAttendance(identity, data, baseVersion)
          setPendingSyncCount(await listPortalEntries(identity, 'attendance').count())
        } catch {
          setStorageUnavailable(true)
          if (!navigator.onLine) throw new Error('Device storage is unavailable. Reconnect to save this attendance.')
          await saveOnline()
          return
        }
        setFeedback({ type: 'success', message: 'Saved on this device. Pending sync.' })
        if (navigator.onLine) void handleSyncNow()
      } else {
        await saveOnline()
      }
    } catch (error) {
      changeDraft(true)
      setFeedback({ type: 'error', message: error instanceof TypeError ? 'Connection lost. Your marks are still here. Reconnect and save again.' : error instanceof Error ? error.message : 'Attendance could not be saved.' })
    } finally {
      setSaving(false)
    }

    async function saveOnline() {
      const response = await fetch('/routes/attendance/mark-batch', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, owner: identity?.owner, expectedVersion: baseVersion }),
      })
      if (response.status === 409) setNeedsReview(true)
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Attendance could not be saved online.')
      setFeedback({ type: 'success', message: 'Attendance saved & synced to cloud.' })
      setReloading(value => value + 1)
    }
  }

  // Filtered list
  const filteredRecords = records.filter(
    (r) =>
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      !!r.email?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  async function reviewLatest() {
    if (!identity || !navigator.onLine) return
    const current = queueAvailable && !storageUnavailable
      ? await pendingAttendance(identity, selectedBatchId, sessionDate)
      : undefined
    const response = await fetch(`/routes/attendance/session?${new URLSearchParams({ batchId: selectedBatchId, date: sessionDate })}`, { headers: { 'X-Portal-Owner': identity.owner } })
    if (!response.ok) {
      setFeedback({ type: 'error', message: 'The latest session is unavailable to this account.' })
      return
    }
    const latest = await response.json()
    const prior = new Map(records.map(row => [row.studentId, row.status]))
    const server = latest.records.map((row: { student: string; status: AttendanceStatus }) =>
      `${records.find(record => record.studentId === row.student)?.name ?? 'Student'}: ${row.status} (your mark: ${prior.get(row.student) ?? 'none'})`).join('\n')
    if (!window.confirm(`Review the latest attendance before reapplying your marks.\n\n${server || 'No server marks for this session.'}\n\nKeep editing your marks against this version?`)) return
    if (current) await deletePortalEntry(identity, attendanceKey(selectedBatchId, sessionDate))
    setBaseVersion(latest.version)
    setNeedsReview(false)
    if (current) setPendingSyncCount(await listPortalEntries(identity, 'attendance').count())
    changeDraft(true)
    setFeedback({ type: 'success', message: 'Review the marks and save again when ready.' })
  }

  // Counts
  const totalCount = records.length
  const presentCount = records.filter((r) => r.status === 'present').length
  const lateCount = records.filter((r) => r.status === 'late').length
  const absentCount = records.filter((r) => r.status === 'absent').length
  const excusedCount = records.filter((r) => r.status === 'excused').length
  const attendedRate = totalCount > 0 ? Math.round(((presentCount + lateCount) / totalCount) * 100) : 0

  const selectedDay = new Date(sessionDate + 'T00:00:00Z')
  const monday = selectedDay.getTime() - ((selectedDay.getUTCDay() + 6) % 7) * 86400000
  const [saved, setSaved] = useState<string[] | null>(null)
  const dateAt = (offset: number) => new Date(monday + offset * 86400000).toISOString().slice(0, 10)
  useEffect(() => {
    if (!Number.isFinite(monday)) return
    const controller = new AbortController()
    setSaved(null)
    void fetch('/routes/attendance/session?week=' + new Date(monday).toISOString().slice(0,10), {
      signal: controller.signal, headers: identity ? { 'X-Portal-Owner': identity.owner } : undefined,
    }).then(async response => {
      if (!response.ok) return
      const data = await response.json()
      if (Array.isArray(data) && !controller.signal.aborted) setSaved(data)
    }).catch(() => {})
    return () => controller.abort()
  }, [monday, reloading, identity, pendingSyncCount])
  const schedule = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((day,i) => ({
    day, offset: i, date: dateAt(i), slots: batches.filter(b => b.scheduleDays?.includes(day.toLowerCase()))
      .sort((a,b) => (a.startsAtLocal || '').localeCompare(b.startsAtLocal || '')),
  })).filter(row => row.slots.length)
  function chooseSlot(date: string, id: string) {
    if (date === sessionDate && id === selectedBatchId) return
    if (dirty.current && !window.confirm('Discard unsaved attendance changes?')) return
    setFeedback(null)
    setSearchQuery('')
    setSelectedBatchId(id)
    setSessionDate(date)
  }
  const activeBatch = batches.find((b) => b.id === selectedBatchId)

  return (
    <div className="space-y-8">
      {storageUnavailable && <p role="status" className="text-sm text-muted-foreground">Device storage is unavailable. Save online.</p>}
      {!queueAvailable && <p role="status" className="text-sm text-muted-foreground">Attendance saves require a connection on this academy server.</p>}
      {needsReview && <Button type="button" variant="outline" disabled={!isOnline} onClick={() => {
        void reviewLatest().catch(() => setFeedback({ type: 'error', message: 'Could not refresh attendance. Check your connection and try again.' }))
      }}>Review latest attendance</Button>}
      {schedule.length > 0 && <section aria-label="Weekly attendance" className="rounded-2xl border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Weekly attendance</h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={saving || syncing} onClick={() => chooseSlot(dateAt(schedule[0].offset - 7), schedule[0].slots[0].id)}>Previous week</Button>
            <Button variant="outline" size="sm" disabled={saving || syncing} onClick={() => chooseSlot(dateAt(schedule[0].offset + 7), schedule[0].slots[0].id)}>Next week</Button>
          </div>
        </div>
        {schedule.map(({day,date,slots}) => <div key={day} className="flex flex-wrap items-center gap-2 border-t pt-3">
          <div className="w-44 text-sm"><strong>{day} · {new Date(date).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'})}</strong>
            <p className="text-muted-foreground">{saved ? slots.filter(b => saved.includes(b.id+':'+date)).length + ' of ' + slots.length + ' saved' : 'Status unavailable'}</p>
          </div>
          {slots.map(b => {
            const selected = b.id === selectedBatchId && date === sessionDate
            const done = saved?.includes(b.id+':'+date)
            return <button key={b.id} type="button" aria-pressed={selected} disabled={saving || syncing}
              onClick={() => chooseSlot(date,b.id)} className={'flex min-h-14 flex-col rounded-lg border px-3 py-2 text-left text-sm ' +
                (selected ? 'border-primary bg-primary text-primary-foreground' : done ? 'border-emerald-600/50 bg-emerald-500/10' : 'hover:bg-muted')}>
              <strong>{b.name}</strong><span className="text-xs">{b.timing}{done && ' · Saved'}</span>
            </button>
          })}
        </div>)}
      </section>}
      {/* Top Controls Card */}
      <Card className="border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="text-2xl font-bold flex items-center gap-2">
                <UserCheck className="w-6 h-6 text-primary" />
                Coach Attendance Workspace
              </CardTitle>
              <CardDescription>
                Check each name before saving. A leave request does not change a mark.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {/* Dexie Local-First Sync Status Pill */}
              {pendingSyncCount === 0 && (edited || !baseVersion) ? (
                <Badge variant="outline">{saving ? 'Saving…' : edited ? 'Unsaved changes' : loadingSession ? 'Loading…' : 'New session'}</Badge>
              ) : pendingSyncCount > 0 ? (
                <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 px-3 py-1 rounded-full text-xs font-semibold">
                  {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5 text-rose-500" />}
                  <span>{pendingSyncCount} waiting to sync</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => { void handleSyncNow(true) }}
                    disabled={syncing || !isOnline}
                    className="h-6 px-2 text-xs ml-1 hover:bg-amber-500/20"
                  >
                    {syncing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                    Sync Now
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 px-3 py-1 rounded-full text-xs font-semibold">
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>{saving ? 'Saving…' : 'Attendance synced'}</span>
                </div>
              )}

              {activeBatch && (
                <Badge variant="outline" className="capitalize px-3 py-1">
                  {activeBatch.level} Level • {activeBatch.timing || 'Regular Batch'}
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Batch Selector */}
            <div className="space-y-2">
              <label htmlFor="attendance-batch" className="text-sm font-medium flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                Select Batch
              </label>
              {loadingBatches ? (
                <div className="h-10 bg-muted/50 rounded-md animate-pulse" />
              ) : batches.length === 0 ? (
                <div className="text-sm text-muted-foreground p-2 border rounded-md">
                  No active batches configured in CMS yet.
                </div>
              ) : (
                <select
                  id="attendance-batch" value={selectedBatchId}
                  disabled={saving || syncing}
                  onChange={(e) => {
                    if (!dirty.current || window.confirm('Discard unsaved attendance changes and switch batches?')) { setFeedback(null); setSearchQuery(''); setSelectedBatchId(e.target.value) }
                  }}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.students?.length ?? 0} students)
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Session Date */}
            <div className="space-y-2">
              <label htmlFor="attendance-date" className="text-sm font-medium flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                Session Date
              </label>
              <Input
                type="date"
                id="attendance-date" value={sessionDate}
                required disabled={saving || syncing}
                onChange={(e) => {
                  if (e.target.value && (!dirty.current || window.confirm('Discard unsaved attendance changes and change the date?'))) { setFeedback(null); setSearchQuery(''); setSessionDate(e.target.value) }
                }}
                className="h-10"
              />
            </div>
          </div>

          {activeBatch?.scheduleDays?.length && !activeBatch.scheduleDays.includes(selectedDay.toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'}).toLowerCase()) ? (
            <p role="status" className="rounded-lg bg-amber-500/10 p-3 text-sm">This date is outside the batch schedule. Choose a class above or continue for a make-up lesson.</p>
          ) : null}
          {/* Session Topic & Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="space-y-2">
              <label htmlFor="attendance-topic" className="text-sm font-medium flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary" />
                Session Topic (Optional)
              </label>
              <Input
                placeholder="e.g. Endgames: Rook + Pawn vs Rook"
                disabled={loadingSession || saving} id="attendance-topic" value={topic}
                onChange={e => { changeDraft(true); setTopic(e.target.value) }}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="attendance-notes" className="text-sm font-medium">Coach Notes (Optional)</label>
              <Input
                placeholder="e.g. Practice tournament round 3 analysis"
                disabled={loadingSession || saving} id="attendance-notes" value={notes}
                onChange={e => { changeDraft(true); setNotes(e.target.value) }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Real-time Attendance Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-card border rounded-xl p-3 text-center shadow-xs">
          <span className="text-xs text-muted-foreground">Enrolled</span>
          <p className="text-2xl font-bold">{totalCount}</p>
        </div>
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-center">
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Present</span>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{presentCount}</p>
        </div>
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-center">
          <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">Late</span>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{lateCount}</p>
        </div>
        <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 text-center">
          <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">Absent</span>
          <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">{absentCount}</p>
        </div>
        <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-3 text-center text-indigo-700 dark:text-indigo-300">
          <span className="text-xs font-medium">Excused</span>
          <p className="text-2xl font-bold">{excusedCount}</p>
        </div>
        <div className="bg-card border rounded-xl p-3 text-center">
          <span className="text-xs text-muted-foreground">Attendance</span>
          <p className="text-2xl font-bold text-primary">{attendedRate}%</p>
        </div>
      </div>

      {/* Roster & Quick Mark Controls */}
      <Card className="border border-border/60 bg-card">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loadingSession || saving || Boolean(searchQuery)}
                onClick={() => setAllStatus('present')}
                className="text-xs font-medium text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10"
              >
                <Check className="w-3.5 h-3.5 mr-1" /> Mark All Present
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loadingSession || saving || Boolean(searchQuery)}
                onClick={() => setAllStatus('absent')}
                className="text-xs font-medium text-rose-600 border-rose-500/30 hover:bg-rose-500/10"
              >
                <XCircle className="w-3.5 h-3.5 mr-1" /> Mark All Absent
              </Button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search student..."
                aria-label="Search attendance roster"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {loadingSession ? (
            <div className="py-12 flex flex-col items-center justify-center text-muted-foreground gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <span>Loading student roster...</span>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              {records.length === 0
                ? 'No students enrolled in this batch yet. You can enroll students in the Admin Panel.'
                : 'No students matching search query.'}
            </div>
          ) : (
            <fieldset disabled={saving} className="min-w-0 divide-y divide-border/40">
              {filteredRecords.map((student) => {
                const matchingLeave = leaveAlerts.find(
                  (a) =>
                    a.studentId === student.studentId &&
                    a.batchId === selectedBatchId &&
                    a.date === sessionDate,
                )
                return (
                <div
                  key={student.studentId}
                  role="group"
                  aria-label={student.name}
                  className="py-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3 transition-colors hover:bg-muted/20 px-2 rounded-lg"
                >
                  <div className="flex items-center gap-3 min-w-[200px]">
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                      {student.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-semibold text-sm leading-tight">{student.name}</p>
                        {student.summary && (
                          <p className="text-xs text-muted-foreground wrap-anywhere">{student.summary}</p>
                        )}
                        {matchingLeave && (
                          <Badge
                            variant="outline"
                            title={matchingLeave.reason}
                            className="border-indigo-500/30 bg-indigo-500/10 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400"
                          >
                            Leave requested
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate max-w-[180px]">
                        {student.email}
                      </p>
                      {student.attendance && <p className="text-xs text-muted-foreground">Past attendance: {student.attendance.attended}/{student.attendance.total}</p>}
                    </div>
                  </div>

                  {/* Fast Tap Status Segmented Buttons */}
                  <div className="grid grid-cols-2 sm:flex items-center gap-1.5 shrink-0 flex-wrap [&>button]:justify-center [&>button]:min-h-11">
                    <button
                      type="button"
                      aria-pressed={student.status === 'present'}
                      onClick={() => updateStudentStatus(student.studentId, 'present')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1 ${
                        student.status === 'present'
                          ? 'bg-emerald-500 text-white shadow-xs'
                          : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
                      }`}
                    >
                      <Check className="w-3 h-3" /> Present
                    </button>

                    <button
                      type="button"
                      aria-pressed={student.status === 'late'}
                      onClick={() => updateStudentStatus(student.studentId, 'late')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1 ${
                        student.status === 'late'
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20'
                      }`}
                    >
                      <Clock className="w-3 h-3" /> Late
                    </button>

                    <button
                      type="button"
                      aria-pressed={student.status === 'absent'}
                      onClick={() => updateStudentStatus(student.studentId, 'absent')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1 ${
                        student.status === 'absent'
                          ? 'bg-rose-500 text-white shadow-xs'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20'
                      }`}
                    >
                      <XCircle className="w-3 h-3" /> Absent
                    </button>

                    <button
                      type="button"
                      aria-pressed={student.status === 'excused'}
                      onClick={() => updateStudentStatus(student.studentId, 'excused')}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1 ${
                        student.status === 'excused'
                          ? 'bg-indigo-500 text-white shadow-xs'
                          : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20'
                      }`}
                    >
                      Excused
                    </button>
                  </div>

                  {/* Student Remarks */}
                  <div className="w-full xl:w-48 shrink-0">
                    <Input
                      placeholder="Add note..."
                      aria-label={`Note for ${student.name}`}
                      value={student.remarks}
                      onChange={(e) => updateStudentRemarks(student.studentId, e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>
                )
              })}
            </fieldset>
          )}

          {/* Keep save feedback visible alongside the action on long rosters. */}
          <div className="sticky bottom-14 md:bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-card/95 p-3 backdrop-blur-md shadow-md">
          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`basis-full p-3 rounded-lg text-sm flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

            <div className="text-xs text-muted-foreground">
              <strong className="font-mono text-foreground">{presentCount + lateCount}/{totalCount}</strong> attended ·{' '}
              <span className="font-mono">{attendedRate}%</span> rate
            </div>
            <Button
              onClick={handleSave}
              disabled={loadingSession || saving || syncing || records.length === 0 || needsReview}
              className="gap-2 rounded-xl px-5"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save &amp; Finalize Attendance
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
