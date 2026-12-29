import { randomBytes } from 'node:crypto'
import { roster as tournamentRoster } from '@/lib/chess/tournament-roster'
import { AddStudents, EventTools, RoundWorkspace, SubmitEvent } from './tournament-controls'
import { TournamentPrint, type TournamentSheet } from './tournament-print'
import { Scoreboard, rankings } from './tournament-scoreboard'
import { Users, CheckCircle2, Trophy, Swords } from 'lucide-react'
import {
  rules,
  prepareRooms,
  openRooms,
  arenaMatches,
  assignResult,
} from '@/lib/chess/academy-events'
import { coachRosterSummaries, rosterId } from '@/lib/coach-roster'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requirePortalUser } from '@/lib/auth/portal-access'
import type { StaffPortal } from '@/lib/chess/exhibition-path'
import { getCompetition } from '@/lib/chess/tournament-competition'
import {
  matchResults,
  nextCompetitionRound,
  type MatchResult,
} from '@/lib/chess/tournament-pairings'

import type { Tournament } from '@/payload-types'
import { tournamentHolds } from '@/lib/academy/checkout'
import { nextDutchRound } from '@/lib/chess/fide-pairings'

async function previewRound(event: Tournament) {
  const { format, entrants, rounds } = getCompetition(event)
  if (format === 'arena') return rounds.length ? [] : arenaMatches(event, rounds)
  if (format === 'swiss' && rounds.length >= rules(event).rounds && event.competitionRules)
    return []
  if (format === 'fide-dutch')
    return nextDutchRound(entrants, rounds, event.fideRounds ?? 5, event.fideTopColor ?? 'white')
  return format ? nextCompetitionRound(format, entrants, rounds, rules(event)) : []
}

export function tournamentOperationsPath(portal: StaffPortal, slug?: string) {
  const event = slug ? encodeURIComponent(slug) : ''
  if (portal === 'management') return '/management/tournament-pairings' + (event ? '?event=' + event : '')
  if (portal === 'admin')
    return event ? `/admin/tournament-pairings?event=${event}` : '/admin/tournament-pairings'
  return event ? `/coach/tournaments/${event}` : '/coach/tournaments'
}

async function load(portal: StaffPortal, slug: string) {
  const user = await requirePortalUser(portal === 'management' ? 'admin' : portal)
  const payload = await getPayload({ config })
  const {
    docs: [event],
  } = await payload.find({
    collection: 'tournaments',
    user,
    overrideAccess: false,
    depth: 0,
    limit: 1,
    where: { slug: { equals: slug }, category: { equals: 'student_tournament' } },
  })
  if (!event?.pairingFormat) notFound()
  const record = await payload.findByID({
    collection: 'tournaments',
    id: event.id,
    depth: 0,
    select: { checkoutHolds: true },
    disableErrors: true,
  })
  return { payload, user, event, heldSeats: record ? tournamentHolds(record).length : 0 }
}

function complete(event: Tournament, preview: Awaited<ReturnType<typeof previewRound>> | null) {
  const { rounds } = getCompetition(event)
  return (
    !!rounds.length &&
    preview?.length === 0 &&
    rounds.every((r) => r.matches.length > 0 && r.matches.every((m) => !!m.result)) &&
    (event.pairingFormat !== 'arena' ||
      Date.now() >= (rounds[0].started ?? Infinity) + rules(event).duration * 60000)
  )
}

