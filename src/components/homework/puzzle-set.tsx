'use client'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ArrowUp, ArrowDown, Plus, Trash2, CheckCircle2 } from 'lucide-react'
import type { Homework } from '@/payload-types'
import { Button } from '@/components/ui/button'
import { validateFen } from '@/lib/chess/fen-utils'
import { HomeworkPuzzleBoard } from './homework-puzzle-board'
import { analyse } from './puzzle-tools'
const Library = dynamic(() => import('./puzzle-library').then(m => m.PuzzleLibrary), { ssr: false })
type SetRow = NonNullable<Homework['puzzles']>[number]
type Answer = NonNullable<Homework['puzzleAnswers']>[number]

export function PuzzleBuilder({
  onSingle,
  coachId,
  initial,
  stockfish,
}: {
  onSingle: (p: { fen: string; solution: string }) => void
  coachId?: string
  initial?: Homework['puzzles']
  stockfish: boolean
}) {
  const [open, toggle] = useState(false)
  const [rows, setRows] = useState<SetRow[]>(initial ?? [])
  const [index, select] = useState(0)
  const [paste, setPaste] = useState('')
  const [error, notify] = useState('')
  const [busy, setBusy] = useState(false)
  const [approved, approve] = useState(false)
  const engine = useRef<AbortController | null>(null)
  useEffect(() => {
    approve(false)
    return () => engine.current?.abort()
  }, [stockfish])
  const current = rows[index]
  function change(next: SetRow[], at = index) {
    if (next.length > 50) {
      notify('A set can have up to 50 puzzles.')
      return
    }
    setRows(next)
    select(Math.max(0, Math.min(at, next.length - 1)))
    approve(false)
    notify('')
  }
  function replace(p: SetRow) {
    change(rows.map((row, i) => (i === index ? p : row)))
  }
  function move(delta: number) {
    const next = rows.slice()
    next.splice(index, 1)
    next.splice(index + delta, 0, current)
    change(next, index + delta)
  }
  async function examples(count: number, form: HTMLFormElement | null) {
    setBusy(true)
    try {
      const res = await fetch('/routes/homework', {
        method: 'POST',
        body: new URLSearchParams({ action: 'puzzle-examples' }),
      })
      if (!res.ok) throw Error()
      const sample: SetRow[] = await res.json()
      change(sample.slice(0, count), 0)
      for (const [field, text] of [
        ['title', 'Mate in one · ' + count + ' puzzles'],
        [
          'instructions',
          'Find checkmate in one move in each position. Check whose turn it is before you play.',
        ],
      ]) {
        const input = form?.elements.namedItem(field)
        if (
          (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) &&
          !input.value.trim()
        )
          input.value = text
      }
    } catch {
      notify('Could not load the examples. Try again.')
    } finally {
      setBusy(false)
    }
  }
  async function suggest() {
    const controller = new AbortController()
    engine.current = controller
    setBusy(true)
    try {
      const result = await analyse(current.fen, undefined, controller.signal)
      const length = result.mate && result.score > 0 ? result.score * 2 - 1 : 1
      replace({ ...current, solution: result.line.slice(0, length).join(' ') })
    } catch {
      if (!controller.signal.aborted) notify('Enter a solution manually. Stockfish is unavailable.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="min-w-0 space-y-3 text-sm">
      {coachId && (
        <>
          <Button type="button" variant="outline" disabled={busy} onClick={() => toggle(!open)}>
            {open ? 'Close puzzle library' : 'Choose from puzzle library'}
          </Button>
          {open && (
            <Library user={coachId} remaining={50 - rows.length} onAdd={(items) => {
              if (!rows.length && items.length === 1) return onSingle(items[0])
              change([...rows, ...items.map(({ fen, solution }) => ({ fen, solution }))], rows.length)
              toggle(false)
            }} />
          )}
        </>
      )}
      <input type="hidden" name="setMode" value="on" />
      {rows.map((p, i) => (
        <span hidden key={i}>
          <input type="hidden" name="puzzleFen" value={p.fen} />
          <input type="hidden" name="puzzleLine" value={p.solution || ''} />
        </span>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>{rows.length} puzzles</strong>
        <Button
          size="sm"
          type="button"
          variant="secondary"
          disabled={busy || rows.length >= 50}
          onClick={() => change([...rows, { fen: '' }], rows.length)}
        >
          <Plus className="mr-1 size-4" />
          Add puzzle
        </Button>
      </div>
      {!rows.length && (
        <div className="space-y-3 rounded-xl border border-emerald-600/25 bg-emerald-500/5 p-4">
          <strong className="block text-base">Mate in one</strong><p className="text-sm text-muted-foreground">Start with a practice set, then reorder or edit any position.</p>
          <div className="flex flex-wrap gap-2">
            {[10, 20].map((n) => (
              <Button
                key={n}
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={(e) => examples(n, e.currentTarget.form)}
              >
                Load {n} puzzles
              </Button>
            ))}
          </div>
        </div>
      )}
      <details>
        <summary className="cursor-pointer font-medium text-primary">
          Paste multiple positions
        </summary>
        <p className="my-2 text-xs text-muted-foreground">
          One FEN per line. Add | followed by solution moves if available.
        </p>
        <textarea
          className="w-full rounded-lg border bg-background p-2 font-mono text-xs"
          rows={4}
          aria-label="Puzzle positions"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
        />
        <Button
          type="button"
          size="sm"
          disabled={!paste.trim() || busy}
          onClick={() => {
            const added = paste
              .trim()
              .split(/\r?\n/)
              .filter((line) => line.trim())
              .map((line) => {
                const [fen, solution] = line.split('|')
                return { fen: fen.trim(), solution: solution?.trim() || '' }
              })
            const bad = added.findIndex((p) => !validateFen(p.fen))
            if (bad >= 0) {
              notify('Check position ' + (bad + 1) + ' in the pasted list.')
              return
            }
            change([...rows, ...added], rows.length)
            if (rows.length + added.length <= 50) setPaste('')
          }}
        >
          Append positions
        </Button>
      </details>
      {current && (
        <>
          <div className="flex flex-wrap gap-1">
            {rows.map((p, i) => (
              <button
                type="button"
                disabled={busy}
                key={i}
                aria-label={'Edit puzzle ' + (i + 1)}
                aria-pressed={i === index}
                onClick={() => select(i)}
                className={
                  'size-8 rounded-lg border text-xs font-semibold ' +
                  (i === index
                    ? 'bg-primary text-primary-foreground'
                    : !p.fen || (stockfish && !p.solution)
                      ? 'border-amber-500'
                      : 'bg-card')
                }
              >
                {i + 1}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <strong className="mr-auto">
              Puzzle {index + 1} of {rows.length}
            </strong>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Move earlier"
              disabled={busy || !index}
              onClick={() => move(-1)}
            >
              <ArrowUp className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Move later"
              disabled={busy || index === rows.length - 1}
              onClick={() => move(1)}
            >
              <ArrowDown className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Remove puzzle"
              disabled={busy}
              onClick={() => change(rows.filter((_, i) => i !== index))}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
          <input
            className="w-full rounded-lg border bg-background p-2 font-mono text-xs"
            aria-label="Puzzle FEN"
            placeholder="Paste FEN"
            disabled={busy}
            value={current.fen}
            onChange={(e) => replace({ fen: e.target.value.trimStart() })}
          />
          {validateFen(current.fen.trim()) ? (
            <HomeworkPuzzleBoard fen={current.fen} compact interactive={false} />
          ) : (
            <p>Enter a valid FEN for this puzzle.</p>
          )}
          {stockfish && (
            <Button
              type="button"
              size="sm"
              disabled={busy || !validateFen(current.fen)}
              onClick={suggest}
            >
              {busy ? 'Analysing…' : 'Suggest solution with Stockfish'}
            </Button>
          )}
          <label className="block text-xs">
            Private solution {stockfish ? '(required)' : '(optional)'}
            <input
              className="mt-1 w-full rounded-lg border bg-background p-2"
              maxLength={500}
              disabled={busy}
              value={current.solution || ''}
              onChange={(e) => replace({ ...current, solution: e.target.value })}
            />
          </label>
          {stockfish && (
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                required
                name="approveSet"
                checked={approved}
                onChange={(e) => approve(e.target.checked)}
              />
              Approve all {rows.length} solutions
            </label>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export function completed(item: Homework) {
  const total = item.puzzles?.length ?? 0
  if (!total) return 0
  return item.status === 'submitted' || item.status === 'reviewed'
    ? total
    : (item.puzzleAnswers?.length ?? 0) % total
}

export function PuzzleRun({
  item,
  coach,
  onSaved,
}: {
  item: Homework
  coach: boolean
  onSaved: (answers: Answer[]) => void
}) {
  const router = useRouter()
  const puzzles = item.puzzles!
  const total = puzzles.length
  const saved = item.puzzleAnswers ?? []
  const [moves, play] = useState<string[]>([])
  const [note, write] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, notify] = useState('')
  const finished = item.status === 'submitted' || item.status === 'reviewed'
  const [view, choose] = useState(0)
  const index = saved.length % total
  const manual = item.reviewMode === 'manual'
  const current = puzzles[index]
  async function next() {
    setBusy(true)
    notify('')
    try {
      const response = await fetch('/routes/homework', {
        method: 'POST',
        body: new URLSearchParams({
          action: 'answer-puzzle',
          id: item.id,
          offset: String(saved.length),
          moves: moves.join(' '),
          note,
        }),
      })
      const data = await response.json()
      if (!response.ok) throw Error(data.error || 'Could not save.')
      onSaved([...saved, data.answer])
      play([])
      write('')
      if (data.final) router.refresh()
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not save the answer.')
    } finally {
      setBusy(false)
    }
  }
  if (coach || finished)
    return (
      <div className="space-y-3 rounded-2xl border border-emerald-600/25 bg-linear-to-b from-emerald-500/10 to-card to-35% p-4">
        <p className="font-semibold">
          {finished ? 'Set submitted' : completed(item) + ' of ' + total + ' submitted'}
        </p>
        <div className="flex flex-wrap gap-1">
          {puzzles.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={'View puzzle ' + (i + 1)}
              className={
                'size-8 rounded-lg text-xs ' +
                (i === view
                  ? 'bg-primary text-primary-foreground'
                  : i < completed(item)
                    ? 'bg-emerald-500/15'
                    : 'bg-muted')
              }
              onClick={() => choose(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <HomeworkPuzzleBoard fen={puzzles[view].fen} compact />
        {coach && puzzles[view].solution && <p>Coach solution · {puzzles[view].solution}</p>}
        {saved
          .filter((_, i) => i % total === view)
          .map((a, i) => (
            <div key={i} className="rounded-lg bg-muted p-3">
              <p className="break-words font-semibold">
                Answer {i + 1} · {a.moves}
              </p>
              <p className="whitespace-pre-wrap break-words">{a.note}</p>
              <time className="text-xs text-muted-foreground">
                {new Date(a.answeredAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
              </time>
            </div>
          ))}
        {view >= completed(item) && !finished && <p>Awaiting answer</p>}
      </div>
    )
  return (
    <div className="space-y-3 rounded-xl border bg-background p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-lg tracking-tight" aria-live="polite">
          Puzzle {index + 1} of {total}
        </strong>
        <span className="flex items-center gap-1 rounded-full bg-emerald-800 px-3 py-1 text-xs font-medium text-white">
          <CheckCircle2 className="size-4" />
          {index} saved
        </span>
      </div>
      <div role="progressbar" aria-label="Saved puzzles" aria-valuemin={0} aria-valuemax={total} aria-valuenow={index} className="flex gap-1">
        {Array.from({length: total}, (_, i) => <span key={i} className={'h-2 min-w-0 flex-1 rounded-full ' + (i < index ? 'bg-emerald-600' : i === index ? 'bg-amber-500' : 'bg-foreground/15')} />)}
      </div>
      <p className="text-xs text-muted-foreground">
        {manual
          ? 'Play your line for coach review. No engine hints.'
          : 'Solve this position to unlock the next puzzle.'}
      </p>
      <div className={busy ? 'pointer-events-none opacity-70' : ''}>
        <HomeworkPuzzleBoard
          key={saved.length}
          fen={current.fen}
          onMoves={(m) => {
            play(m)
            notify('')
          }}
        />
      </div>
      <textarea
        aria-label="Puzzle explanation"
        className="w-full rounded-lg border bg-card p-2"
        placeholder="Explain your idea (optional)"
        disabled={busy}
        maxLength={1000}
        value={note}
        onChange={(e) => write(e.target.value)}
      />
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button className="w-full" disabled={!moves.length || busy} onClick={next}>
        {busy ? 'Saving…' : index + 1 === total ? 'Submit homework' : 'Save & next puzzle'}
      </Button>
    </div>
  )
}
