'use client'
import { useState, useRef, useEffect } from 'react'
import { Chess } from 'chess.js'
import { HomeworkPuzzleBoard } from './homework-puzzle-board'

import { useRouter } from 'next/navigation'
type Student = { id: string; name: string; groups?: string[]; batches?: string[] }
export function Recipients({
  students,
  initial,
  initialGroup,
  onCount,
}: {
  students: Student[]
  initial: string
  initialGroup?: string
  onCount: (n: number) => void
}) {
  const router = useRouter()
  const [direct, setDirect] = useState<string[]>(initial ? [initial] : [])
  const [groups, setGroups] = useState<string[]>(initialGroup ? [initialGroup] : [])
  const [query, search] = useState('')
  const [name, setName] = useState('')
  const [notice, notify] = useState('')
  const [saving, setSaving] = useState(false)
  const includedByGroup = (s: Student) => s.groups?.some((g) => groups.includes(g))
  const selected = new Set([...direct, ...students.filter(includedByGroup).map((s) => s.id)])
  useEffect(() => onCount(selected.size), [selected.size, onCount])
  const matches = (label: string) => label.toLowerCase().includes(query.trim().toLowerCase())
  const labels = Array.from(new Set(students.flatMap((s) => s.groups ?? []))).sort()
  const matchingGroup = labels.includes(name.trim()) ? name.trim() : labels.find(g => g.toLowerCase() === name.trim().toLowerCase())
  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((i) => i !== id) : [...list, id]
  async function save() {
    const data = new FormData()
    data.set('action', 'group')
    data.set('group', matchingGroup ?? name.trim())
    selected.forEach((id) => data.append('student', id))
    setSaving(true)
    try {
      const response = await fetch('/routes/homework', { method: 'POST', body: data })
      if (!response.ok) throw Error((await response.json()).error)
      setGroups([])
      setDirect([...selected])
      setName('')
      notify('Group saved.')
      router.refresh()
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Unable to save group.')
    } finally {
      setSaving(false)
    }
  }
  const overlap = students.filter(s => {
    const memberships = s.groups?.filter(g => groups.includes(g)).length ?? 0
    return memberships + Number(direct.includes(s.id)) > 1
  }).length
  const visibleGroups = labels.filter(matches)
  const visibleStudents = students.filter((s) => matches(s.name))
  return (
    <fieldset className="min-w-0 space-y-3 rounded-xl border-emerald-600/25 bg-emerald-500/5 p-4 text-sm">
      <legend className="px-1 font-semibold text-foreground">
        Send to · {selected.size} {selected.size === 1 ? 'student' : 'students'}
      </legend>
      <div aria-live="polite" className="rounded-xl bg-emerald-900 px-4 py-3 text-white">
        <p className="text-lg font-bold tabular-nums">{selected.size} {selected.size === 1 ? 'recipient' : 'recipients'}</p>
        <p className="text-xs text-emerald-100">{overlap ? overlap + (overlap === 1 ? ' student selected' : ' students selected') + ' more than once. One copy each.' : 'Each student receives one copy.'}</p>
      </div>
      {(groups.length > 0 || direct.length > 0) && (
        <div className="flex max-h-24 flex-wrap gap-1.5 overflow-auto">
          {groups.map((g) => (
            <button
              type="button"
              key={g}
              aria-label={'Remove group ' + g}
              className="max-w-full truncate rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"
              onClick={() => setGroups(toggle(groups, g))}
            >
              {g} ×
            </button>
          ))}
          {students
            .filter((s) => direct.includes(s.id))
            .map((s) => (
              <button
                type="button"
                key={s.id}
                aria-label={'Remove student ' + s.name}
                className="rounded-full bg-muted px-2.5 py-1 text-xs"
                onClick={() => setDirect(toggle(direct, s.id))}
              >
                {s.name} ×
              </button>
            ))}
        </div>
      )}
      {[...selected].map((id) => (
        <input key={id} type="hidden" name="student" value={id} />
      ))}
      {direct.map((id) => (
        <input key={id} type="hidden" name="direct" value={id} />
      ))}
      {groups.map((g) => (
        <input key={g} type="hidden" name="selectedGroup" value={g} />
      ))}
      <input
        type="search"
        aria-label="Search recipients"
        placeholder="Search groups or students"
        className="w-full rounded-lg border bg-background p-2"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <div className="max-h-72 space-y-1 overflow-auto text-foreground">
        {visibleGroups.length > 0 && (
          <p className="px-2 text-xs font-semibold text-muted-foreground">Groups</p>
        )}
        {visibleGroups.map((g) => (
          <label
            key={g}
            className="flex cursor-pointer items-center gap-2 rounded-lg p-2.5 font-semibold hover:bg-muted has-checked:bg-emerald-500/15 has-checked:text-emerald-800 dark:has-checked:text-emerald-200"
          >
            <input
              type="checkbox"
              className="size-4 shrink-0 accent-primary"
              checked={groups.includes(g)}
              onChange={() => setGroups(toggle(groups, g))}
            />
            <span className="truncate">{g}</span>
            <span className="ml-auto rounded-md bg-muted px-2 text-xs">
              {students.filter((s) => s.groups?.includes(g)).length}
            </span>
          </label>
        ))}
        {visibleStudents.length > 0 && (
          <p className="px-2 pt-2 text-xs font-semibold text-muted-foreground">Students</p>
        )}
        {!visibleGroups.length && !visibleStudents.length && (
          <p className="p-3 text-xs">No matches. Try a different name.</p>
        )}
        {visibleStudents.map((s) => (
          <label
            className="flex items-center gap-2 rounded-lg p-2.5 hover:bg-muted has-checked:bg-primary/5"
            key={s.id}
          >
            <input
              type="checkbox"
              className="size-4 shrink-0 accent-primary"
              checked={selected.has(s.id)}
              disabled={includedByGroup(s)}
              onChange={() => setDirect(toggle(direct, s.id))}
            />
            <span className="min-w-0">
              {s.name}
              <span className="block truncate text-xs text-muted-foreground">
                {includedByGroup(s)
                  ? 'Included via ' + s.groups?.filter((g) => groups.includes(g)).join(', ')
                  : s.groups?.join(' · ')}
              </span>
            </span>
          </label>
        ))}
      </div>
      <div className="flex justify-between">
        <select
          aria-label="Add batch"
          className="max-w-40 bg-background"
          value=""
          onChange={(e) =>
            setDirect([
              ...new Set([
                ...direct,
                ...students.filter((s) => s.batches?.includes(e.target.value)).map((s) => s.id),
              ]),
            ])
          }
        >
          <option value="">Add batch</option>
          {[...new Set(students.flatMap((s) => s.batches || []))].map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setDirect([])
            setGroups([])
            search('')
          }}
        >
          Clear selection
        </button>
      </div>

      <details className="text-xs">
        <summary className="cursor-pointer py-1 text-primary">Create or update a group</summary>
        <p>Add selected students without changing their other groups.</p>
        <input
          list="existing-training-groups"
          aria-label="Custom group name"
          className="my-2 w-full rounded border bg-background p-2"
          maxLength={60}
          value={name}
          placeholder="Beginner, Intermediate, Advanced…"
          onChange={(e) => setName(e.target.value)}
        />
        <datalist id="existing-training-groups">
          {labels.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
        <button
          type="button"
          className="font-semibold text-primary disabled:opacity-50"
          disabled={saving || !name.trim() || !selected.size}
          onClick={save}
        >
          {matchingGroup ? 'Add to ' + matchingGroup : 'Save group'}
        </button>
        <p role="status">{notice}</p>
      </details>
    </fieldset>
  )
}
type Analysis = { score: number; mate: boolean; line: string[] }
export function analyse(fen: string, only?: string, signal?: AbortSignal): Promise<Analysis> {
  return new Promise((resolve, reject) => {
    const engine = new Worker('/stockfish/stockfish.js')
    let best: Analysis | undefined
    const end = () => {
      signal?.removeEventListener('abort', cancel)
      clearTimeout(timer)
      engine.terminate()
      if (best) resolve(best)
      else reject(Error('Analysis unavailable'))
    }
    const cancel = () => {
      best = undefined
      end()
    }
    const timer = setTimeout(end, 16000)
    signal?.addEventListener('abort', cancel, { once: true })
    engine.onerror = () => {
      best = undefined
      end()
    }
    engine.onmessage = ({ data }) => {
      const line = String(data)
      if (line.includes('uciok')) {
        engine.postMessage('position fen ' + fen)
        engine.postMessage('go depth 13' + (only ? ' searchmoves ' + only : ''))
      }
      const m = line.match(/score (cp|mate) (-?\d+).* pv (.+)/)
      if (m) best = { score: Number(m[2]), mate: m[1] === 'mate', line: m[3].trim().split(/\s+/) }
      if (line.startsWith('bestmove')) end()
    }
    engine.postMessage('uci')
  })
}
export function Solution({
  fen,
  initial,
  stockfish,
}: {
  fen: string
  initial?: string | null
  stockfish: boolean
}) {
  const [line, setLine] = useState(initial || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const analysis = useRef<AbortController | null>(null)
  useEffect(() => () => analysis.current?.abort(), [])
  async function suggest() {
    if (!stockfish) return
    const controller = new AbortController()
    analysis.current = controller
    setBusy(true)
    setError('')
    try {
      const board = new Chess(fen)
      const result = await analyse(fen, undefined, controller.signal)
      const count = result.mate && result.score > 0 ? result.score * 2 - 1 : 1
      setLine(
        result.line
          .slice(0, count)
          .map((move) => board.move(move).san)
          .join(' '),
      )
    } catch {
      setError('Engine unavailable. Enter a legal move sequence manually.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-2 rounded-xl border p-3 text-sm">
      {stockfish ? (
        <button
          disabled={busy}
          type="button"
          className="font-semibold text-primary"
          onClick={suggest}
        >
          {busy ? 'Analysing...' : 'Suggest solution with Stockfish'}
        </button>
      ) : (
        <p className="text-xs font-semibold">Private solution (optional)</p>
      )}
      {error && <p role="alert">{error}</p>}
      <input
        name="solution"
        readOnly={busy}
        required={stockfish}
        maxLength={500}
        className="w-full rounded border bg-background p-2"
        aria-label="Solution moves"
        value={line}
        onChange={(e) => setLine(e.target.value)}
        placeholder="Solution moves, e.g. Qh5 Nc6 Bc4"
      />
      {line.trim() && (
        <label className="flex gap-2">
          <input key={line} required type="checkbox" name="approved" />
          Approve this solution
        </label>
      )}
    </div>
  )
}

export function Attempt({ fen, id, manual }: { fen: string; id: string; manual: boolean }) {
  const [message, setMessage] = useState('')
  const [moves, setMoves] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const attempts = useRef<string[]>([])
  const generation = useRef(0)
  function changed(next: string[]) {
    generation.current++
    setMoves(next)
    setMessage('')
    setBusy(false)
  }
  async function check() {
    const version = ++generation.current
    setBusy(true)
    let verdict = 'Needs coach review'
    try {
      const res = await fetch('/routes/homework', {
        method: 'POST',
        body: new URLSearchParams({ action: 'check', id, moves: moves.join(' ') }),
      })
      if (!res.ok) throw Error()
      const data = await res.json()
      if (manual) verdict = 'For coach review'
      else if (data.exact) verdict = 'Correct'
      else if (data.prefix) verdict = 'Correct so far. Continue the line.'
      else if (data.graded) {
        const board = new Chess(fen)
        let equivalent = true
        for (let i = 0; i < moves.length; i++) {
          const start = board.fen()
          const m = board.move(moves[i])
          const best = await analyse(start)
          if (version !== generation.current) return
          if (best.line[0] !== m.lan) {
            const candidate = await analyse(start, m.lan)
            if (
              candidate.line[0] !== m.lan ||
              candidate.mate !== best.mate ||
              candidate.score !== best.score
            ) {
              equivalent = false
              break
            }
          }
        }
        if (
          equivalent &&
          (data.mate
            ? board.isCheckmate() && moves.length <= data.length && moves.length % 2 === 1
            : moves.length === data.length)
        )
          verdict = 'Correct (equivalent line)'
      }
    } catch {
      if (version === generation.current) {
        setMessage('Could not record moves. Try again.')
        setBusy(false)
      }
      return
    }
    if (version !== generation.current) return
    attempts.current.push(
      'Attempt ' + (attempts.current.length + 1) + ': ' + moves.join(' ') + ' - ' + verdict,
    )
    const field = document.getElementById('answer-' + id) as HTMLTextAreaElement | null
    if (field) {
      field.value = [field.value, attempts.current.at(-1)].filter(Boolean).join('\n')
      field.dispatchEvent(new Event('input', { bubbles: true }))
    }
    setMessage(verdict + '. Submit your answer below to share it with your coach.')
    setBusy(false)
  }
  return (
    <>
      {manual && (
        <p className="mb-3 text-xs font-semibold text-muted-foreground">
          Independent puzzle · Play your moves, add them to your answer and submit for coach review.
        </p>
      )}
      <HomeworkPuzzleBoard fen={fen} onMoves={changed} />
      <button
        type="button"
        className="mt-3 font-semibold text-primary disabled:opacity-50"
        disabled={!moves.length || busy}
        onClick={check}
      >
        {manual ? (busy ? 'Adding…' : 'Add moves to answer') : busy ? 'Checking...' : 'Check moves'}
      </button>
      <p role="status">{message}</p>
    </>
  )
}
