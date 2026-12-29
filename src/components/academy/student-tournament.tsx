import Link from 'next/link'
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  Clock3,
  MapPin,
  Swords,
  Trophy,
  Users,
} from 'lucide-react'
import type { Tournament } from '@/payload-types'
import { getCompetition } from '@/lib/chess/tournament-competition'
import { rules } from '@/lib/chess/academy-events'
import { Scoreboard } from './tournament-scoreboard'
import { EventTools } from './tournament-controls'
import type { ReactNode } from 'react'

export function StudentTournament({
  event,
  studentId,
  registration,
}: {
  event: Tournament
  studentId?: string
  registration: ReactNode
}) {
  const { entrants, rounds } = getCompetition(event)
  const player = event.players?.find(
    (p) => studentId && (typeof p.userRef === 'string' ? p.userRef : p.userRef?.id) === studentId,
  )
  const names = new Map(entrants.map((p) => [p.id, p.name]))
  const settings = rules(event)
  const final = event.resultsPublishedAt
  const path = '/tournaments/' + event.slug
  const status = final
    ? 'Results announced'
    : rounds.length
      ? event.pairingFormat === 'arena' ? 'Arena in progress' : 'Round ' + rounds.length
      : event.registrationOpen
        ? 'Registration open'
        : 'Registration closed'
  const date =
    event.startDate &&
    new Date(event.startDate).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    })
  const current = rounds
    .at(-1)
    ?.matches.find(
      (m) => player?.id && !m.result && (m.white === player.id || m.black === player.id),
    )
  const action =
    'inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground'
  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-5 px-4 pb-20 pt-24 text-foreground">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/tournaments"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground"
        >
          <ChevronLeft size={16} />
          All tournaments
        </Link>
        <EventTools slug={event.slug} />
      </div>
      <header className="space-y-4 rounded-2xl border bg-gradient-to-br from-primary/10 to-card p-6">
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <span className="flex items-center gap-2 uppercase tracking-widest text-primary">
            <Trophy size={17} />
            Academy tournament
          </span>
          <span className="rounded-full border bg-card px-3 py-1">{status}</span>
        </div>
        {event.pairingFormat === 'arena' && !final && rounds[0]?.started && <p className="text-sm">New pairings stop at {new Date(rounds[0].started + settings.duration * 60000).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })} IST. Games already paired can finish.</p>}
        <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">{event.name}</h1>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <CalendarDays size={16} />
            {date ? date + ' IST' : 'Schedule pending'}
          </span>
          <span className="inline-flex items-center gap-2">
            <MapPin size={16} />
            {event.location}
          </span>
          <span className="inline-flex items-center gap-2 capitalize">
            <Swords size={16} />
            {event.pairingFormat?.replaceAll('-', ' ')}
          </span>
          <span className="inline-flex items-center gap-2">
            <Clock3 size={16} />
            {settings.minutes} min + {settings.increment} sec
          </span>
          <span className="inline-flex items-center gap-2">
            <Users size={16} />
            {entrants.length} players
          </span>
        </div>
      </header>
      {player && !final && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/40 bg-card p-5">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="text-primary" size={18} />
              {current
                ? settings.online
                  ? 'Your match'
                  : `Board ${(rounds.at(-1)?.matches.indexOf(current) ?? -1) + 1} · ${event.location}`
                : rounds.length
                  ? 'Your game is complete'
                  : 'You’re registered'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {current
                ? 'Play ' +
                  (current.white === player.id ? 'White' : 'Black') +
                  ' against ' +
                  names.get(current.white === player.id ? (current.black ?? '') : current.white)
                : rounds.length
                  ? 'Refresh for new pairings or final standings.'
                  : 'Refresh here when the coach publishes the first round.'}
              {current &&
                !settings.online &&
                '. Play at the venue and report your result to the coach or administrator.'}
            </p>
          </div>
          {current?.room ? (
            <Link className={action} href={'/play/' + current.room}>
              Play match
            </Link>
          ) : (
            <Link className="text-sm font-semibold text-primary" href="/dashboard">
              Student dashboard →
            </Link>
          )}
        </section>
      )}
      {!player &&
        !rounds.length &&
        event.registrationOpen &&
        (studentId ? (
          registration
        ) : (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-5">
            <div>
              <h2 className="font-bold">Join this tournament</h2>
              <p className="text-sm text-muted-foreground">
                Use your student account to register for free.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href={'/login?redirect=' + encodeURIComponent(path)}
                className="font-semibold text-primary"
              >
                Sign in
              </Link>
              <Link className={action} href={'/register?redirect=' + encodeURIComponent(path)}>
                Create student account
              </Link>
            </div>
          </section>
        ))}
      {!rounds.length ? (
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-3 font-bold">Registered players</h2>
          <div className="flex flex-wrap gap-2">
            {entrants.map((e) => (
              <span className="rounded-full bg-muted px-3 py-2 text-sm" key={e.id}>
                {e.name}
                {player?.id === e.id ? ' · You' : ''}
              </span>
            ))}
            {!entrants.length && (
              <p className="text-sm text-muted-foreground">Waiting for the first registration.</p>
            )}
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Competition results</h2>
          <div className="grid items-start gap-5 md:grid-cols-2">
            <Scoreboard event={event} player={player?.id ?? undefined} />
            <div className="space-y-4">
              {rounds
                .map(({ matches }, i) => (
                  <section key={i} className="rounded-2xl border bg-card p-5">
                    <h3 className="mb-3 flex items-center justify-between font-bold">
                      {event.pairingFormat === 'arena' ? 'Arena games' : 'Round ' + (i + 1)}
                      <span className="text-xs font-medium text-muted-foreground">
                        {matches.filter((m) => m.result).length} / {matches.length} complete
                      </span>
                    </h3>
                    {matches.map((m, j) => (
                      <div
                        key={j}
                        className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-t py-3 text-sm"
                      >
                        {!settings.online && m.black && (
                          <strong className="col-span-3 text-xs text-muted-foreground">
                            Board {j + 1} · White vs Black
                          </strong>
                        )}
                        <span className="break-words">{names.get(m.white)}</span>
                        <strong className="rounded-lg bg-muted px-3 py-1 tabular-nums">
                          {!m.black ? 'Bye' : (m.result ?? 'Pending')}
                        </strong>
                        <span className="break-words text-right">
                          {m.black ? names.get(m.black) : ''}
                        </span>
                      </div>
                    ))}
                  </section>
                ))
                .reverse()}
            </div>
          </div>
        </section>
      )}
      {studentId && (
        <Link href="/dashboard" className="inline-block text-sm font-semibold text-primary">
          Back to dashboard →
        </Link>
      )}
    </main>
  )
}
