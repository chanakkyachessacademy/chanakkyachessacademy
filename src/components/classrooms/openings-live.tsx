'use client'
import { useState } from 'react'
import { BookOpen } from 'lucide-react'
import { listPortalEntries } from '@/lib/db/portal'
import type { Book } from '@/lib/openings/study'
import { catalog, matches } from '@/lib/openings/explore'
import { getPortalEntry } from '@/lib/db/portal'
import { parseChapter, position, type Chapter, type Line } from '@/lib/openings/study'
export function OpeningsLive({
  userId,
  load,
}: {
  userId: string
  load: (fen: string, step: boolean) => void
}) {
  const [q, search] = useState(''),
    [books, setBooks] = useState<Book[]>([]),
    [rows, set] = useState<Line[]>([]),
    [ch, pick] = useState<Chapter>(),
    [path, go] = useState<number[]>([]),
    [message, say] = useState('')
  function jump(c: Chapter, p: number[], step = false) {
    pick(c)
    go(p)
    load(position(c, p).game.fen(), step)
  }
  const node = ch && position(ch, path).node
  return (
    <details
      name="teaching-library"
      className="rounded-xl border bg-card p-3 text-sm text-card-foreground"
      onToggle={(e) => {
        if (e.currentTarget.open) {
          void Promise.all([
            import('@/lib/openings/courses'),
            listPortalEntries({ owner: userId, portal: 'coach' }, 'preference')
              .filter((row) => row.key.startsWith('opening:book:'))
              .toArray()
              .catch(() => []),
          ]).then(([courses, items]) =>
            setBooks([
              ...items.map((row) => (row.data as { book: Book }).book),
              ...courses.curriculum(),
            ]),
          )
          void catalog()
            .then(set)
            .catch(() => say('Catalogue unavailable'))
        }
      }}
    >
      <summary className="cursor-pointer font-semibold">
        <BookOpen className="mr-2 inline size-4 text-primary" />
        Opening academy
      </summary>
      <div className="mt-3 grid grid-cols-1 gap-2">
        <select
          className="w-full rounded-lg border bg-background p-2"
          aria-label="Course chapter"
          value=""
          onChange={(e) => {
            const [i, j] = e.target.value.split(':').map(Number)
            jump(books[i].chapters[j], [])
          }}
        >
          <option disabled value="">
            Courses &amp; saved studies
          </option>
          {books.map((b, i) => (
            <optgroup key={i} label={b.title}>
              {b.chapters.map((c, j) => (
                <option key={j} value={i + ':' + j}>
                  {c.title}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <a className="underline" target="_blank" rel="noopener" href="/coach/openings">
          Prepare an opening ↗
        </a>
        <button
          className="rounded border p-2"
          onClick={async () => {
            const saved = await getPortalEntry<{ ch: Chapter; path: number[] }>(
              { owner: userId, portal: 'coach' },
              'opening:live',
            )
            if (saved) {
              jump(saved.data.ch, saved.data.path)
              say('')
            } else say('Choose Teach live in Opening academy first.')
          }}
        >
          Load prepared chapter
        </button>
        <input
          className="rounded border bg-background p-2"
          placeholder="Find opening or ECO"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select
          className="min-w-0 rounded border bg-background p-2"
          aria-label="Choose opening"
          value=""
          onChange={(e) => {
            const r = rows[Number(e.target.value)]
            jump(parseChapter(r[1], r[2]), [])
          }}
        >
          <option value="" disabled>
            Choose opening
          </option>
          {rows
            .filter((r) => matches(r, q))
            .slice(0, 50)
            .map((r) => (
              <option key={r[2]} value={rows.indexOf(r)}>
                {r[0]} · {r[1]}
              </option>
            ))}
        </select>
        {message}
        {ch && node && (
          <>
            <strong>{ch.title}</strong>
            <p className="break-words text-muted-foreground">{node.note || ch.root.note}</p>
            <p className="break-words font-medium">
              {position(ch, path).game.history().join(' ') || 'Starting position'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button disabled={!path.length} onClick={() => jump(ch, path.slice(0, -1), true)}>
                ← Back
              </button>
              {node.next.map((m, i) => (
                <button
                  className="rounded border p-2"
                  key={i}
                  onClick={() => jump(ch, [...path, i], true)}
                >
                  {m.san}
                </button>
              ))}
            </div>
            <small>Share once to sync moves and Back. Pause for a private preview. Students see only the main board.</small>
          </>
        )}
      </div>
    </details>
  )
}
