'use client'

import { useState, useTransition, useSyncExternalStore } from 'react'
import { ChevronDown, Trophy, CalendarDays, Users, Swords, SlidersHorizontal } from 'lucide-react'
import { pairingFormats, type PairingFormat } from '@/lib/chess/tournament-pairings'

const subscribe = () => () => {}
const formats = {
  swiss: ['Swiss', 'Players with similar scores meet each round.'],
  'round-robin': ['Round robin', 'Everyone plays each opponent once.'],
  knockout: ['Knockout', 'Winners advance until one player remains.'],
  arena: ['Arena', 'Players compete within a fixed time limit.'],
}
const field = 'mt-1 block w-full min-w-0 rounded-lg border bg-background p-2.5 text-foreground'
const heading = 'flex items-center gap-2 text-base font-bold'
const secondary = 'academy-action rounded-lg bg-muted px-3 py-2 text-foreground disabled:opacity-50'

export function EventForm({
  students,
  fields,
  create,
}: {
  students: { id: string; name: string }[]
  fields: readonly (readonly [string, string, number, number, number])[]
  create: (data: FormData) => Promise<string>
}) {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [online, setOnline] = useState(true)
  const [format, setFormat] = useState<PairingFormat>('swiss')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(new Set<string>())
  const [onlySelected, setOnlySelected] = useState(false)
  const [open, setOpen] = useState(false)
  const visible = students.filter(
    (s) =>
      (!onlySelected || selected.has(s.id)) &&
      s.name.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const remaining = visible.filter((s) => !selected.has(s.id))
  const count = selected.size
  const registration = count < 2 || open
  const specific = { swiss: 'rounds', arena: 'duration', knockout: 'tie', 'round-robin': '' }[
    format
  ]
  return (
    <details
      suppressHydrationWarning
      className="group rounded-2xl border border-primary/30 bg-card text-foreground shadow-sm"
    >
      <summary className="flex cursor-pointer list-none items-center gap-4 rounded-2xl bg-gradient-to-r from-primary/15 to-transparent p-5 font-semibold">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Trophy size={22} />
        </span>
        <span>
          <span className="block text-lg font-bold">Create student tournament</span>
          <span className="mt-1 block text-sm font-normal text-muted-foreground">
            Start with a roster or share a registration link.
          </span>
        </span>
        <ChevronDown className="ml-auto group-open:rotate-180" size={18} />
      </summary>
      {!ready && (
        <p role="status" className="p-4">
          Loading tournament setup…
        </p>
      )}
      <form
        hidden={!ready}
        method="post"
        className="grid min-w-0 gap-6 border-t p-4 text-sm sm:p-6"
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          data.delete('player')
          selected.forEach((id) => data.append('player', id))
          setError('')
          startTransition(async () => {
            setError(await create(data))
          })
        }}
      >
        <fieldset disabled={!ready || pending} className="grid min-w-0 gap-6 border-0 p-0">
          <section className="grid gap-4 sm:grid-cols-2">
            <div className={heading + ' sm:col-span-2'}>
              <CalendarDays size={19} className="text-primary" />
              1. Tournament details
            </div>
            <label>
              Tournament name
              <input
                className={field}
                name="name"
                required
                maxLength={100}
                placeholder="Saturday Rapid Cup"
              />
            </label>
            <label className="min-w-0">
              Start date and time (IST)
              <input className={field} type="datetime-local" name="date" required />
            </label>
            <label>
              Venue type
              <select
                name="mode"
                className={field}
                onChange={(e) => setOnline(e.target.value === 'online')}
              >
                <option value="online">Online</option>
                <option value="offline">In person</option>
              </select>
            </label>
            {!online && (
              <label>
                Venue
                <input className={field} name="venue" placeholder="Academy" />
                <span className="mt-2 block text-sm text-muted-foreground">
                  Students play on physical boards. A coach or admin can print pairings and enter
                  scores.
                </span>
              </label>
            )}
          </section>
          <section className="grid gap-3 border-t pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className={heading}>
                <Users size={19} className="text-primary" />
                2. Choose students
              </div>
              <span aria-live="polite" className="rounded-full bg-muted px-3 py-1 font-medium">
                {count} / 64 selected
              </span>
            </div>
            {students.length ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    aria-label="Search students"
                    placeholder="Search students by name"
                    className={field + ' flex-1 basis-44'}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  <button
                    type="button"
                    className={secondary}
                    aria-pressed={onlySelected}
                    onClick={() => setOnlySelected(!onlySelected)}
                  >
                    {onlySelected ? 'Show all' : 'Selected only'}
                  </button>
                  {!onlySelected && (
                    <button
                      type="button"
                      className={secondary}
                      disabled={!remaining.length || remaining.length > 64 - count}
                      onClick={() =>
                        setSelected(new Set([...selected, ...remaining.map((s) => s.id)]))
                      }
                    >
                      {query.trim() ? 'Add matches' : 'Select all'} ({remaining.length})
                    </button>
                  )}
                  <button
                    type="button"
                    className={secondary}
                    disabled={!count}
                    onClick={() => {
                      setSelected(new Set())
                      setOnlySelected(false)
                    }}
                  >
                    Clear all
                  </button>
                </div>
                {remaining.length > 64 - count && !onlySelected && (
                  <span>
                    {count === 64
                      ? 'Player limit reached. Deselect a student to add another.'
                      : 'Narrow the search or select individual students to stay within 64 players.'}
                  </span>
                )}
                <div className="grid max-h-56 gap-1 overflow-y-auto rounded-xl border p-2 sm:grid-cols-2">
                  {visible.map((s) => (
                    <label
                      key={s.id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg p-3 hover:bg-muted has-[:checked]:bg-primary/10"
                    >
                      <input
                        type="checkbox"
                        className="size-4 shrink-0 accent-primary"
                        name="player"
                        value={s.id}
                        checked={selected.has(s.id)}
                        disabled={count >= 64 && !selected.has(s.id)}
                        onChange={(e) => {
                          const next = new Set(selected)
                          if (e.target.checked) next.add(s.id)
                          else next.delete(s.id)
                          setSelected(next)
                        }}
                      />
                      {s.name}
                    </label>
                  ))}
                  {!visible.length && (
                    <span role="status" className="p-3">
                      {onlySelected && !count
                        ? 'No students selected yet.'
                        : 'No matching students.'}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <span>
                No students in active batches. You can open registration now and add players later.
              </span>
            )}
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="registration"
                checked={registration}
                disabled={count < 2}
                onChange={(e) => setOpen(e.target.checked)}
              />
              Open registration
            </label>
            {count < 2 && (
              <span className="text-muted-foreground">
                You can add students after creation. With fewer than two players, registration opens
                automatically.
              </span>
            )}
          </section>
          <section className="grid gap-4 border-t pt-5">
            <div className={heading}>
              <Swords size={19} className="text-primary" />
              3. Format and rules
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {pairingFormats.map((f) => (
                <label
                  key={f}
                  className={
                    'flex cursor-pointer items-start gap-3 rounded-xl border p-3 ' +
                    (format === f ? 'border-primary bg-primary/10' : '')
                  }
                >
                  <input
                    type="radio"
                    name="pairingFormat"
                    value={f}
                    checked={format === f}
                    onChange={() => setFormat(f)}
                    className="mt-1 accent-primary"
                  />
                  <span>
                    <strong>{formats[f][0]}</strong>
                    <span className="mt-1 block text-muted-foreground">{formats[f][1]}</span>
                  </span>
                </label>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {fields.map(([name, label, value, min, max]) => {
                const applicable = ['minutes', 'increment', specific].includes(name)
                if (name === 'win' || name === 'draw') return null
                return (
                  <label key={name} hidden={!applicable}>
                    {label}
                    <input
                      className={field}
                      type="number"
                      required
                      disabled={!applicable}
                      name={name}
                      min={min}
                      max={max}
                      step={name === 'draw' ? 0.5 : 1}
                      defaultValue={value}
                    />
                  </label>
                )
              })}
            </div>
            <details className="rounded-lg border p-3">
              <summary className="flex cursor-pointer items-center gap-2 font-medium">
                <SlidersHorizontal size={16} />
                Scoring {online ? 'and walkovers' : ''}
                <ChevronDown size={16} className="ml-auto" />
              </summary>
              <div className="my-3 grid gap-3 sm:grid-cols-2">
                {fields
                  .filter(([key]) => key === 'win' || key === 'draw')
                  .map(([name, label, value, min, max]) => (
                    <label key={name}>
                      {label}
                      <input
                        className={field}
                        name={name}
                        type="number"
                        min={min}
                        max={max}
                        defaultValue={value}
                        step={name === 'draw' ? 0.5 : 1}
                      />
                    </label>
                  ))}
              </div>
              {online && (
                <label className="flex items-center gap-2">
                  <input type="checkbox" defaultChecked name="walkovers" />
                  Allow coach walkovers in online games
                </label>
              )}
            </details>
          </section>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-muted p-4">
            <div>
              <strong>
                {formats[format][0]} · {online ? 'Online' : 'In person'} · {count}{' '}
                {count === 1 ? 'player' : 'players'}
              </strong>
              <div className="mt-1 text-muted-foreground">
                {registration ? 'Registration open' : 'Registration closed'} · Publish the first
                round separately.
              </div>
            </div>
            <button
              disabled={pending}
              className="academy-action rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground disabled:opacity-60"
            >
              {pending ? 'Creating…' : 'Create tournament'}
            </button>
          </div>
        </fieldset>
        {error && (
          <div role="alert" className="text-destructive">
            {error}
          </div>
        )}
      </form>
    </details>
  )
}
