'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { localDB } from '@/lib/db'
import { listPortalEntries, savePortalEntry } from '@/lib/db/portal'
import { lessonPositions, type Lesson } from '@/lib/chess/classroom-lesson'

export function LessonLibrary({
  userId,
  load,
  busy,
  endpoint,
  attendees,
}: {
  endpoint: string
  attendees: { id: string; name: string }[]
  userId: string
  load: (fen: string, replay?: boolean) => void
  busy: boolean
}) {
  const identity = { owner: userId, portal: 'coach' as const }
  const [items, setItems] = useState<Lesson[]>([])
  const [line, setLine] = useState<ReturnType<typeof lessonPositions>>([])
  const [ply, setPly] = useState(0)
  const [message, setMessage] = useState('')
  const [title, setTitle] = useState('')
  const [provider, setProvider] = useState('lichess')
  const [profile, setProfile] = useState('')
  const [external, setExternal] = useState<Lesson[]>([])
  const [query, setQuery] = useState('')

  async function refresh() {
    setMessage('Reading this browser…')
    try {
      const [puzzles, games, imported, played] = await Promise.all([
        localDB.cachedPuzzles.orderBy('cachedAt').reverse().toArray(),
        listPortalEntries({ owner: 'public-games', portal: 'coach' }, 'snapshot').toArray(),
        listPortalEntries(identity, 'preference')
          .filter((row) => row.key.startsWith('lesson:'))
          .toArray(),
        localDB.playedGamesHistory.orderBy('savedAt').reverse().toArray(),
      ])
      setItems([
        ...puzzles.map((p) => ({ title: 'Puzzle · ' + p.title, fen: p.fen })),
        ...[...imported, ...games]
          .sort((a, b) => b.savedAt - a.savedAt)
          .map((row) => row.data as Lesson),
        ...played
          .filter((g) => g.guest && (g.pgn || g.finalFen))
          .map((g) => ({
            title: 'Guest game · ' + g.datePlayed,
            pgn: g.pgn,
            fen: g.pgn ? undefined : g.finalFen,
          })),
      ])
      setMessage('')
    } catch {
      setMessage('Cannot read browser storage. You can still use the board.')
    }
  }

  function select(item: Lesson) {
    try {
      const positions = lessonPositions(item)
      setLine(positions)
      setTitle(item.title)
      setPly(0)
      load(positions[0].fen)
      setMessage('')
      return true
    } catch {
      setMessage('Cannot read this position or game. Try a single valid PGN.')
      return false
    }
  }

  function jump(index: number) {
    setPly(index)
    load(line[index].fen, true)
  }

  const matches = items.filter((item) => item.title.toLowerCase().includes(query.toLowerCase()))
  return (
    <details
      className="rounded-lg border p-3 text-sm"
      onToggle={(event) => {
        if (event.currentTarget.open) void refresh()
      }}
    >
      <summary className="cursor-pointer font-semibold">Local puzzles &amp; games</summary>
      <fieldset disabled={busy} className="mt-3 min-w-0 space-y-2">
        <p className="text-muted-foreground">
          Open a daily puzzle or public tournament game in this browser to save it here. Guest games
          are shared across this browser.
        </p>
        <input
          className="w-full rounded border bg-background p-2"
          placeholder="Search saved lessons"
          aria-label="Search saved lessons"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="w-full rounded border bg-background p-2"
          aria-label="Load a lesson"
          value=""
          onChange={(e) => select(matches[Number(e.target.value)])}
        >
          <option disabled value="">
            {matches.length ? 'Choose a lesson (' + matches.length + ')' : 'No matching lessons'}
          </option>
          {matches.map((item, i) => (
            <option key={i} value={i}>
              {item.title}
            </option>
          ))}
        </select>
        <label className="block">
          Import one PGN from this device
          <input
            className="block w-full text-xs"
            type="file"
            accept=".pgn"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              if (file.size > 150000) return setMessage('Choose a PGN under 150 KB.')
              try {
                const item = { title: file.name, pgn: await file.text() }
                if (!select(item)) return
                await savePortalEntry(identity, 'lesson:' + file.name, 'preference', item)
                await refresh()
              } catch {
                setMessage('Could not read or save the local file.')
              }
            }}
          />
        </label>
        <details>
          <summary className="cursor-pointer">Review a public student game</summary>
          <label>
            Synced games of an attendee
            <select
              className="w-full rounded border bg-background p-2"
              value=""
              onChange={async (e) => {
                const student = e.target.value
                setExternal([])
                try {
                  const res = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'archive', student }),
                  })
                  if (!res.ok) throw Error()
                  const data = await res.json()
                  setExternal(data.games)
                  setMessage(
                    data.games.length
                      ? 'Select a game below.'
                      : 'No synced moves yet. Load a public game or import PGN.',
                  )
                } catch {
                  setMessage('Archive unavailable. Use PGN instead.')
                }
              }}
            >
              <option value="" disabled>
                Choose a student
              </option>
              {attendees.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <p>
            Use an authorised public username. Only the position is shared. Select the move before a
            mistake to ask for a better move.
          </p>
          <select
            className="rounded bg-background p-2"
            aria-label="Game provider"
            value={provider}
            onChange={(e) => {
              setExternal([])
              setProvider(e.target.value)
            }}
          >
            <option value="lichess">Lichess</option>
            <option value="chess-com">Chess.com</option>
          </select>
          <input
            className="w-full rounded border bg-background p-2"
            aria-label="Public username"
            value={profile}
            maxLength={30}
            onChange={(e) => {
              setExternal([])
              setProfile(e.target.value)
            }}
          />
          <Button
            variant="outline"
            disabled={!profile.trim()}
            onClick={async () => {
              setMessage('Loading games…')
              try {
                const res = await fetch(
                  '/api/games/external?' +
                    new URLSearchParams({ provider, username: profile.trim() }),
                )
                const data = await res.json()
                if (!res.ok) throw Error(data.error)
                setExternal(data.games)
                setMessage(data.games.length ? '' : 'No games. Import a PGN instead.')
              } catch {
                setMessage('Cannot load games. Try a PGN instead.')
              }
            }}
          >
            Load recent games
          </Button>
          {external.length > 0 && (
            <select
              aria-label="Recent games"
              className="w-full bg-background p-2"
              value=""
              onChange={(e) => select(external[+e.target.value])}
            >
              <option value="" disabled>
                Choose a game
              </option>
              {external.map((g, i) => (
                <option key={i} value={i}>
                  {g.title}
                </option>
              ))}
            </select>
          )}
        </details>
        {message && <p role="status">{message}</p>}
        {title && <p className="break-words font-medium">{title}</p>}
        {line.length > 1 && (
          <div className="flex gap-1">
            <Button size="sm" variant="outline" disabled={!ply} onClick={() => jump(ply - 1)}>
              Back
            </Button>
            <select
              className="min-w-0 flex-1 rounded border bg-background"
              aria-label="Game move"
              value={ply}
              onChange={(e) => jump(Number(e.target.value))}
            >
              {line.map((step, i) => (
                <option key={i} value={i}>
                  {step.label}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="outline"
              disabled={ply === line.length - 1}
              onClick={() => jump(ply + 1)}
            >
              Next
            </Button>
          </div>
        )}
        <p>Share the starting position, then turn on automatic sharing to replay moves live.</p>
      </fieldset>
    </details>
  )
}
