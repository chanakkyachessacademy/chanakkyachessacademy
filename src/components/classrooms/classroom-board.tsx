'use client'

import { Chess, DEFAULT_POSITION, type Square } from 'chess.js'
import { useActiveSessionGuard } from '@/hooks/useActiveSessionGuard'
import {
  ArrowUpRight,
  ArrowUpDown,
  CircleCheck,
  Redo2,
  RotateCcw,
  Send,
  Trash2,
  Undo2,
} from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { LessonState } from '@/lib/live-lesson'
import { LessonQueue } from './lesson-queue'
import {
  BOARD_THEMES,
  getSavedBoardTheme,
  saveBoardTheme,
  type BoardThemeKey,
} from '@/lib/chess/board-themes'
import { diagram } from '@/lib/chess/class-questions'
import { LessonPanel } from './lesson-panel'
import { LessonLibrary } from './lesson-library'
import { OpeningsLive } from './openings-live'
import { PuzzlePicker } from './puzzle-picker'
import ChessBoard from '@/components/chess/chess-board'
import PiecePalette from '@/components/chess/piece-palette'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  EMPTY_FEN,
  updateActiveColor,
  updateFenBoard,
  validateClassroomFen,
} from '@/lib/chess/fen-utils'
import { flattenPresenceState, getSupabaseRealtimeClient } from '@/lib/supabase/realtime'

type Arrow = { from: string; to: string }
type Position = { fen: string; arrows: Arrow[] }
type BoardState = Position & { updatedAt: string }
type Workspace = {
  draft: BoardState | null
  undo: Position[]
  redo: Position[]
  orientation: 'white' | 'black'
  fenInput: string
  annotating: boolean
  setup?: boolean
  piece?: string | null
  arrowFrom?: string
}

const emptyWorkspace: Workspace = {
  draft: null,
  undo: [],
  redo: [],
  orientation: 'white',
  fenInput: '',
  annotating: false,
}
const historyLimit = 40
const isSquare = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-h][1-8]$/.test(value)
const samePosition = (left: Position, right: Position) =>
  left.fen === right.fen &&
  left.arrows.length === right.arrows.length &&
  left.arrows.every(({ from, to }, i) => from === right.arrows[i].from && to === right.arrows[i].to)

function isPosition(value: unknown): value is Position {
  if (!value || typeof value !== 'object' || !('fen' in value) || !('arrows' in value)) return false
  return (
    typeof value.fen === 'string' &&
    validateClassroomFen(value.fen) &&
    Array.isArray(value.arrows) &&
    value.arrows.length <= 20 &&
    value.arrows.every((arrow) => arrow && isSquare(arrow.from) && isSquare(arrow.to))
  )
}

function readWorkspace(key: string): Workspace {
  const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<Workspace> | null
  if (!saved) return emptyWorkspace
  const { draft, undo, redo, orientation, fenInput, annotating, arrowFrom, setup, piece } = saved
  return {
    draft: isPosition(draft) && typeof draft.updatedAt === 'string' ? draft : null,
    undo: Array.isArray(undo) ? undo.slice(-historyLimit).filter(isPosition) : [],
    redo: Array.isArray(redo) ? redo.slice(-historyLimit).filter(isPosition) : [],
    orientation: orientation === 'black' ? 'black' : 'white',
    fenInput: typeof fenInput === 'string' ? fenInput.slice(0, 150) : '',
    annotating: annotating === true,
    setup: setup === true,
    piece: typeof piece === 'string' && /^(?:[wb][KQRBNP]|trash)$/.test(piece) ? piece : null,
    arrowFrom: annotating === true && isSquare(arrowFrom) ? arrowFrom : undefined,
  }
}

type ClassroomPresence = {
  userId: string
  name: string
  role: 'coach' | 'student'
}