async function updateEvent(
  portal: StaffPortal,
  slug: string,
  version: string,
  operation: 'add' | 'announce',
  data: FormData,
) {
  'use server'
  const { payload, event, heldSeats } = await load(portal, slug)
  const path = tournamentOperationsPath(portal, slug)
  const stale = path + (portal !== 'coach' ? '&' : '?') + 'notice=changed'
  if (event.updatedAt !== version || event.resultsPublishedAt || heldSeats) redirect(stale)
  const { rounds } = getCompetition(event)
  const players = event.players ?? []
  const now = new Date(Math.max(Date.now(), Date.parse(version) + 1)).toISOString()
  let changes: Partial<Tournament>
  if (operation === 'add') {
    if (rounds.length || event.rounds?.length || event.entryFee) redirect(stale)
    const { students } = await tournamentRoster(portal)
    const ids = new Set(data.getAll('player'))
    const additions = students.filter(
      (s) => ids.has(s.id) && !players.some((p) => p.userRef === s.id),
    )
    if (
      !ids.size ||
      ids.size !== additions.length ||
      players.length + ids.size > Math.min(event.maxParticipants ?? 64, 64)
    )
      redirect(stale)
    changes = {
      players: [
        ...players,
        ...additions.map((s) => ({
          id: randomBytes(12).toString('hex'),
          playerName: s.name || 'Student',
          userRef: s.id,
          score: 0,
        })),
      ],
    }
  } else {
    if (!complete(event, await previewRound(event).catch(() => null))) redirect(stale)
    const rows = rankings(event)
    changes = {
      resultsPublishedAt: now,
      registrationOpen: false,
      players: players.map((p) => {
        const index = rows.findIndex((r) => r.id === p.id)
        return index < 0 ? p : { ...p, rank: index + 1, score: rows[index].score }
      }),
    }
  }
  // The portal check above authorizes staff. Compare versions so a concurrent signup or result cannot be overwritten.
  const saved = await payload.db.updateOne({
    collection: 'tournaments',
    where: { id: { equals: event.id }, updatedAt: { equals: version } },
    data: { ...changes, updatedAt: now },
  })
  if (!saved) redirect(stale)
  revalidatePath('/dashboard')
  revalidatePath('/tournaments')
  revalidatePath('/tournaments/' + slug)
  revalidatePath(path.split('?')[0])
  redirect(path)
}

async function updateRound(
  portal: StaffPortal,
  slug: string,
  version: string,
  operation: 'publish' | 'save',
  form: FormData,
) {
  'use server'
  const { payload, event, heldSeats } = await load(portal, slug)
  const managePath = tournamentOperationsPath(portal, slug)
  const withNotice = (notice: string) =>
    managePath + (portal !== 'coach' ? '&' : '?') + 'notice=' + notice
  if (event.resultsPublishedAt || event.updatedAt !== version) redirect(withNotice('changed'))
  const { rounds } = getCompetition(event)
  const closed: string[] = []
  if (operation === 'publish') {
    if (heldSeats) redirect(withNotice('holds'))
    const matches = await previewRound(event).catch(() => null)
    if (!matches) redirect(withNotice('engine'))
    if (!matches.length) redirect(withNotice('unavailable'))
    if (rules(event).online && event.players?.some((p) => !p.userRef))
      redirect(withNotice('accounts'))
    rounds.push({ matches, started: Date.now() })
  } else {
    const round = rounds.at(-1)
    if (!round) redirect(withNotice('unavailable'))
    for (const [index, match] of round.matches.entries()) {
      if (!match.black || (match.result && rules(event).online)) continue
      const value = form.get(`result-${index}`)
      if (rules(event).online && !rules(event).walkovers && value !== '')
        redirect(withNotice('invalid'))
      if (value === '') {
        match.result = null
        continue
      }
      if (!matchResults.includes(value as MatchResult)) {
        redirect(withNotice('invalid'))
      }
      if (match.room) closed.push(match.room)
      assignResult(event, match, value as MatchResult)
    }
  }

  if (operation === 'save' && event.pairingFormat === 'arena')
    rounds[0].matches.push(...arenaMatches(event, rounds))
  prepareRooms(event, rounds)
  const saved = await payload.db.updateOne({
    collection: 'tournaments',
    where: { id: { equals: event.id }, updatedAt: { equals: version } },
    data: {
      competitionRounds: rounds,
      registrationOpen: false,
      updatedAt: new Date(Math.max(Date.now(), Date.parse(version) + 1)).toISOString(),
    },
  })
  if (!saved) redirect(withNotice('changed'))
  if (closed.length)
    await payload.db.collections['online-games'].updateMany(
      { roomId: { $in: closed }, status: { $in: ['waiting', 'active'] } },
      { $set: { status: 'aborted' } },
    )
  await openRooms(payload, event, rounds)
  revalidatePath(`/tournaments/${slug}`)
  revalidatePath(managePath.split('?')[0])
  redirect(managePath)
}

