'use client'
import { ThemeMenu, themeName } from './theme-menu'
import { useState, useRef, useEffect } from 'react'
import {
  batchLimit,
  type Job,
  browse,
  puzzleSearch,
  matches,
  defaults,
  warningLimit,
  type Filters,
} from '@/lib/chess/library-db'
import { columns, level, type Entry } from '@/lib/chess/lichess'
import { publishPuzzle } from '@/app/(frontend)/puzzle-library/publish'
import { HomeworkPuzzleBoard } from './homework-puzzle-board'
import { Button } from '@/components/ui/button'

export function PuzzleLibrary({
  user,
  onAdd,
  remaining = 50,
  shared,
  actionLabel,
}: {
  user: string
  onAdd?: (items: Entry[]) => void
  remaining?: number
  shared?: Entry[]
  actionLabel?: string
}) {
  const [query, search] = useState('')
  const [filters, set] = useState<Filters>(defaults)
  const [customLimit, cap] = useState<string>()
  const [file, pick] = useState<File>()
  const [status, say] = useState('')
  const [busy, work] = useState(false)
  const [publishing, publish] = useState(false)
  const [version, refresh] = useState(0)
  const [pages, page] = useState<[number, string][]>([])
  const [results, show] = useState<{ count: number; rows: Entry[] }>({ count: 0, rows: [] })
  const [selection, choose] = useState<Job['selection']>('auto')
  const [minPlays, setPlays] = useState(0)
  const [moves, setMoves] = useState(0)
  const maximum = selection === 'balanced' ? warningLimit : batchLimit
  const limit = customLimit ?? String(warningLimit)
  const [active, preview] = useState<Entry>()
  const [selected, select] = useState<Entry[]>([])
  const worker = useRef<Worker | null>(null)
  const invalid =
    filters.min < 0 ||
    filters.max < filters.min ||
    filters.max > 10000 ||
    Math.abs(filters.pop) > 100
  useEffect(
    () => () => {
      worker.current?.postMessage('cancel')
    },
    [],
  )
  useEffect(() => {
    if (invalid) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      const offset = pages.length * 12
      const lookup = shared
        ? Promise.resolve({
            count: shared.length,
            rows: shared
              .filter(
                (p) => matches(filters, p.rating, p.popularity, p.themes) && puzzleSearch(p, query),
              )
              .slice(offset, offset + 13),
          })
        : browse(user, filters, pages.at(-1), controller.signal, query)
      lookup
        .then((r) => {
          if (!controller.signal.aborted) {
            show(r)
            preview(r.rows[0])
          }
        })
        .catch(() => say('Cannot read the library. Check site storage permissions.'))
    }, 180)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [user, filters, pages, version, invalid, shared, query])
  function start() {
    if (!file) return
    const count = Number(limit)
    if (!Number.isSafeInteger(count) || count < 1 || count > maximum)
      return say('Choose between 1 and ' + maximum.toLocaleString() + ' new puzzles.')
    if (!Number.isSafeInteger(minPlays) || minPlays < 0)
      return say('Enter a nonnegative whole number of plays.')
    if (
      count > warningLimit &&
      !confirm(
        'Importing more than 10,000 puzzles may take several minutes. Keep this tab open. If space runs low, we’ll try up to 10,000 puzzles. Continue?',
      )
    )
      return
    work(true)
    say('Reading file…')
    function finish(message: string) {
      worker.current?.terminate()
      worker.current = null
      work(false)
      say(message)
      page([])
      refresh((n) => n + 1)
    }
    try {
      const w = new Worker(new URL('../../lib/chess/import.worker.ts', import.meta.url), {
        type: 'module',
      })
      worker.current = w
      w.onerror = () => finish('Import stopped. Retry with a smaller file.')
      w.onmessage = ({ data }) => (data.done ? finish(data.message) : say(data.message))
      w.postMessage({
        ...filters,
        user,
        file,
        limit: count,
        selection,
        minPlays,
        moves,
      } satisfies Job)
    } catch {
      finish('Cannot start import in this browser.')
    }
  }
  async function daily(p: Entry) {
    publish(true)
    try {
      let result = await publishPuzzle(p.raw)
      if (result.confirm) {
        if (
          !confirm('Replace today’s puzzle “' + result.title + '”? Existing attempts will be kept.')
        )
          return
        result = await publishPuzzle(p.raw, result.confirm)
      }
      say(result.confirm ? 'The daily puzzle changed. Please try again.' : result.title)
    } catch {
      say('Could not publish. Check your connection and staff access.')
    } finally {
      publish(false)
    }
  }
  const input = 'block w-full rounded-lg border bg-background px-3 py-2 text-sm'
  const rows = results.rows.slice(0, 12)
  const last = rows.at(-1)
  return (
    <section className="my-4 space-y-4 rounded-2xl border bg-card p-5 text-sm shadow-sm text-card-foreground">
      <div className="flex flex-wrap justify-between gap-2">
        <strong>
          {results.count.toLocaleString()} {shared ? 'shared puzzles' : 'local puzzles'}
        </strong>
        <a
          href="https://database.lichess.org/#puzzles"
          target="_blank"
          rel="noreferrer"
          className="rounded-lg bg-emerald-800 px-4 py-2 font-semibold text-white"
        >
          Download puzzles from Lichess ↗
        </a>
      </div>
      <div className="flex items-end gap-2">
        <label className="flex-1 font-medium">
          Search saved puzzles
          <input
            type="search"
            className={input + ' mt-1'}
            placeholder="Puzzle ID, theme or opening"
            value={query}
            onChange={(e) => {
              search(e.target.value)
              page([])
            }}
          />
        </label>
        <button
          type="button"
          className="rounded-lg border px-3 py-2"
          onClick={() => {
            search('')
            set(defaults)
            page([])
          }}
        >
          Reset filters
        </button>
      </div>
      <p className="text-xs text-muted-foreground">
        Use # followed by the exact puzzle ID for a quick lookup. Search only filters saved puzzles.
      </p>
      <div className="flex flex-wrap gap-2" aria-label="Rating presets">
        {(
          [
            ['All levels', 0, 10000],
            ['Beginner', 0, 999],
            ['Intermediate', 1000, 1599],
            ['Advanced', 1600, 2199],
            ['Grandmaster', 2200, 10000],
          ] as const
        ).map(([label, min, max]) => (
          <button
            type="button"
            key={label}
            disabled={busy}
            aria-pressed={filters.min === min && filters.max === max}
            className="rounded-full border px-3 py-1.5 text-xs aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            onClick={() => {
              set({ ...filters, min, max })
              page([])
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <fieldset disabled={busy} className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {(['min', 'max', 'pop'] as const).map((key, i) => (
          <label key={key}>
            {['Min rating', 'Max rating', 'Min popularity'][i]}
            <input
              className={input}
              type="number"
              min={i === 2 ? -100 : 0}
              max={i === 2 ? 100 : 10000}
              value={filters[key]}
              onChange={(e) => {
                set({ ...filters, [key]: Number(e.target.value) })
                page([])
              }}
            />
          </label>
        ))}
        <label>
          Theme
          <ThemeMenu
            className={input}
            value={filters.theme}
            onChange={(theme) => {
              set({ ...filters, theme })
              page([])
            }}
          />
        </label>
      </fieldset>
      {invalid && <p role="alert">Use ratings from 0 to 10,000 and popularity from −100 to 100.</p>}
      {!shared && (
        <details open={!results.count} className="rounded-xl bg-muted/50 p-3">
          <summary className="cursor-pointer font-semibold">Import Lichess CSV or CSV.ZST</summary>
          <p className="my-2">
            On the Lichess download page, choose <strong>lichess_db_puzzle.csv.zst</strong>. Select
            that file here directly, or use an extracted .csv file.
          </p>
          <details className="my-3 rounded-lg border bg-background p-3">
            <summary className="cursor-pointer font-medium">CSV format and required fields</summary>
            <div className="mt-3 space-y-3">
              <a href="/lichess-puzzle-example.csv" download className="underline">
                Download an example CSV
              </a>
              <p>Use this exact header and one puzzle per line. Keep all 11 columns in order.</p>
              <code className="block break-all rounded bg-muted p-2 text-xs select-all">
                {columns}
              </code>
              <h3 className="font-semibold">Required values</h3>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  <strong>PuzzleId</strong> — 1–16 letters or digits. Preserve leading zeros.
                  Duplicate IDs are skipped.
                </li>
                <li>
                  <strong>FEN</strong> — the position before the opponent’s first move.
                </li>
                <li>
                  <strong>Moves</strong> — 2–64 legal UCI moves, separated by spaces, with an even
                  count. The first move sets up the board. The second starts the solution.
                </li>
                <li>
                  <strong>Rating</strong> — a whole number from 1 to 10,000.
                </li>
                <li>
                  <strong>RatingDeviation</strong> and <strong>NbPlays</strong> — nonnegative whole
                  numbers.
                </li>
                <li>
                  <strong>Popularity</strong> — an integer from −100 to 100.
                </li>
                <li>
                  <strong>Themes</strong> — space-separated tags such as{' '}
                  <code>mate mateIn2 middlegame</code>.
                </li>
                <li>
                  <strong>GameUrl</strong> — the original game link starting with{' '}
                  <code>https://lichess.org/</code>.
                </li>
              </ul>
              <h3 className="font-semibold">Values you can leave blank</h3>
              <p>
                <strong>OpeningTags</strong> holds opening names. <strong>DailyDate</strong> is the
                Lichess daily feature date in Unix milliseconds. If both are blank, end the row with
                two commas after the game link.
              </p>
            </div>
          </details>
          <div className="my-4 rounded-xl border border-emerald-600/25 bg-emerald-500/5 p-4">
            <h3 className="font-semibold">Add new puzzles only</h3>
            <p className="mt-1 text-sm">
              Reuse the same file. Existing Lichess IDs are skipped and your saved puzzles stay in
              this browser. Each import adds up to 50,000 new matches, subject to storage space.
            </p>
            <fieldset disabled={busy} className="my-4 grid gap-3 sm:grid-cols-3">
              <label>
                Selection
                <select
                  className={input}
                  value={selection}
                  onChange={(e) => {
                    const mode = e.target.value as Job['selection']
                    choose(mode)
                    if (mode === 'balanced' && Number(limit) > warningLimit)
                      cap(String(warningLimit))
                  }}
                >
                  <option value="auto">Automatic</option>
                  <option value="ordered">Next in file order</option>
                  <option value="balanced">Balanced by rating</option>
                </select>
              </label>
              <label>
                Minimum plays
                <input
                  className={input}
                  type="number"
                  min="0"
                  step="1"
                  value={minPlays}
                  onChange={(e) => setPlays(Number(e.target.value))}
                />
              </label>
              <label>
                Student moves
                <select
                  className={input}
                  value={moves}
                  onChange={(e) => setMoves(Number(e.target.value))}
                >
                  <option value={0}>Any length</option>
                  {Array.from({ length: 32 }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1} {i === 0 ? 'move' : 'moves'}
                    </option>
                  ))}
                </select>
              </label>
            </fieldset>
            <p className="text-xs text-muted-foreground">
              Rating, popularity and theme above also apply. Automatic balances up to 10,000 across
              rating bands. Larger batches follow file order.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {[1000, 10000, 25000, 50000].map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={busy || n > maximum}
                  aria-pressed={Number(limit) === n}
                  className="rounded-full border bg-background px-3 py-1.5 font-medium aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:opacity-40"
                  onClick={() => cap(String(n))}
                >
                  +{n.toLocaleString('en-US')}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm font-medium">
              Saved now: {results.count.toLocaleString()}{' '}
              {Number.isSafeInteger(Number(limit)) &&
                Number(limit) > 0 &&
                Number(limit) <= maximum && (
                  <>
                    {' '}
                    &middot; Up to {(results.count + Number(limit)).toLocaleString()} after import
                  </>
                )}
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <input
              aria-label="Lichess file"
              className="max-w-full py-2"
              type="file"
              accept=".csv,.zst"
              disabled={busy}
              onChange={(e) => pick(e.target.files?.[0])}
            />
            <label>
              New puzzles
              <input
                className={input}
                type="number"
                min="1"
                max={maximum}
                disabled={busy}
                value={limit}
                onChange={(e) => cap(e.target.value)}
              />
            </label>

            {busy ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  worker.current?.postMessage('cancel')
                  say('Cancelling…')
                }}
              >
                Cancel
              </Button>
            ) : (
              <Button type="button" disabled={!file || invalid} onClick={start}>
                Import
              </Button>
            )}
          </div>
        </details>
      )}
      <p className="font-medium" role="status">
        {status}{' '}
        {status.startsWith('Published') && (
          <a href="/puzzles" target="_blank" rel="noreferrer" className="ml-2 underline">
            View public daily puzzle
          </a>
        )}
      </p>
      {onAdd && (
        <Button type="button" disabled={!selected.length} onClick={() => onAdd(selected)}>
          {actionLabel || 'Add selected to homework'} ({selected.length}/{remaining})
        </Button>
      )}
      {results.count > 0 && !rows.length && (
        <p>No matches. Check the search or reset the filters.</p>
      )}
      {selected.length > 0 && (
        <button type="button" className="ml-3 underline" onClick={() => select([])}>
          Clear selection
        </button>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          {rows.map((p) => {
            const checked = selected.some((s) => s.id === p.id)
            return (
              <div
                key={p.id}
                className={
                  'flex items-center gap-2 border-b px-2 ' +
                  (active?.id === p.id ? 'bg-primary/10' : '')
                }
              >
                {onAdd && (
                  <input
                    type="checkbox"
                    aria-label={'Select ' + p.id}
                    checked={checked}
                    disabled={!checked && selected.length >= remaining}
                    onChange={() =>
                      select(checked ? selected.filter((s) => s.id !== p.id) : [...selected, p])
                    }
                  />
                )}
                <button
                  type="button"
                  className="min-w-0 flex-1 py-2 text-left"
                  onClick={() => preview(p)}
                >
                  <strong>{p.rating}</strong> · {level(p.rating)} · {p.id}
                  <span className="block truncate text-xs text-muted-foreground">
                    {p.themes.map(themeName).join(' · ')}
                  </span>
                </button>
              </div>
            )
          })}
          {last && (
            <div className="mt-3 flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                disabled={!pages.length}
                onClick={() => page(pages.slice(0, -1))}
              >
                Previous
              </Button>
              {pages.length + 1}
              <Button
                type="button"
                variant="outline"
                disabled={results.rows.length <= 12}
                onClick={() => page([...pages, [last.rating, last.id]])}
              >
                Next
              </Button>
            </div>
          )}
        </div>
        {active && (
          <div key={active.id} className="min-w-0 space-y-3">
            <strong>
              {active.fen.split(' ')[1] === 'w' ? 'White' : 'Black'} to move · {active.id}
            </strong>
            <HomeworkPuzzleBoard fen={active.fen} compact />
            <details>
              <summary className="cursor-pointer">Show solution</summary>
              {active.solution}
            </details>
            <p>
              {active.themes.map(themeName).join(' · ')} · Popularity {active.popularity} ·{' '}
              {active.raw[6]} plays
            </p>
            <Button type="button" disabled={publishing} onClick={() => daily(active)}>
              Set Puzzle of the Day
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}
