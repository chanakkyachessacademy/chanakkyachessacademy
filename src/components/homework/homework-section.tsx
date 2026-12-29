'use client'

import Link from 'next/link'
import { useMemo, useRef, useState, useTransition, type FormEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import {
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Plus,
  Puzzle,
} from 'lucide-react'
import type { Homework } from '@/payload-types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { DraftNotice, useDeviceDraft } from '@/components/auth/device-draft'
import { academyTimeZone } from '@/lib/student-learning'
import { validateFen } from '@/lib/chess/fen-utils'
import { PuzzleBuilder, PuzzleRun, completed } from './puzzle-set'
import { Recipients, Solution, Attempt } from './puzzle-tools'
import { Diagram } from './diagram'
import { HomeworkPuzzleBoard } from './homework-puzzle-board'
import { cn } from '@/utilities/ui'

const sampleFen = '6k1/5ppp/8/8/8/8/8/4R1K1 w - - 0 1'

const statusMeta: Record<Homework['status'], { label: string; className: string }> = {
  assigned: {
    label: 'Assigned',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  submitted: {
    label: 'Submitted',
    className: 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400',
  },
  'needs-revision': {
    label: 'Needs revision',
    className: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
  },
  reviewed: {
    label: 'Reviewed',
    className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
}

function HomeworkForm({
  children,
  onSuccess,
  draftKey,
  version,
  restoreFields,
}: {
  children: (busy: boolean) => ReactNode
  onSuccess?: (result: { sent: number; skipped: number }) => void
  draftKey: string
  version?: string
  restoreFields?: (fields: Record<string, string>) => void
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  const fields = ['dueDate', 'title', 'fen', 'instructions', 'submission', 'feedback']
  const draft = useDeviceDraft<Record<string, string>>(
    draftKey,
    (values) => {
      restoreFields?.(values)
      for (const [name, value] of Object.entries(values)) {
        const input = formRef.current?.elements.namedItem(name)
        if (
          input instanceof HTMLInputElement ||
          input instanceof HTMLTextAreaElement ||
          input instanceof HTMLSelectElement
        )
          input.value = value
      }
    },
    version,
  )

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form, (event.nativeEvent as SubmitEvent).submitter)
    if (version) data.set('expectedVersion', version)
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/routes/homework', { method: 'POST', body: data })
      if (!response.ok) {
        const result = await response.json()
        setError(result.error || 'Unable to save homework.')
        return
      }
      await draft.clear()
      form.reset()
      if (onSuccess) onSuccess(await response.json())
      router.refresh()
    } catch {
      setError('Unable to save homework. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      onChange={(event) => {
        const data = new FormData(event.currentTarget)
        draft.save(
          Object.fromEntries(
            fields.filter((name) => data.has(name)).map((name) => [name, String(data.get(name))]),
          ),
        )
      }}
      className="space-y-3"
    >
      {children(busy)}
      <DraftNotice
        status={draft.status}
        restore={draft.restoreChanged}
        discard={() => {
          formRef.current?.reset()
          restoreFields?.({})
          void draft.clear()
        }}
      />
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </form>
  )
}

export function HomeworkSection({
  items,
  students,
  now,
  defaultFilter,
  coachId,
  preselectedStudentId,
  preselectedGroup,
}: {
  items: Homework[] | null
  coachId?: string
  students?: { id: string; name: string; groups?: string[]; batches?: string[] }[]
  now: number
  defaultFilter?: 'pending' | 'all' | 'reviewed'
  preselectedStudentId?: string
  preselectedGroup?: string
}) {
  const isCoach = Boolean(students)
  const router = useRouter()
  const [progress, updateProgress] = useState<
    Record<string, NonNullable<Homework['puzzleAnswers']>>
  >({})
  const [refreshing, startRefresh] = useTransition()
  const [setMode, setSetMode] = useState(false)
  const [filter, setFilter] = useState<'pending' | 'reviewed' | 'all'>(defaultFilter ?? 'pending')
  const [assignOpen, setAssignOpen] = useState(Boolean(preselectedStudentId || preselectedGroup))
  const [recipientCount, setRecipientCount] = useState(0)
  const [assignStudentId, setAssignStudentId] = useState(preselectedStudentId ?? '')
  const [receipt, setReceipt] = useState('')
  const [reuse, setReuse] = useState<Homework>()
  const [stockfish, setStockfish] = useState(false)
  const [picked, setPicked] = useState<{ fen: string; solution: string }>()
  const [assignFen, setAssignFen] = useState('')
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})

  const trimmedAssignFen = assignFen.trim()
  const isAssignFenValid = !trimmedAssignFen || validateFen(trimmedAssignFen)

  const counts = useMemo(() => {
    const list = items ?? []
    const pending = list.filter((item) =>
      isCoach
        ? item.status === 'submitted' ||
          item.status === 'assigned' ||
          item.status === 'needs-revision'
        : item.status === 'assigned' ||
          item.status === 'needs-revision' ||
          item.status === 'submitted',
    ).length
    const reviewed = list.filter((item) => item.status === 'reviewed').length
    return { total: list.length, pending, reviewed }
  }, [items, isCoach])

  const filteredItems = useMemo(() => {
    if (!items) return null
    const list =
      filter === 'all'
        ? items
        : filter === 'reviewed'
          ? items.filter((item) => item.status === 'reviewed')
          : items.filter((item) => item.status !== 'reviewed')

    if (isCoach) {
      return [...list].sort((a, b) => {
        if (a.status === 'submitted' && b.status !== 'submitted') return -1
        if (b.status === 'submitted' && a.status !== 'submitted') return 1
        return new Date(a.dueAt).valueOf() - new Date(b.dueAt).valueOf()
      })
    }
    return list
  }, [items, filter, isCoach])

  const assignmentKey = (item: Homework) =>
    isCoach && item.contentId
      ? (item.assignmentId || item.contentId) + ':' + item.dueAt + ':' + (item.reviewMode ?? 'stockfish')
      : item.id
  function groupByAssignment(list: Homework[]) {
    const result = new Map<string, Homework[]>()
    for (const item of list) {
      const key = assignmentKey(item)
      const rows = result.get(key)
      if (rows) rows.push(item)
      else result.set(key, [item])
    }
    return result
  }
  const assignments = groupByAssignment(filteredItems ?? [])
  const allDeliveries = groupByAssignment(items ?? [])
  const activeCount = isCoach
    ? groupByAssignment((items ?? []).filter((item) => item.status !== 'reviewed')).size
    : counts.pending
  const reviewedCount = isCoach
    ? groupByAssignment((items ?? []).filter((item) => item.status === 'reviewed')).size
    : counts.reviewed
  function share(item: Homework) {
    setReceipt('')
    setStockfish(item.reviewMode === 'stockfish')
    setSetMode(Boolean(item.puzzles?.length))
    setReuse(item)
    setAssignStudentId('')
    setAssignFen(item.fen || '')
    setAssignOpen(true)
    requestAnimationFrame(() =>
      document
        .querySelector('input[aria-label="Search recipients"]')
        ?.scrollIntoView({ block: 'center' }),
    )
  }
  function renderDelivery(item: Homework, grouped: boolean) {
    const answers = progress[item.id]
    if (answers && answers.length > (item.puzzleAnswers?.length ?? 0)) {
      item = {
        ...item,
        puzzleAnswers: answers,
        status: answers.length % (item.puzzles?.length || 1) === 0 ? 'submitted' : item.status,
      }
    }
    const canSubmit = item.status === 'assigned' || item.status === 'needs-revision'
    const dueAt = new Date(item.dueAt)
    const isOverdue = canSubmit && dueAt.valueOf() < now
    const studentId = typeof item.student === 'string' ? item.student : item.student.id
    const student = students?.find(({ id }) => id === studentId)
    const meta = statusMeta[item.status]
    const isExpanded =
      expandedIds[item.id] ??
      (isCoach ? item.status === 'submitted' : canSubmit && (filteredItems?.length ?? 0) <= 2)

    return (
      <li
        key={item.id}
        className="overflow-hidden rounded-xl border border-border/70 bg-card shadow-xs transition-colors hover:border-emerald-600/50"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 p-4">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-foreground">
                {grouped ? student?.name : item.title}
              </h3>
              {student && !grouped && (
                <button
                  type="button"
                  className="text-xs font-semibold text-primary"
                  onClick={() => share(item)}
                >
                  Share again
                </button>
              )}
              {student && !grouped && (
                <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                  {student.name}
                </span>
              )}
              {!!item.puzzles?.length && (
                <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                  {completed(item)} / {item.puzzles.length} puzzles
                </span>
              )}
              {!grouped && item.fen && (
                <Badge
                  variant="outline"
                  className="gap-1 border-primary/30 bg-primary/10 text-[10px] font-semibold text-primary"
                >
                  <Puzzle aria-hidden="true" className="size-2.5" />
                  Board Puzzle
                </Badge>
              )}
            </div>
            {grouped && !!item.puzzles?.length && <progress aria-label="Student puzzle progress" className="block h-2 w-full max-w-64 overflow-hidden rounded-full accent-emerald-600" max={item.puzzles.length} value={completed(item)} />}
            <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Clock aria-hidden="true" className="size-3" />
                Due{' '}
                {dueAt.toLocaleDateString('en-IN', {
                  dateStyle: 'medium',
                  timeZone: academyTimeZone,
                })}
              </span>
              {isOverdue && (
                <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                  Overdue
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className={cn('text-[11px] font-semibold', meta.className)}>
              {item.status === 'assigned' && completed(item) > 0 ? 'In progress' : meta.label}
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => toggleItem(item.id)}
              aria-expanded={isExpanded}
              className="h-8 gap-1 px-2.5 text-xs text-muted-foreground hover:text-foreground"
            >
              {isExpanded
                ? 'Hide'
                : canSubmit || (isCoach && item.status === 'submitted')
                  ? 'Open'
                  : 'Details'}
              {isExpanded ? (
                <ChevronUp aria-hidden="true" className="size-3.5" />
              ) : (
                <ChevronDown aria-hidden="true" className="size-3.5" />
              )}
            </Button>
          </div>
        </div>

        <div
          className={cn(
            'space-y-4 border-t border-border/60 bg-card/60 p-4 text-sm',
            !isExpanded && 'hidden',
          )}
        >
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/90">
            {item.instructions}
          </p>

          {!!item.puzzles?.length && isExpanded && (
            <PuzzleRun
              item={item}
              coach={isCoach}
              onSaved={(answers) =>
                updateProgress((previous) => ({ ...previous, [item.id]: answers }))
              }
              key={'puzzles-' + item.id + '-' + item.status}
            />
          )}
          {item.fen && (isExpanded || !isCoach) && (
            <div className="rounded-xl border border-border/70 bg-background/70 p-3">
              {!isCoach && canSubmit ? (
                <Attempt fen={item.fen} id={item.id} manual={item.reviewMode === 'manual'} />
              ) : (
                <HomeworkPuzzleBoard fen={item.fen} />
              )}
              {isCoach && item.solution && <p>Approved line: {item.solution}</p>}
              {isCoach && Array.isArray(item.attempts) && item.attempts.length > 0 && (
                <details>
                  <summary className="cursor-pointer font-semibold">
                    Recorded attempts ({item.attempts.length})
                  </summary>
                  <ol className="list-decimal pl-5">
                    {item.attempts.map((a, index) =>
                      a && typeof a === 'object' && 'moves' in a ? (
                        <li key={index}>
                          {String(a.moves)} {'matched' in a && a.matched ? '(approved line)' : ''}
                        </li>
                      ) : null,
                    )}
                  </ol>
                </details>
              )}
            </div>
          )}

          {item.submission && (
            <div className="rounded-xl border border-border/70 bg-muted/35 p-3">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Student Submission
              </p>
              <p className="whitespace-pre-wrap break-words text-sm">{item.submission}</p>
            </div>
          )}

          {item.feedback && (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary">
                Coach Feedback
              </p>
              <p className="whitespace-pre-wrap break-words text-sm text-foreground">
                {item.feedback}
              </p>
            </div>
          )}

          {!students && canSubmit && !item.puzzles?.length && (
            <HomeworkForm
              key={item.updatedAt}
              draftKey={`homework-submission:${item.id}`}
              version={item.updatedAt}
            >
              {(busy) => (
                <>
                  <input type="hidden" name="action" value="submit" />
                  <input type="hidden" name="id" value={item.id} />
                  <label className="block space-y-1.5 text-xs font-semibold text-foreground">
                    <span>
                      {item.fen
                        ? 'Puzzle answer (moves or explanation)'
                        : 'Answer or annotated PGN'}
                    </span>
                    <Textarea
                      id={'answer-' + item.id}
                      name="submission"
                      required
                      maxLength={20000}
                      rows={3}
                      defaultValue={item.submission ?? ''}
                      className="rounded-xl text-sm"
                    />
                  </label>
                  <Button type="submit" size="sm" disabled={busy} className="rounded-xl">
                    {busy ? 'Submitting…' : item.submission ? 'Resubmit answer' : 'Submit answer'}
                  </Button>
                </>
              )}
            </HomeworkForm>
          )}

          {students && item.status === 'submitted' && (
            <HomeworkForm
              key={item.updatedAt}
              draftKey={`homework-feedback:${item.id}`}
              version={item.updatedAt}
            >
              {(busy) => (
                <>
                  <input type="hidden" name="id" value={item.id} />
                  <label className="block space-y-1.5 text-xs font-semibold text-foreground">
                    <span>Feedback for student</span>
                    <Textarea
                      name="feedback"
                      required
                      maxLength={5000}
                      rows={3}
                      placeholder="Highlight accurate calculation, missed candidate moves, or next steps..."
                      className="rounded-xl text-sm"
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      name="action"
                      value="reviewed"
                      size="sm"
                      disabled={busy}
                      className="rounded-xl"
                    >
                      Mark reviewed
                    </Button>
                    <Button
                      name="action"
                      value="needs-revision"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      className="rounded-xl"
                    >
                      Request revisions
                    </Button>
                  </div>
                </>
              )}
            </HomeworkForm>
          )}
        </div>
      </li>
    )
  }
  const toggleItem = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <section className="space-y-4 rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <BookOpenCheck aria-hidden="true" className="size-4.5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">Homework</h2>
            <p className="text-xs text-muted-foreground">
              {items === null
                ? 'Homework status unavailable'
                : isCoach
                  ? `${items.filter((i) => i.status === 'submitted').length} awaiting review · ${allDeliveries.size} ${allDeliveries.size === 1 ? 'assignment' : 'assignments'}`
                  : `${items.filter((i) => i.status === 'assigned' || i.status === 'needs-revision').length} to complete · ${counts.reviewed} reviewed`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isCoach && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={refreshing}
              onClick={() => startRefresh(() => router.refresh())}
            >
              {refreshing ? 'Refreshing…' : 'Refresh progress'}
            </Button>
          )}
          {items && items.length > 0 && (
            <div className="inline-flex rounded-xl bg-muted/70 p-1 text-xs">
              {(
                [
                  { id: 'pending', label: `Active (${activeCount})` },
                  { id: 'reviewed', label: `Reviewed (${reviewedCount})` },
                  { id: 'all', label: `All (${allDeliveries.size})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 font-medium transition-all',
                    filter === tab.id
                      ? 'bg-card text-foreground shadow-xs font-semibold'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {students && students.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant={assignOpen ? 'secondary' : 'default'}
              onClick={() => {
                setReceipt('')
                setStockfish(false)
                setSetMode(false)
                setReuse(undefined)
                setAssignFen('')
                setAssignOpen((prev) => !prev)
              }}
              className="gap-1.5 rounded-xl text-xs font-semibold"
            >
              <Plus aria-hidden="true" className="size-3.5" />
              {assignOpen ? 'Close form' : 'Assign homework'}
            </Button>
          )}
        </div>
      </div>

      {receipt && !assignOpen && (
        <p role="status" className="rounded-xl bg-primary/10 p-4 text-sm font-medium text-primary">
          {receipt}
        </p>
      )}
      {students && students.length > 0 && assignOpen && (
        <div className="rounded-xl border border-primary/25 bg-primary/5 p-4">
          <h3 className="mb-3 text-sm font-semibold text-foreground">
            {reuse ? 'Share homework again' : 'New homework'}
          </h3>
          <HomeworkForm
            key={reuse?.id}
            draftKey={`homework-assignment:${coachId}:${reuse?.id ?? ''}:${preselectedStudentId ?? 'roster'}`}
            restoreFields={(values) => {
              setAssignStudentId(preselectedStudentId || '')
              setAssignFen(values.fen || '')
            }}
            onSuccess={({ sent, skipped }) => {
              setFilter('pending')
              setReceipt(
                'Sent to ' +
                  sent +
                  (sent === 1 ? ' student.' : ' students.') +
                  (skipped ? ' Already assigned to ' + skipped + '.' : ''),
              )
              setStockfish(false)
              setSetMode(false)
              setReuse(undefined)
              setAssignFen('')
              setAssignOpen(false)
            }}
          >
            {(busy) => (
              <>
                <input type="hidden" name="action" value="assign" />
                <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                  <div className="min-w-0 space-y-1 text-xs font-medium text-muted-foreground lg:sticky lg:top-20 lg:self-start">
                    <Recipients
                      key={assignStudentId}
                      students={students}
                      initial={assignStudentId}
                      initialGroup={reuse ? undefined : preselectedGroup}
                      onCount={setRecipientCount}
                    />
                  </div>
                  <div className="min-w-0 space-y-4">
                    <label className="block space-y-1 text-xs font-medium text-muted-foreground">
                      <span>Title</span>
                      <Input
                        name="title"
                        defaultValue={reuse?.title}
                        required
                        maxLength={120}
                        placeholder="e.g. Lucena Position Drill"
                        className="rounded-xl"
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-medium text-muted-foreground">
                      <span>Due date (India time)</span>
                      <Input type="date" name="dueDate" required className="rounded-xl" />
                    </label>
                    <label className="block space-y-1 text-xs font-medium text-muted-foreground">
                      <span>Instructions</span>
                      <Textarea
                        name="instructions"
                        defaultValue={reuse?.instructions}
                        required
                        maxLength={5000}
                        rows={3}
                        placeholder="Describe the tactical goal, study focus, or questions to answer..."
                        className="rounded-xl"
                      />
                    </label>
                    <div className="space-y-3 rounded-xl border bg-background p-3">
                      <div className="grid grid-cols-2 rounded-xl bg-muted p-1 text-xs font-semibold">
                        {['Single task', 'Puzzle set'].map((label, i) => (
                          <button
                            key={label}
                            type="button"
                            aria-pressed={setMode === Boolean(i)}
                            onClick={() => setSetMode(Boolean(i))}
                            className={cn(
                              'rounded-lg px-2 py-2.5',
                              setMode === Boolean(i) && 'bg-card shadow-xs',
                            )}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-xl border bg-card p-3">
                        <div>
                          <p className="text-sm font-semibold">Stockfish engine</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {stockfish
                              ? 'Suggest a solution and let students check their moves.'
                              : 'Students solve independently. You review their answers.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-label="Stockfish engine"
                          aria-checked={stockfish}
                          onClick={() => setStockfish(!stockfish)}
                          className="flex shrink-0 items-center gap-2 rounded-lg p-1 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {stockfish ? 'On' : 'Off'}
                          <span
                            className={cn(
                              'flex h-6 w-11 items-center rounded-full p-1 transition-colors',
                              stockfish ? 'bg-emerald-600' : 'bg-slate-500',
                            )}
                          >
                            <span
                              className={cn(
                                'size-4 rounded-full bg-white shadow-sm transition-transform',
                                stockfish && 'translate-x-5',
                              )}
                            />
                          </span>
                        </button>
                        {stockfish && <input type="hidden" name="stockfish" value="on" />}
                      </div>
                      {setMode ? (
                        <PuzzleBuilder
                          coachId={coachId}
                          stockfish={stockfish}
                          initial={reuse?.puzzles}
                          onSingle={({ fen, solution }) => {
                            setPicked({ fen, solution })
                            setAssignFen(fen)
                            setSetMode(false)
                          }}
                        />
                      ) : (
                        <>
                          {' '}
                          {!trimmedAssignFen && (
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="flex items-center gap-1.5 text-sm font-semibold">
                                <Puzzle className="size-4 text-primary" />
                                Board puzzle
                              </span>
                              <button
                                type="button"
                                className="rounded-lg bg-primary/10 px-3 py-2 text-xs font-semibold"
                                onClick={(e) => {
                                  const form = e.currentTarget.form
                                  if (!form) return
                                  for (const [field, example] of [
                                    ['title', 'Back-rank mate in one'],
                                    [
                                      'instructions',
                                      'White to move. Find checkmate in one move and explain why the king cannot escape.',
                                    ],
                                  ]) {
                                    const input = form.elements.namedItem(field)
                                    if (
                                      (input instanceof HTMLInputElement ||
                                        input instanceof HTMLTextAreaElement) &&
                                      !input.value.trim()
                                    )
                                      input.value = example
                                  }
                                  setAssignFen(sampleFen)
                                }}
                              >
                                Try a mate in one
                              </button>
                            </div>
                          )}
                          <label className="block space-y-1 text-xs font-medium text-muted-foreground">
                            <span>Puzzle position FEN (optional)</span>
                            <Input
                              name="fen"
                              value={assignFen}
                              onChange={(event) => setAssignFen(event.target.value)}
                              maxLength={150}
                              placeholder="e.g. r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4"
                              className="rounded-xl font-mono text-xs"
                            />
                            <span className="block text-[11px] font-normal text-muted-foreground">
                              Paste a FEN position (or compose one in the{' '}
                              <Link href="/fen-converter" className="text-primary underline">
                                FEN Converter
                              </Link>
                              ) to include an interactive board.
                            </span>
                          </label>
                          <Diagram change={setAssignFen} />
                          {trimmedAssignFen &&
                            (isAssignFenValid ? (
                              <>
                                <HomeworkPuzzleBoard
                                  fen={trimmedAssignFen}
                                  interactive={false}
                                  compact
                                />
                                <Solution
                                  stockfish={stockfish}
                                  initial={
                                    picked?.fen === trimmedAssignFen ? picked.solution :
                                    reuse?.fen === trimmedAssignFen
                                      ? reuse.solution
                                      : stockfish && trimmedAssignFen === sampleFen
                                        ? 'Re8#'
                                        : null
                                  }
                                  key={trimmedAssignFen + String(stockfish)}
                                  fen={trimmedAssignFen}
                                />
                              </>
                            ) : (
                              <p className="text-xs font-medium text-destructive">
                                Enter a valid chess FEN position to preview the board.
                              </p>
                            ))}
                        </>
                      )}{' '}
                    </div>{' '}
                    <div className="flex justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setStockfish(false)
                          setSetMode(false)
                          setReuse(undefined)
                          setAssignFen('')
                          setAssignOpen(false)
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        disabled={busy || !recipientCount}
                        className="rounded-xl px-5"
                      >
                        {busy
                          ? 'Sending…'
                          : recipientCount
                            ? 'Send to ' +
                              recipientCount +
                              (recipientCount === 1 ? ' student' : ' students')
                            : 'Select recipients'}
                      </Button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </HomeworkForm>
        </div>
      )}

      {filteredItems === null ? (
        <p className="text-sm text-muted-foreground">Homework is unavailable right now.</p>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 px-4 py-8 text-center">
          <CheckCircle2
            aria-hidden="true"
            className="mx-auto mb-2 size-7 text-muted-foreground/50"
          />
          <p className="text-sm font-medium text-foreground">
            {items?.length
              ? `No ${filter === 'reviewed' ? 'reviewed' : 'active'} homework items`
              : 'No homework assigned yet'}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {isCoach
              ? 'Use "Assign homework" above to send tactical puzzles or PGN tasks.'
              : 'Your assigned chess drills and coach tasks will show up here.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {Array.from(assignments.entries()).map(([key, rows]) => {
            const item = rows[0]
            const all = allDeliveries.get(key) ?? rows
            if (all.length === 1) return renderDelivery(item, false)
            const submitted = all.filter((d) => d.status === 'submitted').length
            const reviewed = all.filter((d) => d.status === 'reviewed').length
            const done = submitted + reviewed
            return (
              <li key={key} className="rounded-2xl border border-emerald-600/25 bg-linear-to-br from-emerald-500/5 to-card p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                      {item.fen || item.puzzles?.length ? (
                        <Puzzle className="size-5" />
                      ) : (
                        <BookOpenCheck className="size-5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-bold">{item.title}</h3>
                      <p className="text-xs text-muted-foreground">
                        {all.length} students ·{' '}
                        {item.puzzles?.length ? item.puzzles.length + ' puzzles · ' : ''}Due{' '}
                        {new Date(item.dueAt).toLocaleDateString('en-IN', {
                          dateStyle: 'medium',
                          timeZone: academyTimeZone,
                        })}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl text-xs"
                    onClick={() => share(item)}
                  >
                    {item.assignmentId ? 'Reuse this student set' : 'Share again'}
                  </Button>
                </div>
                <div className="mt-4 flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
                  <span>
                    {done} of {all.length} submitted
                  </span>
                  <span>
                    {submitted} awaiting review · {reviewed} reviewed
                  </span>
                </div>
                {!!item.puzzles?.length && (
                  <p className="mt-2 text-xs font-semibold">
                    {all.reduce((sum, d) => sum + completed(d), 0)} /{' '}
                    {all.length * item.puzzles.length} puzzle answers saved
                  </p>
                )}
                <div className="my-3 h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{
                      width:
                        (item.puzzles?.length
                          ? all.reduce((sum, d) => sum + completed(d), 0) /
                            (all.length * item.puzzles.length)
                          : done / all.length) *
                          100 +
                        '%',
                    }}
                  />
                </div>
                <details
                  key={filter}
                  open={rows.some((d) => d.status === 'submitted') || undefined}
                >
                  <summary className="cursor-pointer rounded-lg bg-emerald-500/10 px-3 py-2.5 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                    Student progress ({rows.length})
                  </summary>
                  <ul className="mt-3 space-y-2">{rows.map((d) => renderDelivery(d, true))}</ul>
                </details>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