export async function ManageTournament({
  portal,
  slug,
  notice,
}: {
  portal: StaffPortal
  slug: string
  notice?: string
}) {
  const { payload, user, event, heldSeats } = await load(portal, slug)
  const { entrants, rounds } = getCompetition(event)
  const preview = heldSeats ? [] : await previewRound(event).catch(() => null)
  const accounts = new Map(
    (event.players ?? []).flatMap((player) =>
      player.id && player.userRef ? [[player.id, rosterId(player.userRef)] as const] : [],
    ),
  )
  const roster =
    portal === 'coach'
      ? await coachRosterSummaries(payload, user, { ids: [...accounts.values()] })
      : []
  const summaries = new Map(roster.map((student) => [student.id, student.summary]))
  const names = new Map(
    entrants.map(
      ({ id, name }) =>
        [id, [name, summaries.get(accounts.get(id) ?? '')].filter(Boolean).join(' · ')] as const,
    ),
  )
  const current = rounds.at(-1)
  const final = !!event.resultsPublishedAt
  const ready = complete(event, preview) && !heldSeats
  const seats = Math.min(event.maxParticipants ?? 64, 64) - entrants.length
  const candidates =
    !current && !event.rounds?.length && !event.entryFee && !heldSeats && seats > 0
      ? (await tournamentRoster(portal)).students
          .filter((s) => ![...accounts.values()].includes(s.id))
          .map((s) => ({ id: s.id, name: s.name || 'Student' }))
      : null
  const stage = final ? 3 : ready ? 2 : current ? 1 : 0
  const format = event.pairingFormat === 'swiss' ? 'Swiss (academy rules)' : event.pairingFormat
  const settings = rules(event)
  const pending = current?.matches.filter((m) => m.black && !m.result).length ?? 0
  const playerNames = new Map(entrants.map((p) => [p.id, p.name]))
  const sheet = (
    matches: NonNullable<typeof current>['matches'],
    title: string,
  ): TournamentSheet => ({
    title,
    columns: ['Board', 'White', 'Black', 'Result'],
    rows: matches.map(({ white, black, result }, i) => [
      black ? i + 1 : '–',
      playerNames.get(white) ?? 'Withdrawn',
      black ? (playerNames.get(black) ?? 'Withdrawn') : 'Bye',
      black ? (result ?? '') : 'Bye',
    ]),
  })
  const sheets = rounds.map((round, i) => sheet(round.matches, `Round ${i + 1} pairings`)).reverse()
  if (preview?.length) sheets.unshift(sheet(preview, `Round ${rounds.length + 1} preview`))
  if (current) {
    const showBuchholz = ['swiss', 'arena', 'round-robin'].includes(event.pairingFormat || '')
    const standings = {
      title: final ? 'Final standings' : 'Live standings',
      columns: ['Rank', 'Student', ...(showBuchholz ? ['Buchholz'] : []), 'Points'],
      rows: rankings(event).map((p, i) => [i + 1, p.name, ...(showBuchholz ? [p.buchholz] : []), p.score]),
    }
    if (final || ready) sheets.unshift(standings)
    else sheets.push(standings)
  }
  const details = [
    event.location,
    event.startDate &&
      new Date(event.startDate).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Kolkata',
      }) + ' IST',
    format,
    `${settings.minutes} min + ${settings.increment} sec`,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <main className="academy-operations mx-auto max-w-5xl space-y-5 py-5 sm:p-6">
      <header className="space-y-3 rounded-2xl border bg-card p-5">
        <Link
          href={tournamentOperationsPath(portal)}
          className="text-sm font-medium text-primary hover:underline"
        >
          Tournament pairings
        </Link>
        <h1 className="text-2xl font-bold">{event.name}</h1>
        <p className="text-sm text-muted-foreground capitalize">
          {format} · {entrants.length} {entrants.length === 1 ? 'player' : 'players'}
          {!settings.online && <> · In person · {event.location}</>}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <EventTools slug={slug} />{' '}
          <Link
            href={`/tournaments/${slug}`}
            className="text-sm font-medium text-primary hover:underline"
          >
            Public tournament page
          </Link>
        </div>
        <ol className="m-0 grid list-none grid-cols-2 gap-2 p-0 pt-2 sm:grid-cols-4">
          {['Players', 'Rounds', 'Review results', 'Announced'].map((step, i) => (
            <li
              key={step}
              aria-current={stage === i ? 'step' : undefined}
              className={
                'flex items-center gap-2 rounded-lg p-3 text-xs font-semibold ' +
                (stage === i
                  ? 'bg-primary text-primary-foreground'
                  : stage > i
                    ? 'bg-primary/10 text-primary'
                    : 'bg-muted text-muted-foreground')
              }
            >
              {stage > i ? (
                <CheckCircle2 size={16} />
              ) : (
                <span className="grid size-5 place-items-center rounded-full border border-current">
                  {i + 1}
                </span>
              )}{' '}
              {step}
            </li>
          ))}
        </ol>
      </header>
      <RoundWorkspace key={event.updatedAt}>
        <TournamentPrint name={event.name} details={details} sheets={sheets} />
        {!current && (
          <section className="space-y-4 rounded-2xl border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Users size={18} />
                Players ({entrants.length})
              </h2>
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                {event.registrationOpen ? 'Registration open' : 'Roster only'}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              {event.registrationOpen
                ? 'Share the student link for registration. Refresh to see new signups. '
                : ' '}
              Publishing the first round locks the player list.
            </p>
            <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
              {entrants.map(({ id, name }, i) => (
                <li
                  className="flex items-center gap-3 rounded-lg bg-muted/60 px-3 py-2 text-sm"
                  key={id}
                >
                  <span className="text-muted-foreground">{i + 1}</span>
                  {name}
                </li>
              ))}
            </ul>
            {candidates && (
              <AddStudents
                key={event.updatedAt}
                students={candidates}
                available={seats}
                coach={portal === 'coach'}
                action={updateEvent.bind(null, portal, slug, event.updatedAt, 'add')}
              />
            )}
          </section>
        )}
        {final && (
          <p role="status" className="rounded-xl border bg-primary/10 p-4">
            Results announced. Students can see their placement on the dashboard and the tournament
            page.
          </p>
        )}
        {(ready || final) && <Scoreboard event={event} />}
        {ready && !final && (
          <form
            className="space-y-3 rounded-2xl border border-primary/40 bg-primary/5 p-5"
            action={updateEvent.bind(null, portal, slug, event.updatedAt, 'announce')}
          >
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Trophy size={20} />
              Finish tournament
            </h2>
            <p className="text-sm">
              Review the standings above. Announcing locks results and publishes the champion and
              final scores to the tournament page and student dashboards.
            </p>
            <SubmitEvent label="Announce results" requireSaved />
          </form>
        )}
        {notice && (
          <p role="alert" className="text-sm text-destructive">
            {notice === 'accounts'
              ? 'Link every online player to an academy account.'
              : notice === 'engine'
                ? 'The FIDE engine could not produce a pairing. Check the engine and tournament settings.'
                : notice === 'holds'
                  ? 'Wait for pending payments before publishing pairings.'
                  : notice === 'changed'
                    ? 'The tournament changed. Review the current round and try again.'
                    : notice === 'invalid'
                      ? 'Choose a valid result for each board.'
                      : 'The next round is unavailable.'}
          </p>
        )}
        {current && !final && (
          <form
            className="space-y-3 rounded-xl border bg-card p-5"
            action={updateRound.bind(null, portal, slug, event.updatedAt, 'save')}
          >
            <h2 className="font-semibold">{event.pairingFormat === 'arena' ? 'Arena results' : 'Round ' + rounds.length + ' results'}</h2>
            {settings.online && <p role="status" className="rounded-lg bg-muted p-3 text-sm">
              {pending ? pending + (pending === 1 ? ' board remaining.' : ' boards remaining.') : 'All results saved.'}
              {pending > 0 && (event.pairingFormat === 'arena' ? ' Refresh for new pairings. The deadline stops new pairings. Finish outstanding games before announcing results.' : ' Refresh to see completed games.')}
            </p>}
            {!settings.online && (
              <p className="rounded-lg bg-muted p-3 text-sm" role="status">
                {pending
                  ? `${pending} ${pending === 1 ? 'board remaining' : 'boards remaining'}. Save results as games finish. `
                  : 'All results saved. '}
                {event.pairingFormat === 'swiss' &&
                  pending > 0 &&
                  rounds.length < settings.rounds &&
                  'The next pairings appear once every result is saved.'}
                {preview?.length ? 'Review the next pairings below, then publish the round.' : ''}
              </p>
            )}
            {pending > 0 && rules(event).online && rules(event).walkovers && (
              <p>
                Online results update automatically. Only enter a result to award a walkover and
                close that game.
              </p>
            )}
            <p>
              {rules(event).online ? 'Online' : 'In person'} · {rules(event).minutes}+
              {rules(event).increment}{' '}
              {event.pairingFormat === 'arena' && current.started
                ? ' · Ends ' +
                  new Date(current.started + rules(event).duration * 60000).toLocaleTimeString(
                    'en-IN',
                    { timeZone: 'Asia/Kolkata' },
                  ) +
                  ' IST'
                : ''}
            </p>
            {current.matches.map(({ white, black, result, replays }, index) => (
              <div key={index} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {black && <strong>Board {index + 1} · White </strong>}
                  {names.get(white) ?? 'Withdrawn player'}{' '}
                  {black ? (
                    <>
                      <strong> · Black </strong>
                      {names.get(black) ?? 'Withdrawn player'}
                    </>
                  ) : (
                    '· Bye'
                  )}
                </span>
                {!!replays && <span>Tiebreak {replays}</span>}
                {black &&
                  (rules(event).online && result ? (
                    <strong className="rounded-lg bg-muted px-3 py-2">{result}</strong>
                  ) : (
                    <select
                      disabled={rules(event).online && (!!result || !rules(event).walkovers)}
                      aria-label={`Board ${index + 1} result`}
                      name={`result-${index}`}
                      defaultValue={result ?? ''}
                      className="rounded-lg border bg-background p-2"
                    >
                      <option value="">Pending</option>
                      <option value="1-0">White wins</option>
                      <option value="0-1">Black wins</option>
                      <option value="1/2-1/2">
                        {event.pairingFormat === 'knockout' ? 'Draw - replay' : 'Draw'}
                      </option>
                    </select>
                  ))}
              </div>
            ))}
            {(!rules(event).online ||
              (rules(event).walkovers && current.matches.some((m) => !m.result))) && (
              <SubmitEvent label="Save results" />
            )}
          </form>
        )}
        {!final &&
          (preview && preview.length > 0 ? (
            <form
              className="space-y-3 rounded-xl border bg-card p-5"
              action={updateRound.bind(null, portal, slug, event.updatedAt, 'publish')}
            >
              <h2 className="flex items-center gap-2 font-semibold">
                <Swords size={18} />
                Preview round {rounds.length + 1}
              </h2>
              <ul className="space-y-2 text-sm">
                {preview.map(({ white, black }, i) => (
                  <li key={white}>
                    {black && <strong>Board {i + 1} · White </strong>}
                    {names.get(white)}{' '}
                    {black ? (
                      <>
                        <strong> · Black </strong>
                        {names.get(black)}
                      </>
                    ) : (
                      '· Bye'
                    )}
                  </li>
                ))}
              </ul>
              <SubmitEvent label="Publish round" requireSaved />
            </form>
          ) : (
            <p className="text-sm text-muted-foreground">
              {heldSeats
                ? 'Wait for pending payments before publishing pairings.'
                : !preview
                  ? 'The FIDE engine could not produce a pairing. Check the engine and tournament settings.'
                  : entrants.length < 2
                    ? 'Add at least two players to preview pairings.'
                    : event.pairingFormat === 'arena' && current
                      ? ready ? 'Arena complete.' : 'Refresh after the deadline to review final standings.'
                    : current?.matches.some(({ result }) => !result)
                      ? settings.online ? 'The next round requires all current games to finish.' : 'Record the current results before pairing another round.'
                      : 'There are no more rounds to publish.'}
            </p>
          ))}
        {current && !ready && !final && <Scoreboard event={event} />}
      </RoundWorkspace>
    </main>
  )
}
