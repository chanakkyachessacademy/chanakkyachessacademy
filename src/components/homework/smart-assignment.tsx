'use client'
import { ThemeMenu, themeName } from './theme-menu'
import { useEffect, useState } from 'react'
import { players } from '@/app/(frontend)/puzzle-library/staff'
import { choosePuzzles, weaknesses, type Player } from '@/lib/chess/puzzle-plan'
import { localCandidates } from '@/lib/chess/library-db'
import type { Entry } from '@/lib/chess/lichess'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { HomeworkPuzzleBoard } from './homework-puzzle-board'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
type Draft = { people: Player[]; target: number; items: Entry[]; alternates: Entry[] }
const levels = [
  ['Beginner', 800],
  ['Intermediate', 1300],
  ['Advanced', 1850],
  ['Expert', 2300],
] as const
const input = 'mt-1 block w-full min-w-0 rounded-lg border bg-background px-3 py-2 font-normal'
const chip =
  'rounded-xl border px-3 py-2 text-left text-sm font-medium aria-pressed:border-emerald-600 aria-pressed:bg-emerald-500/15'
const toggle = (list: string[], s: string) =>
  list.includes(s) ? list.filter((x) => x !== s) : [...list, s]
export function SmartAssignment({
  user,
  shared,
  picked,
  custom,
  close,
}: {
  user: string
  shared?: Entry[]
  picked: Entry[]
  custom?: boolean
  close: () => void
}) {
  const [roster, setRoster] = useState<Player[]>([])
  const [groups, setGroups] = useState<string[]>([]),
    [direct, setDirect] = useState<string[]>([])
  const [personal, mode] = useState(false),
    [adaptive, adapt] = useState(true),
    [repeat, allow] = useState(false)
  const [focus, theme] = useState(''),
    [count, amount] = useState(picked.length || 10),
    [range, width] = useState(300)
  const [ratings, setRatings] = useState<Record<string, number>>({})
  const [targets, setTargets] = useState<Record<string, number>>({})
  const [question, ask] = useState('Find the best move and explain your idea.')
  const [title, name] = useState(custom ? 'Find the best move' : 'Tactics practice'),
    [due, date] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10))
  const [drafts, review] = useState<Draft[]>([]),
    [index, view] = useState(0),
    [pos, show] = useState(0)
  const [busy, work] = useState(false),
    [message, say] = useState('Loading students…'),
    [sent, finish] = useState(false)
  const storageKey = 'practice-levels:' + user
  useEffect(() => {
    players()
      .then((rows) => {
        setRoster(rows)
        say(rows.length ? '' : 'No active students in your roster.')
      })
      .catch(() => say('Could not load the roster. Please reopen.'))
    try {
      setRatings(JSON.parse(localStorage.getItem(storageKey) || '{}'))
    } catch {}
  }, [storageKey])
  const labels = [...new Set(roster.flatMap((s) => s.groups))].sort()
  const selected = roster.filter(
    (p) => direct.includes(p.id) || p.groups.some((g) => groups.includes(g)),
  )
  function level(g: string) {
    return ratings[g] ?? levels.find(([label]) => label.toLowerCase() === g.toLowerCase())?.[1] ?? 0
  }
  function base(p: Player) {
    const selectedGroups = p.groups.filter((g) => groups.includes(g))
    const list = (selectedGroups.length ? selectedGroups : p.groups).map(level).filter(Boolean)
    return p.rating || (list.length ? Math.min(...list) : 0)
  }
  const target = (p: Player) => targets[p.id] ?? base(p)
  const current = drafts[index],
    active = current?.items[pos]
  const common =
    targets.common ??
    Math.round(selected.reduce((n, p) => n + target(p), 0) / Math.max(selected.length, 1))
  const total = personal ? selected.length : 1
  const themes = focus.split(/[,\s]+/).filter(Boolean)
  const previous = (d: Draft, p: Entry) => d.people.some((s) => s.history.includes(p.id))
  const incomplete = drafts.some(
    (d) => d.items.length !== count || (!repeat && d.items.some((p) => previous(d, p))),
  )
  async function generate() {
    if (
      !selected.length ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > 50 ||
      !title.trim() ||
      !due
    )
      return say('Select students, a title, a deadline and 1 to 50 puzzles.')
    if (
      !picked.length &&
      (!(range >= 0 && range <= 10000) ||
        (personal
          ? selected.some((p) => target(p) < 1 || target(p) > 10000)
          : common < 1 || common > 10000))
    )
      return say('Choose a practice level or a target rating for unrated students.')
    work(true)
    say('Finding matching puzzles…')
    try {
      const plans = Array.from({ length: total }, (_, i) => ({
        people: personal ? [selected[i]] : selected,
        target: personal ? target(selected[i]) : common,
        items: [] as Entry[],
        alternates: [] as Entry[],
      }))
      if (picked.length) {
        plans[0].items = picked
      } else {
        const min = Math.max(0, Math.min(...plans.map((p) => p.target)) - range),
          max = Math.min(10000, Math.max(...plans.map((p) => p.target)) + range)
        const pools = plans.map(() => [] as Entry[])
        const focusSets = plans.map(
          (d) => new Set(d.people.flatMap((s) => weaknesses(s).map(([t]) => t))),
        )
        const history = plans.map((d) => new Set(d.people.flatMap((s) => s.history)))
        for await (const chunk of shared ? [shared] : localCandidates(user, min, max)) {
          for (const [i, d] of plans.entries()) {
            const pool = pools[i]
            for (const p of chunk) {
              if (
                Math.abs(p.rating - d.target) > range ||
                (!repeat && history[i].has(p.id)) ||
                (themes.length && !themes.some((t) => p.themes.includes(t)))
              )
                continue
              if (
                pool.length < 200 ||
                (adaptive && pool.length < 400 && p.themes.some((t) => focusSets[i].has(t)))
              )
                pool.push(p)
            }
          }
          if (
            pools.every(
              (pool, i) =>
                pool.length >= 200 && (!adaptive || !focusSets[i].size || pool.length >= 400),
            )
          )
            break
        }
        plans.forEach((d, i) => {
          const items = choosePuzzles(pools[i], d.people, {
            target: d.target,
            range,
            count: count + 60,
            adaptive,
            repeat,
            themes,
          })
          d.items = items.slice(0, count)
          d.alternates = items.slice(count)
        })
      }
      review(plans)
      view(0)
      show(0)
      say('')
    } catch {
      say('Unable to read the library. Check storage permissions.')
    } finally {
      work(false)
    }
  }
  async function send() {
    if (incomplete || busy) return
    work(true)
    say('')
    try {
      const form = new FormData()
      form.set('action', 'assign')
      form.set('title', title)
      form.set('dueDate', due)
      form.set('instructions', 'Find the best line. Play both sides and explain your idea.')
      groups.forEach((g) => form.append('selectedGroup', g))
      direct.forEach((id) => form.append('direct', id))
      selected.forEach((student) => form.append('student', student.id))
      if (custom) {
        form.set('fen', picked[0].fen)
        form.set('instructions', question)
      } else
        form.set(
          'plan',
          JSON.stringify(
            selected.map((s, i) => {
              return { student: s.id, puzzles: drafts[personal ? i : 0].items.map((p) => p.raw) }
            }),
          ),
        )
      const response = await fetch('/routes/homework', { method: 'POST', body: form })
      const result = await response.json()
      if (!response.ok) throw Error(result.error || 'Check your selection.')
      say(
        'Sent to ' +
          result.sent +
          (result.sent === 1 ? ' student.' : ' students.') +
          (result.skipped ? ' Already assigned to ' + result.skipped + '.' : ''),
      )
      finish(true)
    } catch (e) {
      say(e instanceof Error ? e.message : 'Unable to send. Retry this preview.')
    } finally {
      work(false)
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v && !busy) close()
      }}
    >
      <DialogContent className="max-h-[92dvh] w-[96vw] overflow-y-auto sm:max-w-4xl">
        <DialogTitle>
          {sent
            ? 'Homework sent'
            : current
              ? title
              : custom
                ? 'Your position'
                : picked.length
                  ? 'Manual homework'
                  : 'Auto-pick homework'}
        </DialogTitle>
        <DialogDescription>
          {selected.length} student{selected.length === 1 ? '' : 's'} · {count} puzzle
          {count === 1 ? '' : 's'} each · {personal ? 'Personalised' : 'Common set'} ·{' '}
          {custom ? 'Coach review' : shared ? 'Academy library' : 'My library'}
        </DialogDescription>
        {message && (
          <p role="status" className="rounded-xl bg-emerald-500/10 p-3">
            {message}
          </p>
        )}
        {sent ? (
          <Link href="/coach/students?tab=homework" className="underline">
            View homework tracker
          </Link>
        ) : (
          <fieldset disabled={busy} className="min-w-0 space-y-4 text-sm">
            {!current ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label>
                    Homework title
                    <input className={input} value={title} onChange={(e) => name(e.target.value)} />
                  </label>
                  <label>
                    Due date
                    <input
                      className={input}
                      type="date"
                      value={due}
                      onChange={(e) => date(e.target.value)}
                    />
                  </label>
                </div>
                {custom && (
                  <label className="block">
                    Question for the student
                    <input
                      className={input}
                      value={question}
                      onChange={(e) => ask(e.target.value)}
                    />
                  </label>
                )}
                <strong>Groups and students</strong>
                <div className="flex flex-wrap gap-2">
                  {labels.map((g) => (
                    <button
                      className={chip}
                      key={g}
                      aria-pressed={groups.includes(g)}
                      onClick={() => setGroups(toggle(groups, g))}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <div className="grid max-h-40 gap-2 overflow-auto sm:grid-cols-3">
                  {roster.map((p) => (
                    <button
                      key={p.id}
                      className={chip}
                      aria-pressed={selected.includes(p)}
                      disabled={p.groups.some((g) => groups.includes(g))}
                      onClick={() => setDirect(toggle(direct, p.id))}
                    >
                      {p.name} · {p.rating || 'Unrated'}
                    </button>
                  ))}
                </div>
                {!picked.length && (
                  <>
                    <div className="flex gap-2">
                      {['Common set', 'Personalised'].map((s, i) => (
                        <button
                          key={s}
                          className={chip}
                          aria-pressed={personal === !!i}
                          onClick={() => mode(!!i)}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    <p className="text-muted-foreground">
                      {personal
                        ? 'Each student gets a separate set near their own rating.'
                        : 'Everyone gets the same puzzles near the group average.'}{' '}
                      The range allows puzzles above and below the target rating.
                    </p>
                    <div className="grid gap-3 rounded-xl bg-muted/60 p-4 sm:grid-cols-4">
                      <label>
                        Puzzles each
                        <input
                          className={input}
                          type="number"
                          min="1"
                          max="50"
                          value={count}
                          onChange={(e) => amount(+e.target.value)}
                        />
                      </label>
                      <label>
                        Difficulty range
                        <select
                          className={input}
                          value={range}
                          onChange={(e) => width(+e.target.value)}
                        >
                          {[100, 300, 600, 1000, 10000].map((r, i) => (
                            <option key={r} value={r}>
                              {
                                [
                                  'Close match (100)',
                                  'Standard (300)',
                                  'Wider (600)',
                                  'Broad (1000)',
                                  'All ratings',
                                ][i]
                              }
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Theme
                        <ThemeMenu className={input} value={focus} onChange={theme} />
                      </label>
                      {!personal && (
                        <label>
                          Group rating
                          <input
                            type="number"
                            className={input}
                            value={common}
                            onChange={(e) => setTargets({ ...targets, common: +e.target.value })}
                          />
                        </label>
                      )}
                    </div>
                    {selected.some((p) => !p.rating) && (
                      <p role="alert" className="rounded-lg bg-amber-400/15 p-3">
                        Unrated students use the lowest matching group level. Check targets below.
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {labels
                        .filter((g) => selected.some((p) => !p.rating && p.groups.includes(g)))
                        .map((g) => (
                          <label key={g}>
                            {g}
                            <select
                              value={level(g)}
                              className={input}
                              onChange={(e) => {
                                const v = { ...ratings, [g]: +e.target.value }
                                setRatings(v)
                                localStorage.setItem(storageKey, JSON.stringify(v))
                              }}
                            >
                              <option value="0">Choose level</option>
                              {levels.map(([l, r]) => (
                                <option key={r} value={r}>
                                  {l} · {r}
                                </option>
                              ))}
                            </select>
                          </label>
                        ))}
                    </div>
                    {personal && (
                      <div className="grid gap-2 sm:grid-cols-3">
                        {selected.map((p) => (
                          <label key={p.id}>
                            {p.name} · Target
                            <input
                              type="number"
                              className={input}
                              value={target(p)}
                              onChange={(e) => setTargets({ ...targets, [p.id]: +e.target.value })}
                            />
                            {weaknesses(p)
                              .map(([t]) => t)
                              .join(', ')}
                          </label>
                        ))}
                      </div>
                    )}
                    <label className="block">
                      <input type="checkbox" checked={adaptive} onChange={() => adapt(!adaptive)} />{' '}
                      Prioritise weak themes · below 60% on at least 3 first attempts
                    </label>
                  </>
                )}
                {!custom && (
                  <label className="block">
                    <input type="checkbox" checked={repeat} onChange={() => allow(!repeat)} /> Allow
                    previously assigned puzzles
                  </label>
                )}
                <Button onClick={generate}>Preview homework</Button>
              </>
            ) : (
              <>
                <p>
                  {personal
                    ? 'Choose a student to check their set.'
                    : 'Everyone receives the same puzzles.'}
                </p>
                {personal && (
                  <div className="flex flex-wrap gap-2">
                    {drafts.map((d, i) => (
                      <button
                        className={chip}
                        aria-pressed={index === i}
                        key={i}
                        onClick={() => {
                          view(i)
                          show(0)
                        }}
                      >
                        {d.people[0].name} · {d.items.length}/{count}
                      </button>
                    ))}
                  </div>
                )}
                {incomplete && (
                  <p role="alert">
                    Some sets are short or contain repeats. Change options to widen the range or
                    allow repeats.
                  </p>
                )}
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    {active && <HomeworkPuzzleBoard compact interactive={false} fen={active.fen} />}
                  </div>
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {current.items.map((p, i) => (
                        <button
                          key={p.id}
                          className={chip}
                          aria-pressed={pos === i}
                          onClick={() => show(i)}
                        >
                          {i + 1}
                          {previous(current, p) ? ' · Repeat' : ''}
                        </button>
                      ))}
                    </div>
                    {active && (
                      <>
                        <strong className="block">
                          {custom ? question : 'Rating ' + active.rating + ' · #' + active.id}
                        </strong>
                        <p>{active.themes.map(themeName).join(' · ')}</p>
                        <p>
                          {custom
                            ? 'You will review the student’s move and explanation yourself.'
                            : active.solution}
                        </p>
                        {!!current.alternates.length && (
                          <Button
                            variant="outline"
                            onClick={() =>
                              review(
                                drafts.map((d) =>
                                  d === current
                                    ? {
                                        ...d,
                                        items: d.items.map((p, i) =>
                                          i === pos ? d.alternates[0] : p,
                                        ),
                                        alternates: [...d.alternates.slice(1), active],
                                      }
                                    : d,
                                ),
                              )
                            }
                          >
                            Replace puzzle
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      review([])
                      say('')
                    }}
                  >
                    Change options
                  </Button>
                  {!picked.length && (
                    <Button variant="outline" onClick={generate}>
                      Shuffle
                    </Button>
                  )}
                  <Button disabled={incomplete} onClick={send}>
                    Send to {selected.length} student{selected.length === 1 ? '' : 's'}
                  </Button>
                </div>
              </>
            )}
          </fieldset>
        )}
      </DialogContent>
    </Dialog>
  )
}
