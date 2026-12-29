'use client'
import { PositionBuilder } from './position-builder'
import { WandSparkles, ListChecks, Grid3X3 } from 'lucide-react'
import { useState } from 'react'
import { BookOpen, Users, Library } from 'lucide-react'
import { PuzzleLibrary } from './puzzle-library'
import { SmartAssignment } from './smart-assignment'
import type { Entry } from '@/lib/chess/lichess'
import { shareRows, sharedPage } from '@/app/(frontend)/puzzle-library/staff'

export function PuzzleDesk({ user, coach }: { user: string; coach: boolean }) {
  const [building, build] = useState(false),
    [custom, position] = useState(false),
    [manual, browse] = useState(false)
  const [shared, setShared] = useState<Entry[]>()
  const [busy, setBusy] = useState(false)
  const [message, say] = useState('')
  const [picked, pick] = useState<Entry[]>([])
  const [assign, start] = useState(false)
  async function academy() {
    setBusy(true)
    say('Loading the academy library…')
    try {
      let next: number | null | undefined = 1
      const all: Entry[] = []
      while (next) {
        const result = await sharedPage(next)
        all.push(...result.rows)
        next = result.next
      }
      setShared(all)
      say(
        all.length
          ? ''
          : 'No shared puzzles yet. Select local puzzles and share them with your academy.',
      )
      pick([])
    } catch {
      say('Could not load the shared library. Please retry.')
    } finally {
      setBusy(false)
    }
  }
  async function share() {
    setBusy(true)
    try {
      const n = await shareRows(picked.map((p) => p.raw))
      say(n + ' new puzzles shared with the academy. ' + (picked.length - n) + ' already shared.')
      pick([])
    } catch {
      say('Could not share these puzzles. Check your connection.')
    } finally {
      setBusy(false)
    }
  }
  const primary =
    'inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50'
  return (
    <>
      <header className="rounded-3xl bg-emerald-950 bg-gradient-to-br from-emerald-950 to-teal-800 p-6 text-white shadow-sm">
        <p className="flex items-center gap-2 text-xs font-bold tracking-widest text-emerald-200">
          <Library size={17} /> VIYAGA ACADEMY
        </p>
        <h1 className="my-2 text-3xl font-bold">Puzzle library</h1>
        <p className="text-sm text-emerald-50">
          {shared
            ? 'Shared by academy staff. Preview a puzzle or set it as today’s challenge.'
            : 'Import Lichess puzzles on this device. Only the puzzles you choose are shared.'}
        </p>
      </header>
      <div className="my-4 flex flex-wrap items-center gap-2">
        {['My library', 'Academy library'].map((label, i) => (
          <button
            key={label}
            disabled={busy}
            aria-pressed={!!shared === !!i}
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold aria-pressed:border-emerald-600 aria-pressed:bg-emerald-500/10"
            onClick={() => {
              if (i) void academy()
              else {
                setShared(undefined)
                pick([])
                say('')
              }
            }}
          >
            {i ? <Users size={16} /> : <BookOpen size={16} />}
            {label}
          </button>
        ))}
      </div>

      {coach && (
        <section className="mb-5">
          <h2 className="mb-3 text-xl font-bold">How would you like to prepare homework?</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                icon: WandSparkles,
                label: 'Auto-pick homework',
                help: 'Choose the students and a theme. Get a practice set matched to their level.',
                run: () => {
                  pick([])
                  position(false)
                  start(true)
                },
              },
              {
                icon: ListChecks,
                label: 'Choose puzzles yourself',
                help: 'Browse the boards below and tick the exact puzzles you want to teach.',
                run: () => {
                  browse(true)
                  document.getElementById('library-list')?.scrollIntoView({ behavior: 'smooth' })
                },
              },
              {
                icon: Grid3X3,
                label: 'Set up a position',
                help: 'Place the pieces from your lesson and ask a student to find the best move.',
                run: () => build(true),
              },
            ].map(({ icon: Icon, label, help, run }, i) => (
              <button
                aria-label={label}
                key={label}
                onClick={run}
                disabled={busy}
                className={
                  'rounded-2xl border p-4 text-left shadow-sm hover:border-emerald-600 focus-visible:ring-2 ' +
                  (i === 0 ? 'bg-emerald-800 text-white' : 'bg-card')
                }
              >
                <Icon size={21} />
                <strong className="my-2 block">{label}</strong>
                <span className="text-sm leading-relaxed opacity-90">{help}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {building && (
        <PositionBuilder
          close={() => build(false)}
          apply={(fen) => {
            build(false)
            position(true)
            pick([
              { fen, id: 'custom', rating: 0, popularity: 0, themes: [], raw: [], solution: '' },
            ])
            start(true)
          }}
        />
      )}
      <div id="library-list" className="scroll-mt-24" />
      {manual && (
        <p className="mb-3 rounded-xl bg-emerald-500/10 p-3 text-sm">
          Pick a theme, tick the boxes beside your puzzles, then choose Review selection.
        </p>
      )}
      {message && (
        <p role="status" className="rounded-xl bg-emerald-500/10 p-3 text-sm">
          {message}
        </p>
      )}
      {picked.length > 0 && !assign && (
        <div className="sticky top-20 z-20 flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 shadow-lg">
          <strong>{picked.length} selected</strong>
          {coach && (
            <button className={primary} disabled={busy} onClick={() => start(true)}>
              Assign homework
            </button>
          )}
          {!shared && (
            <button
              className="rounded-xl border px-3 py-2 text-sm font-semibold"
              disabled={busy}
              onClick={share}
            >
              Share with academy
            </button>
          )}
          <button className="text-sm underline" onClick={() => pick([])}>
            Dismiss
          </button>
        </div>
      )}
      <PuzzleLibrary
        key={shared ? 'shared' : 'local'}
        user={user}
        shared={shared}
        onAdd={
          coach || !shared
            ? (items) => {
                pick(items)
                say('')
                window.scrollTo({ top: 80, behavior: 'smooth' })
              }
            : undefined
        }
        actionLabel="Review selection"
      />
      {assign && (
        <SmartAssignment
          custom={custom}
          user={user}
          shared={shared}
          picked={picked}
          close={() => {
            start(false)
            if (custom) {
              pick([])
              position(false)
            }
          }}
        />
      )}
    </>
  )
}