export function ClassroomBoard({
  id,
  userId,
  userName,
  canTeach,
  active,
  initial,
  header,
  children,
}: {
  id: string
  userId: string
  userName?: string
  canTeach: boolean
  active: boolean
  initial: BoardState
  header: ReactNode
  children?: ReactNode
}) {
  const [theme, setTheme] = useState<BoardThemeKey>('tournament')
  useEffect(() => setTheme(getSavedBoardTheme()), [])
  const [tap, setTap] = useState<string>()
  const [offline, setOffline] = useState(false)
  const [lesson, setLesson] = useState<LessonState>()
  const [entry, setEntry] = useState('')
  const [activityError, setActivityError] = useState('')
  const [shared, setShared] = useState(initial)
  const initialBoard = useRef(initial)
  const [workspace, setWorkspace] = useState<Workspace>(emptyWorkspace)
  const workspaceRef = useRef(emptyWorkspace)
  const [restored, setRestored] = useState(false)
  const [storageFailed, setStorageFailed] = useState(false)
  const [status, setStatus] = useState('')
  const [followMoves, setFollowMoves] = useState(false)
  const [opening, setOpening] = useState<'off' | 'preview' | 'live'>('off')
  const [focusMode, setFocusMode] = useState(false)
  useEffect(() => {
    if (!focusMode) return
    const exit = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFocusMode(false)
    }
    window.addEventListener('keydown', exit)
    return () => window.removeEventListener('keydown', exit)
  }, [focusMode])
  const [saving, setSaving] = useState(false)
  const [available, setAvailable] = useState(true)
  const [live, setLive] = useState(active)
  const [realtimeConnected, setRealtimeConnected] = useState(false)
  const [onlineUsers, setOnlineUsers] = useState<ClassroomPresence[]>([])
  const realtimeChannel = useRef<RealtimeChannel | null>(null)
  useActiveSessionGuard(live && available)
  useEffect(() => {
    if (!live || !available) {
      setFollowMoves(false)
      setOpening('off')
    }
  }, [live, available])
  const pending = useRef(false)
  const revision = useRef(0)
  const endpoint = `/api/classrooms/${id}/board`
  const storageKey = canTeach
    ? `classroom-board:v1:${userId}:${id}`
    : `classroom-board-view:v1:${userId}:${id}`
  const { undo, redo, orientation, fenInput, arrowFrom, annotating, setup, piece } = workspace
  const hasDraft = Boolean(workspace.draft && !samePosition(workspace.draft, shared))
  const draft = hasDraft && workspace.draft ? workspace.draft : shared
  const busy = saving || !restored

  const saveWorkspace = useCallback(
    (changes: Partial<Workspace>) => {
      const next = { ...workspaceRef.current, ...changes }
      workspaceRef.current = next
      setWorkspace(next)
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
        setStorageFailed(false)
      } catch {
        setStorageFailed(true)
      }
    },
    [storageKey],
  )

  useEffect(() => {
    try {
      const saved = readWorkspace(storageKey)
      workspaceRef.current = canTeach
        ? saved
        : { ...emptyWorkspace, orientation: saved.orientation }
      if (canTeach && saved.draft && samePosition(saved.draft, initialBoard.current)) {
        saveWorkspace({ draft: null })
      } else {
        setWorkspace(workspaceRef.current)
      }
    } catch {
      setStorageFailed(true)
    }
    setRestored(true)
  }, [canTeach, storageKey, saveWorkspace])

  function editPosition(
    next: Position,
    changes: Partial<Workspace> = {},
    teachingMove: boolean | 'opening' | 'chapter' = false,
  ) {
    setStatus('')
    const openingStep = teachingMove === 'opening'
    const sendMove =
      (openingStep ? opening === 'live' : teachingMove === true && followMoves) &&
      live &&
      !hasDraft &&
      !setup &&
      !annotating
    setOpening(
      openingStep && sendMove
        ? 'live'
        : openingStep || teachingMove === 'chapter'
          ? 'preview'
          : 'off',
    )
    if (!sendMove) setFollowMoves(false)
    if (samePosition(next, draft)) {
      saveWorkspace(changes)
      return
    }
    const { fen, arrows } = draft
    saveWorkspace({
      ...changes,
      draft: samePosition(next, shared) ? null : { ...next, updatedAt: draft.updatedAt },
      undo: [...undo, { fen, arrows }].slice(-historyLimit),
      redo: [],
      arrowFrom: undefined,
    })
    if (sendMove) void publish({ ...next, updatedAt: shared.updatedAt })
  }

  function stepHistory(direction: 'undo' | 'redo') {
    setOpening('off')
    setFollowMoves(false)
    setStatus('')
    const source = workspace[direction]
    const next = source.at(-1)
    if (!next) return
    const opposite = direction === 'undo' ? 'redo' : 'undo'
    saveWorkspace({
      draft: samePosition(next, shared) ? null : { ...next, updatedAt: draft.updatedAt },
      [direction]: source.slice(0, -1),
      [opposite]: [...workspace[opposite], { fen: draft.fen, arrows: draft.arrows }].slice(
        -historyLimit,
      ),
      arrowFrom: undefined,
    })
  }

  useEffect(() => {
    const supabase = getSupabaseRealtimeClient()
    if (!supabase) return

    const channel = supabase.channel(`classroom:${id}`, {
      config: {
        broadcast: { self: false },
        presence: { key: userId },
      },
    })
    realtimeChannel.current = channel

    channel
      .on('broadcast', { event: 'lesson_changed' }, () => {
        window.dispatchEvent(new Event('lesson-refresh'))
      })
      .on('broadcast', { event: 'board_update' }, () => {
        // A participant can broadcast a hint, but only the authenticated API can supply a board.
        window.dispatchEvent(new Event('lesson-refresh'))
      })
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'live_classrooms',
          filter: `classroom_id=eq.${id}`,
        },
        ({ new: row }) => {
          if (!row || typeof row !== 'object' || pending.current) return
          const record = row as {
            fen?: unknown
            arrows?: unknown
            updated_at?: unknown
            active?: unknown
          }
          const updatedAt =
            typeof record.updated_at === 'string' ? new Date(record.updated_at).toISOString() : null
          const nextActive = typeof record.active === 'boolean' ? record.active : undefined
          if (!updatedAt || !isPosition({ fen: record.fen, arrows: record.arrows })) return
          const nextBoard: BoardState = {
            fen: record.fen as string,
            arrows: record.arrows as Arrow[],
            updatedAt,
          }
          revision.current++
          setShared((prev) => (prev.updatedAt === nextBoard.updatedAt ? prev : nextBoard))
          if (typeof nextActive === 'boolean') setLive(nextActive)
          const localDraft = workspaceRef.current.draft
          if (canTeach && localDraft && samePosition(localDraft, nextBoard)) {
            saveWorkspace({ draft: null })
          }
          if (!canTeach) setStatus('')
        },
      )
      .on('presence', { event: 'sync' }, () => {
        const deduped = new Map<string, ClassroomPresence>()
        for (const entry of flattenPresenceState<ClassroomPresence>(channel)) {
          if (entry && typeof entry.userId === 'string') {
            deduped.set(entry.userId, {
              userId: entry.userId,
              name: typeof entry.name === 'string' && entry.name ? entry.name : 'Participant',
              role: entry.role === 'coach' ? 'coach' : 'student',
            })
          }
        }
        setOnlineUsers(Array.from(deduped.values()))
      })
      .subscribe((subStatus) => {
        if (subStatus === 'SUBSCRIBED') {
          setRealtimeConnected(true)
          void channel.track({
            userId,
            name: userName || (canTeach ? 'Coach' : 'Student'),
            role: canTeach ? 'coach' : 'student',
          })
        } else if (
          subStatus === 'CHANNEL_ERROR' ||
          subStatus === 'TIMED_OUT' ||
          subStatus === 'CLOSED'
        ) {
          setRealtimeConnected(false)
        }
      })

    return () => {
      setRealtimeConnected(false)
      setOnlineUsers([])
      realtimeChannel.current = null
      void supabase.removeChannel(channel)
    }
  }, [id, userId, userName, canTeach, saveWorkspace])

  useEffect(() => {
    const controller = new AbortController()
    let reading = false
    let failures = 0
    let playingPair = false
    let lastChange = Date.now()
    let previous = ''
    let stopped = false
    async function refresh() {
      if (reading || document.hidden || pending.current) return
      reading = true
      const requestedRevision = revision.current
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: 'no-store' })
        if (response.status === 404) {
          stopped = true
          setAvailable(false)
          return
        }
        if (!response.ok) throw new Error()
        const {
          lesson: activity,
          ...next
        }: BoardState & { active: boolean; lesson?: LessonState } = await response.json()
        if (controller.signal.aborted || pending.current || requestedRevision !== revision.current)
          return
        failures = 0
        setOffline(false)
        const marker = [
          next.updatedAt,
          activity?.round?.id,
          activity?.control,
          activity?.matches?.[0]?.ply,
        ].join(':')
        if (
          marker !== previous ||
          activity?.matches?.length ||
          (activity?.round && activity.round.end > activity.now)
        )
          lastChange = Date.now()
        playingPair = Boolean(!canTeach && activity?.matches?.length)
        if (!next.active) stopped = true
        previous = marker
        setLive(next.active)
        setAvailable(true)
        if (pending.current || requestedRevision !== revision.current) return
        if (activity) {
          setLesson(activity)
          if (!canTeach && next.active && !activity.attended) {
            const joined = await fetch(endpoint, {
              method: 'POST',
              signal: controller.signal,
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'join' }),
            })
            if (joined.ok && !pending.current && requestedRevision === revision.current)
              setLesson(await joined.json())
          }
        }
        if (pending.current || requestedRevision !== revision.current) return
        setShared(next)
        const localDraft = workspaceRef.current.draft
        if (canTeach && localDraft && samePosition(localDraft, next)) saveWorkspace({ draft: null })
        if (!canTeach) setStatus('')
      } catch {
        if (!controller.signal.aborted) {
          failures++
          setOffline(true)
          setFollowMoves(false)
          setOpening('off')
        }
        if (!controller.signal.aborted && !canTeach)
          setStatus('Connection interrupted. Reconnecting…')
      } finally {
        reading = false
      }
    }
    let timer: number
    async function poll() {
      await refresh()
      if (controller.signal.aborted || stopped) return
      const idle = Date.now() - lastChange > 90000
      const delay = failures
        ? Math.min(30000, 1500 * 2 ** Math.min(5, failures))
        : playingPair
          ? 3000
          : realtimeConnected
            ? canTeach
              ? 5000
              : 30000
            : idle
              ? 6000
              : 3000
      timer = window.setTimeout(poll, delay + Math.random() * 300)
    }
    void poll()
    window.addEventListener('online', refresh)
    window.addEventListener('lesson-refresh', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
      window.removeEventListener('online', refresh)
      window.removeEventListener('lesson-refresh', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [canTeach, endpoint, realtimeConnected, saveWorkspace])

  const running = Boolean(live && lesson?.round && lesson.round.end > lesson.now)
  useLayoutEffect(() => {
    setEntry('')
    setActivityError('')
  }, [lesson?.round?.id, lesson?.canMove])
  useEffect(() => {
    if (!running || !lesson?.round) return
    const timer = window.setTimeout(
      () => window.dispatchEvent(new Event('lesson-refresh')),
      lesson.round.end - lesson.now + 100,
    )
    return () => window.clearTimeout(timer)
  }, [running, lesson])

  async function send(action: string, values: Record<string, unknown> = {}) {
    if (pending.current || busy || (!live && action !== 'recap')) return
    pending.current = true
    revision.current++
    setSaving(true)
    setActivityError('')
    try {
      const playing = action === 'play'
      const response = await fetch(endpoint, {
        method: playing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          ...values,
          round: lesson?.round?.id,
          updatedAt: shared.updatedAt,
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Please try again.')
      if (playing) {
        if (lesson?.mode === 'once') setLesson({ ...lesson, canMove: false })
        setShared(data)
        void realtimeChannel.current?.send({
          type: 'broadcast',
          event: 'board_update',
          payload: {},
        })
      } else {
        setLesson(data)
        // A student may have moved between the last poll and the coach taking control back.
        // Keep question creation disabled until we have the final student position.
        if (action === 'control' && !data.control) {
          const snapshot = await fetch(endpoint, { cache: 'no-store' })
          if (!snapshot.ok) throw Error('Refresh the board before starting a puzzle.')
          const { fen, arrows, updatedAt } = await snapshot.json()
          setShared((previous) =>
            Date.parse(previous.updatedAt) > Date.parse(updatedAt)
              ? previous
              : { fen, arrows, updatedAt },
          )
        }
        if (canTeach)
          void realtimeChannel.current?.send({
            type: 'broadcast',
            event: 'lesson_changed',
            payload: {},
          })
      }
      if (['play', 'answer', 'start'].includes(action)) setEntry('')
      if (playing) window.setTimeout(() => window.dispatchEvent(new Event('lesson-refresh')), 0)
      if (canTeach) {
        setFollowMoves(false)
        setOpening('off')
      }
    } catch (error) {
      setActivityError(error instanceof Error ? error.message : 'Please try again.')
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  async function publish(board: BoardState) {
    if (!canTeach || pending.current || busy || board.updatedAt !== shared.updatedAt) return
    pending.current = true
    revision.current++
    setSaving(true)
    try {
      const response = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(board),
      })
      const data = await response.json()
      if (!response.ok) {
        if (data.board) setShared(data.board)
        throw new Error(data.error || 'Could not share the board.')
      }
      setShared(data)
      const current = workspaceRef.current.draft
      if (opening !== 'off')
        setOpening(current && !samePosition(current, board) ? 'preview' : 'live')
      if (current && !samePosition(current, board)) {
        saveWorkspace({ draft: { ...current, updatedAt: data.updatedAt } })
        setStatus('Board shared. Your new preview is still private.')
      } else {
        saveWorkspace({ draft: null })
        setStatus('Board shared.')
      }
      if (realtimeChannel.current) {
        void realtimeChannel.current.send({
          type: 'broadcast',
          event: 'board_update',
          payload: {},
        })
      }
    } catch (error) {
      setFollowMoves(false)
      if (opening !== 'off') setOpening('preview')
      setStatus(error instanceof Error ? error.message : 'Could not share the board.')
    } finally {
      setSaving(false)
      pending.current = false
    }
  }

  useEffect(
    () => setTap(undefined),
    [shared.updatedAt, lesson?.round?.id, lesson?.canMove, orientation, setup, annotating],
  )
  if (!available)
    return (
      <section role="status" className="space-y-2 rounded-2xl border bg-card p-6">
        <h2 className="text-lg font-semibold">Classroom unavailable</h2>
        <p className="text-sm text-muted-foreground">
          Return to Live classrooms to see which classes are open.
        </p>
      </section>
    )
  const view =
    running && lesson?.round ? { fen: lesson.round.fen, arrows: [] } : canTeach ? draft : shared
  const mask = lesson?.mask || 'normal'
  const studentTurn =
    !canTeach &&
    live &&
    (running
      ? !lesson?.round?.answer && !lesson?.round?.choices
      : lesson?.canMove &&
        (!['w', 'b'].includes(lesson.mode) || lesson.mode === view.fen.split(' ')[1]))

  function move(from: string, to: string) {
    if (studentTurn && !busy) {
      try {
        const played = new Chess(view.fen).move({ from, to, promotion: 'q' })
        if (running) setEntry(played.san)
        else void send('play', { move: played.san })
      } catch {
        setActivityError('Choose a legal move.')
      }
      return false
    }
    if (!canTeach || busy || annotating || running) return false
    if (setup) return setupPiece(from, to)
    try {
      const position = new Chess(draft.fen)
      position.move({ from: from as Square, to: to as Square, promotion: 'q' })
      editPosition({ fen: position.fen(), arrows: draft.arrows }, {}, true)
      return true
    } catch {
      return false
    }
  }

  function setupPiece(from: string, to: string, selected?: string) {
    const base = draft.fen
    const updated = updateFenBoard(base, from, to, selected)
    if (updated === base) return false
    const [placement, turn] = updated.split(' ')
    editPosition({ fen: `${placement} ${turn} - - 0 1`, arrows: draft.arrows })
    return true
  }

  return (
    <div
      className={
        focusMode
          ? 'fixed inset-0 z-50 overflow-auto overscroll-contain bg-background p-3'
          : 'space-y-4'
      }
    >
      <div className={focusMode ? 'hidden' : undefined}>{header}</div>
      {canTeach && (
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 pb-2">
          <span className="text-sm font-medium text-muted-foreground">
            {focusMode ? 'Teaching view · Esc to exit' : 'Board & teaching tools'}
          </span>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={focusMode}
            onClick={() => setFocusMode((v) => !v)}
          >
            {focusMode ? 'Exit focus mode' : 'Focus mode'}
          </Button>
        </div>
      )}
      <div
        className={
          focusMode
            ? 'mx-auto grid max-w-6xl items-start gap-4 min-[800px]:grid-cols-[minmax(0,1fr)_22rem]'
            : 'grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem]'
        }
      >
        <div
          className={
            'min-w-0 rounded-2xl border bg-card p-2 shadow-sm sm:p-3 ' +
            (focusMode ? 'min-[800px]:sticky min-[800px]:top-3' : 'lg:sticky lg:top-20')
          }
        >
          <div className="mx-auto mb-2 flex max-w-[520px] flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0B1220] px-3 py-2 text-sm text-white">
            <strong className={offline || hasDraft ? 'text-sky-300' : 'text-emerald-300'}>
              {offline
                ? 'Reconnecting…'
                : !live
                  ? 'Closed'
                  : running
                    ? 'Solving'
                    : hasDraft
                      ? 'Private preview'
                      : 'Live board'}
            </strong>
            {canTeach && live && (
              <select
                className="rounded border border-slate-600 bg-[#162238] p-2"
                aria-label="Student view"
                value={mask}
                disabled={busy}
                onChange={(e) => send('mask', { mask: e.target.value })}
              >
                <option value="normal">All pieces</option>
                <option value="blind">Blindfold</option>
                <option value="pawns">Pawns only</option>
              </select>
            )}
            {!canTeach && mask !== 'normal' && (
              <span>{mask === 'pawns' ? 'Pawns only' : 'Blindfold'}</span>
            )}
            {canTeach && live && !running && (
              <button
                className="rounded-lg bg-emerald-400 px-3 py-2 font-semibold text-slate-950 disabled:opacity-60"
                disabled={busy || !hasDraft || draft.updatedAt !== shared.updatedAt}
                onClick={() => void publish(draft)}
              >
                Share preview
              </button>
            )}
          </div>
          {activityError && (
            <p role="alert" className="py-2 text-sm text-destructive">
              {activityError}
            </p>
          )}
          <ChessBoard
            boardTheme={theme}
            position={canTeach ? view.fen : diagram(view.fen, mask)}
            allowDragging={Boolean((studentTurn || (canTeach && !running && !annotating)) && !busy)}
            boardOrientation={orientation}
            className="max-w-[520px] shadow-none"
            arrows={view.arrows.map(({ from, to }) => ({
              startSquare: from,
              endSquare: to,
              color: '#b88928',
            }))}
            squareStyles={
              arrowFrom || tap
                ? { [arrowFrom || tap!]: { boxShadow: 'inset 0 0 0 4px hsl(var(--primary))' } }
                : undefined
            }
            onPieceDrop={({ sourceSquare, targetSquare }) => {
              setTap(undefined)
              return Boolean(targetSquare && move(sourceSquare, targetSquare))
            }}
            onSquareClick={(square) => {
              if (!busy && (studentTurn || (canTeach && !setup && !annotating && !running))) {
                if (tap) {
                  if (tap !== square) move(tap, square)
                  setTap(undefined)
                } else setTap(square)
                return
              }
              if (!canTeach || busy || running) return
              if (setup && piece) {
                if (piece === 'trash') setupPiece(square, 'offboard')
                else setupPiece('spare', square, piece)
                return
              }
              if (!annotating) return
              if (!arrowFrom) {
                saveWorkspace({ arrowFrom: square })
                return
              }
              if (arrowFrom !== square && draft.arrows.length < 20) {
                editPosition({
                  ...draft,
                  arrows: [...draft.arrows, { from: arrowFrom, to: square }],
                })
              } else {
                saveWorkspace({ arrowFrom: undefined })
              }
            }}
            onSquareRightClick={(square) => {
              if (canTeach && setup && !busy && !running) setupPiece(square, 'offboard')
            }}
          />
          {canTeach && !running && setup && (
            <fieldset disabled={busy} className="mx-auto mt-3 max-w-[520px] space-y-3">
              <PiecePalette
                selectedPiece={piece ?? null}
                onSelect={(piece) => saveWorkspace({ piece })}
              />
              <label className="flex items-center gap-2 text-sm">
                Side to move
                <select
                  className="rounded-md border bg-background px-2 py-1"
                  value={draft.fen.split(' ')[1]}
                  onChange={(event) =>
                    editPosition({
                      ...draft,
                      fen: updateActiveColor(draft.fen, event.target.value === 'b' ? 'b' : 'w'),
                    })
                  }
                >
                  <option value="w">White</option>
                  <option value="b">Black</option>
                </select>
              </label>
            </fieldset>
          )}
        </div>
        <section className="min-w-0 space-y-4 rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">
                {canTeach ? 'Teaching board' : 'Shared board'}
              </h2>
              <select
                aria-label="Board colours"
                className="max-w-full rounded-lg border bg-background p-2 text-sm"
                value={theme}
                onChange={(e) => {
                  const next = e.target.value as BoardThemeKey
                  setTheme(next)
                  saveBoardTheme(next)
                }}
              >
                {Object.values(BOARD_THEMES).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              {realtimeConnected && (
                <span
                  title={onlineUsers.map((u) => `${u.name} (${u.role})`).join(', ') || 'Connected'}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                >
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  Live · {Math.max(1, onlineUsers.length)} online
                </span>
              )}
            </div>
            <p
              className="mt-1 text-sm text-muted-foreground"
              role={canTeach ? undefined : 'status'}
            >
              {canTeach
                ? 'Prepare the position and share it when you’re ready.'
                : status || 'Updates automatically as your coach shares.'}
            </p>
          </div>
          {canTeach && !running && (
            <fieldset disabled={busy} className="min-w-0 space-y-2 rounded-2xl bg-[#10243c] p-3">
              <legend className="sr-only">Teaching library</legend>
              <div className="flex items-center justify-between px-1 text-xs font-semibold text-teal-100">
                <span>Teaching library</span>
                <span role="status" className="rounded-full bg-white/10 px-2 py-1">
                  {opening === 'live'
                    ? 'Live · Main board'
                    : hasDraft || opening === 'preview'
                      ? 'Private preview'
                      : 'On board'}
                </span>
              </div>
              <OpeningsLive
                userId={userId}
                load={(fen, step) => {
                  setEntry('')
                  setFollowMoves(false)
                  editPosition(
                    { fen, arrows: [] },
                    { setup: false, annotating: false, piece: null, arrowFrom: undefined },
                    step ? 'opening' : 'chapter',
                  )
                }}
              />
              {opening === 'live' && (
                <button
                  className="w-full rounded-lg border border-teal-200 py-2 text-sm text-teal-100"
                  onClick={() => {
                    setOpening('preview')
                    setStatus('Students stay on the last shared position.')
                  }}
                >
                  Pause sync · Private preview
                </button>
              )}
              {opening === 'preview' && !hasDraft && live && (
                <button
                  className="w-full rounded-lg bg-teal-300 py-2 text-sm font-semibold text-slate-950"
                  onClick={() => {
                    setOpening('live')
                    setStatus('Opening moves now follow on the main board.')
                  }}
                >
                  Start opening sync
                </button>
              )}
              <PuzzlePicker
                userId={userId}
                load={(fen, solution) => {
                  editPosition(
                    { fen, arrows: [] },
                    { setup: false, annotating: false, piece: null, arrowFrom: undefined },
                  )
                  setEntry(solution)
                }}
              />
              {hasDraft && live && (
                <button
                  className="w-full rounded-lg bg-teal-300 py-2 text-sm font-semibold text-slate-950"
                  disabled={draft.updatedAt !== shared.updatedAt}
                  onClick={() => void publish(draft)}
                >
                  Share with class
                </button>
              )}
            </fieldset>
          )}
          {live && children}
          {lesson && (
            <LessonPanel
              lesson={lesson}
              coach={canTeach}
              live={live}
              busy={busy}
              preview={hasDraft}
              move={entry}
              setMove={setEntry}
              send={send}
            />
          )}
          {canTeach && running ? (
            <p className="text-sm">
              Students are solving independently. End the puzzle to resume teaching.
            </p>
          ) : canTeach ? (
            <>
              <div className="space-y-2 border-t pt-3">
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  {hasDraft ? (
                    <span className="size-2 rounded-full bg-sky-500" />
                  ) : (
                    <CircleCheck aria-hidden="true" className="size-4 text-emerald-600" />
                  )}
                  {hasDraft
                    ? 'Private preview · Unshared changes'
                    : 'Board matches the shared position'}
                </p>
                {hasDraft && !storageFailed && (
                  <p className="text-sm text-muted-foreground">Draft saved on this device.</p>
                )}
                {storageFailed && (
                  <p role="status" className="text-sm text-muted-foreground">
                    Browser storage is unavailable. Changes may be lost if you refresh.
                  </p>
                )}
                <Button
                  onClick={() => void publish(draft)}
                  disabled={busy || !hasDraft || draft.updatedAt !== shared.updatedAt}
                  className="h-11 w-full"
                >
                  <Send aria-hidden="true" className="size-4" />{' '}
                  {saving ? 'Sharing…' : 'Share board'}
                </Button>
                {hasDraft && (
                  <Button
                    className="w-full"
                    variant="outline"
                    disabled={busy}
                    onClick={() => {
                      editPosition(shared, { setup: false, annotating: false, piece: null })
                      setStatus('Back on the student board. Undo restores your preview.')
                    }}
                  >
                    Return to student board
                  </Button>
                )}
                {live && (
                  <label className="flex cursor-pointer items-center gap-2 py-1 text-sm font-medium">
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={followMoves}
                      disabled={busy || hasDraft || setup || annotating}
                      onChange={(event) => setFollowMoves(event.target.checked)}
                    />
                    Share moves automatically
                  </label>
                )}
                {followMoves && (
                  <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
                    Students see each move and game replay step. Editing or loading a lesson pauses
                    sharing.
                  </p>
                )}
                {status && (
                  <p role="status" className="text-sm">
                    {status}
                  </p>
                )}
              </div>
              <LessonQueue
                userId={userId}
                busy={busy}
                endpoint={endpoint}
                position={draft}
                load={(position) =>
                  editPosition(position, {
                    setup: false,
                    annotating: false,
                    piece: null,
                    arrowFrom: undefined,
                  })
                }
              />
              <LessonLibrary
                endpoint={endpoint}
                attendees={lesson?.standings || []}
                userId={userId}
                busy={busy}
                load={(fen, replay) => {
                  editPosition(
                    { fen, arrows: [] },
                    { setup: false, annotating: false, piece: null, arrowFrom: undefined },
                    replay,
                  )
                }}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={setup ? 'default' : 'outline'}
                  aria-pressed={Boolean(setup)}
                  disabled={busy}
                  onClick={() => {
                    setFollowMoves(false)
                    saveWorkspace({
                      setup: !setup,
                      annotating: false,
                      arrowFrom: undefined,
                      piece: null,
                    })
                  }}
                >
                  {setup ? 'Finish setup' : 'Set up position'}
                </Button>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    editPosition(
                      { fen: EMPTY_FEN, arrows: [] },
                      { setup: true, annotating: false, piece: null, arrowFrom: undefined },
                    )
                  }
                >
                  Clear board
                </Button>
                <Button
                  variant="outline"
                  disabled={busy || !undo.length}
                  onClick={() => stepHistory('undo')}
                >
                  <Undo2 aria-hidden="true" className="size-4" /> Undo
                </Button>
                <Button
                  variant="outline"
                  disabled={busy || !redo.length}
                  onClick={() => stepHistory('redo')}
                >
                  <Redo2 aria-hidden="true" className="size-4" /> Redo
                </Button>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    saveWorkspace({ orientation: orientation === 'white' ? 'black' : 'white' })
                  }
                >
                  <ArrowUpDown aria-hidden="true" className="size-4" /> Flip board
                </Button>
                <Button
                  variant={annotating ? 'default' : 'outline'}
                  aria-pressed={annotating}
                  disabled={busy}
                  onClick={() => {
                    setFollowMoves(false)
                    saveWorkspace({
                      annotating: !annotating,
                      arrowFrom: undefined,
                      setup: false,
                      piece: null,
                    })
                  }}
                >
                  <ArrowUpRight aria-hidden="true" className="size-4" /> Draw arrows
                </Button>
                <Button
                  variant="outline"
                  disabled={busy || !draft.arrows.length}
                  onClick={() => editPosition({ fen: draft.fen, arrows: [] })}
                >
                  <Trash2 aria-hidden="true" className="size-4" /> Clear arrows
                </Button>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    editPosition({ fen: DEFAULT_POSITION, arrows: [] }, { arrowFrom: undefined })
                  }
                >
                  <RotateCcw aria-hidden="true" className="size-4" /> Reset position
                </Button>
              </div>
              {annotating && (
                <p role="status" className="text-sm text-muted-foreground">
                  {arrowFrom
                    ? 'Now choose the arrow’s end square.'
                    : 'Choose the arrow’s start square.'}
                </p>
              )}
              <form
                className="space-y-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (busy) return
                  const fen = fenInput.trim()
                  if (!validateClassroomFen(fen)) {
                    setStatus('Enter a valid chess position.')
                    return
                  }
                  editPosition({ fen, arrows: [] }, { fenInput: '', arrowFrom: undefined })
                  setStatus('Position loaded.')
                }}
              >
                <label htmlFor="classroom-fen" className="text-sm font-medium">
                  Position FEN
                </label>
                <Input
                  id="classroom-fen"
                  value={fenInput}
                  onChange={(event) => saveWorkspace({ fenInput: event.target.value })}
                  maxLength={150}
                  disabled={busy}
                />
                <Button variant="outline" type="submit" disabled={busy || !fenInput.trim()}>
                  Load position
                </Button>
              </form>
              {shared.updatedAt !== draft.updatedAt && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    The shared board changed while you were editing.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        saveWorkspace({ draft: { ...draft, updatedAt: shared.updatedAt } })
                        setStatus('Local draft kept. Share it when ready.')
                      }}
                    >
                      Keep local draft
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        editPosition(shared)
                        setStatus('Board reloaded.')
                      }}
                    >
                      Reload shared board
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() =>
                saveWorkspace({ orientation: orientation === 'white' ? 'black' : 'white' })
              }
            >
              <ArrowUpDown aria-hidden="true" className="size-4" /> Flip board
            </Button>
          )}
        </section>
      </div>
    </div>
  )
}
