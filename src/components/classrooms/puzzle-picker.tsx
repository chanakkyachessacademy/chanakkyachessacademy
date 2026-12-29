'use client'
import { useEffect, useState, useRef } from 'react'
import { Puzzle } from 'lucide-react'
import { browse, defaults, puzzleSearch } from '@/lib/chess/library-db'
import { sharedPage } from '@/app/(frontend)/puzzle-library/staff'
import { mateExamples } from '@/lib/mate-examples'
type Item = { title: string; fen: string; solution: string }
export function PuzzlePicker({
  userId,
  load,
}: {
  userId: string
  load: (fen: string, solution: string) => void
}) {
  const [source, choose] = useState('Ready-made'),
    [open, toggle] = useState(false),
    [q, search] = useState('')
  const [items, list] = useState<Item[]>([]),
    [message, say] = useState(''),
    [selected, pick] = useState('')
  const [pages, page] = useState<[number, string][]>([]),
    [next, more] = useState<[number, string]>()
  const cached = useRef<{ page: number; data: Awaited<ReturnType<typeof sharedPage>> } | null>(null)
  async function shared(n: number) {
    if (cached.current?.page === n) return cached.current.data
    const data = await sharedPage(n)
    cached.current = { page: n, data }
    return data
  }
  useEffect(() => {
    if (!open) {
      cached.current = null
      return
    }
    const control = new AbortController()
    const signal = control.signal
    list([])
    more(undefined)
    say('Loading puzzles…')
    async function read() {
      const cursor = pages.at(-1)
      if (source === 'Ready-made')
        return mateExamples
          .map((p, i) => ({ ...p, title: 'Mate in one · ' + (i + 1) }))
          .filter((p) => p.title.toLowerCase().includes(q.toLowerCase()))
      const rows =
        source === 'My puzzles'
          ? await browse(userId, defaults, cursor, signal, q).then(({ rows }) => {
              const last = rows[11]
              if (!signal.aborted && rows.length > 12) more([last.rating, last.id])
              return rows.slice(0, 12)
            })
          : await shared(cursor?.[0] || 1).then((r) => {
              if (!signal.aborted && r.next) more([r.next, ''])
              return r.rows.filter((p) => puzzleSearch(p, q))
            })
      return rows.map((p) => ({
        title: p.rating + ' · ' + p.themes.slice(0, 3).join(' · ') + ' · #' + p.id,
        fen: p.fen,
        solution: p.solution,
      }))
    }
    const timer = setTimeout(
      () =>
        void read()
          .then((result) => {
            if (signal.aborted) return
            list(result)
            say(
              result.length
                ? ''
                : source === 'My puzzles'
                  ? 'No matches. Import puzzles on this device in Puzzle Library.'
                  : 'No matches on this page.',
            )
          })
          .catch(() => {
            if (!signal.aborted) say('Could not open this library. Try another source.')
          }),
      200,
    )
    return () => {
      control.abort()
      clearTimeout(timer)
    }
  }, [source, open, q, pages, userId])
  return (
    <details
      name="teaching-library"
      className="rounded-xl border bg-card p-3 text-sm text-card-foreground"
      onToggle={(e) => toggle(e.currentTarget.open)}
    >
      <summary className="cursor-pointer font-semibold">
        <Puzzle className="mr-2 inline size-4 text-primary" />
        Puzzle library
      </summary>
      <div className="mt-3 grid grid-cols-1 gap-2">
        <select
          aria-label="Puzzle source"
          className="rounded-lg border bg-background p-2"
          value={source}
          onChange={(e) => {
            choose(e.target.value)
            search('')
            page([])
            pick('')
          }}
        >
          {['Ready-made', 'My puzzles', 'Academy shared'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <input
          type="search"
          aria-label="Find a puzzle"
          className="rounded-lg border bg-background p-2"
          value={q}
          placeholder={
            source === 'Ready-made'
              ? 'Find by number'
              : source === 'My puzzles'
                ? 'Theme or #ID'
                : 'Search this page'
          }
          onChange={(e) => {
            search(e.target.value)
            page([])
          }}
        />
        <div className="max-h-44 space-y-1 overflow-auto">
          {items.map((item) => (
            <button
              key={item.fen + item.title}
              aria-pressed={selected === item.fen}
              className="block w-full rounded-lg border p-2 text-left hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary/10"
              onClick={() => {
                pick(item.fen)
                load(item.fen, item.solution.split(' ')[0])
              }}
            >
              <strong className="block break-words">{item.title}</strong>
              <span className="text-xs text-muted-foreground">
                {item.fen.split(' ')[1] === 'w' ? 'White' : 'Black'} to move
              </span>
            </button>
          ))}
        </div>
        {message && <p role="status">{message}</p>}
        {(pages.length > 0 || next) && (
          <div className="flex justify-between">
            <button disabled={!pages.length} onClick={() => page(pages.slice(0, -1))}>
              Previous page
            </button>
            <button disabled={!next} onClick={() => next && page([...pages, next])}>
              Next page
            </button>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Choose a puzzle and share the position. In Ask the class, check the first move before
          starting the timer.
        </p>
        <a
          href="/coach/puzzle-library"
          target="_blank"
          rel="noopener"
          className="text-primary underline"
        >
          Manage puzzles ↗
        </a>
      </div>
    </details>
  )
}
