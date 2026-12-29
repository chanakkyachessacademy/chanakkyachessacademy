import { StudentTournament } from '@/components/academy/student-tournament'
import { rules } from '@/lib/chess/academy-events'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'
import React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import Link from 'next/link'
import { academyConfig } from '@/config/academy.config'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { registerForTournament } from './register'
import { TournamentRegistration } from './registration'
import { AcademyCheckoutButton } from '@/components/payment/academy-checkout-button'
import { getCompetition } from '@/lib/chess/tournament-competition'
import { competitionStandings } from '@/lib/chess/tournament-pairings'
import { tournamentHolds } from '@/lib/academy/checkout'
import {
  Calendar,
  MapPin,
  ExternalLink,
  ChevronLeft,
  Swords,
  ArrowRight,
  BookOpen,
} from 'lucide-react'

export const revalidate = 600

export async function generateStaticParams() {
  const payload = await getPayload({ config: configPromise })
  const tournaments = await payload.find({
    collection: 'tournaments',
    limit: 100,
    overrideAccess: false,
    pagination: false,
    select: {
      slug: true,
    },
  })

  return tournaments.docs.map(({ slug }) => ({ slug }))
}

interface TournamentDetailPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: TournamentDetailPageProps): Promise<Metadata> {
  const { slug } = await params
  const payload = await getPayload({ config: configPromise })

  const { docs } = await payload.find({
    collection: 'tournaments',
    where: { slug: { equals: slug } },
    limit: 1,
  })

  if (!docs.length) return { title: 'Tournament Not Found' }

  return {
    title: `${docs[0].name} | ${academyConfig.name}`,
    description: `Games, pairings, and master analysis from ${docs[0].name}.`,
  }
}

export default async function TournamentDetailPage({ params }: TournamentDetailPageProps) {
  const { slug } = await params
  const payload = await getPayload({ config: configPromise })

  const { docs: tournaments } = await payload.find({
    collection: 'tournaments',
    where: { slug: { equals: slug } },
    limit: 1,
  })

  if (!tournaments.length) {
    notFound()
  }

  const user = await getCurrentUser()
  const canRegister = !user || getPortal(user) === 'student'
  const tournament = tournaments[0]
  const competition = getCompetition(tournament)
  const competitionNames = new Map(competition.entrants.map(({ id, name }) => [id, name]))

  const rounds = [...(tournament.rounds ?? [])].sort((a, b) => a.roundNumber - b.roundNumber)
  const players = tournament.players ?? []
  const alreadyRegistered = Boolean(
    user &&
    players.some(
      ({ userRef }) => (typeof userRef === 'string' ? userRef : userRef?.id) === user.id,
    ),
  )
  const otherHolds = tournamentHolds(tournament).filter((hold) => hold.buyer !== user?.id)
  const isAtCapacity =
    tournament.maxParticipants != null &&
    players.length + otherHolds.length >= tournament.maxParticipants
  if (
    tournament.category === 'student_tournament' &&
    tournament.pairingFormat &&
    tournament.competitionRules &&
    !tournament.entryFee &&
    !rounds.length
  ) {
    return (
      <StudentTournament
        event={tournament}
        studentId={user?.id}
        registration={
          !canRegister ? (
            <p>Use a student account to join this event.</p>
          ) : isAtCapacity ? (
            <p>Registration is full.</p>
          ) : (
            <TournamentRegistration
              submit={registerForTournament.bind(null, tournament.id, tournament.slug)}
            />
          )
        }
      />
    )
  }
  const scores = new Map(players.map((player) => [player.playerName, player.score]))
  const standings = players
    .map((player) => {
      const opponents: (number | undefined | null)[] = []
      for (const round of rounds) {
        for (const game of round.games ?? []) {
          if (typeof game === 'string' || game.result === '*') continue
          if (game.white.name === player.playerName) opponents.push(scores.get(game.black.name))
          if (game.black.name === player.playerName) opponents.push(scores.get(game.white.name))
        }
      }
      const buchholz =
        opponents.length && opponents.every((score): score is number => typeof score === 'number')
          ? opponents.reduce((sum, score) => sum + score, 0)
          : null
      return { player, buchholz }
    })
    .sort(
      (a, b) =>
        (a.player.rank ?? Infinity) - (b.player.rank ?? Infinity) ||
        (b.player.score ?? 0) - (a.player.score ?? 0) ||
        (b.buchholz ?? 0) - (a.buchholz ?? 0) ||
        a.player.playerName.localeCompare(b.player.playerName),
    )
  // Fetch games for this tournament
  const { docs: games } = await payload.find({
    collection: 'games',
    where: { tournament: { equals: tournament.id } },
    sort: 'round',
    limit: 100,
  })

  return (
    <main className="min-h-screen bg-background text-foreground pt-8 pb-20">
      <div className="container max-w-7xl mx-auto px-4 space-y-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link
            href="/tournaments"
            className="flex items-center gap-1 hover:text-foreground transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>All Tournaments</span>
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium">{tournament.name}</span>
        </div>
        {canRegister &&
          tournament.category === 'student_tournament' &&
          tournament.registrationOpen &&
          !(tournament.entryFee ?? 0) &&
          !rounds.length &&
          !competition.rounds.length && (
            <TournamentRegistration
              submit={registerForTournament.bind(null, tournament.id, tournament.slug)}
            />
          )}
        {canRegister &&
          tournament.category === 'student_tournament' &&
          tournament.registrationOpen &&
          (tournament.entryFee ?? 0) > 0 &&
          !rounds.length &&
          !competition.rounds.length && (
            <section className="space-y-2 rounded-xl border bg-card p-4">
              <h2 className="font-semibold">Tournament registration</h2>
              <p className="text-sm text-muted-foreground">Entry fee ₹{tournament.entryFee}</p>
              {alreadyRegistered ? (
                <p role="status" className="text-sm text-muted-foreground">
                  You are registered for this tournament.
                </p>
              ) : isAtCapacity ? (
                <p role="status" className="text-sm text-muted-foreground">
                  All remaining tournament seats are held or registered.
                </p>
              ) : user ? (
                <AcademyCheckoutButton id={tournament.id} kind="tournament" />
              ) : (
                <Link
                  className="font-medium text-primary"
                  href={`/login?redirect=${encodeURIComponent(`/tournaments/${slug}`)}`}
                >
                  Sign in to register and pay
                </Link>
              )}
            </section>
          )}
        {competition.rounds.length > 0 && (
          <section className="space-y-5 rounded-xl border bg-card p-5">
            <h2 className="text-xl font-bold">Competition results</h2>
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <h3 className="font-semibold">Standings</h3>
                <ol className="list-inside list-decimal space-y-1 text-sm">
                  {competitionStandings(
                    competition.entrants,
                    competition.rounds,
                    rules(tournament),
                  ).map(({ id, name, score, buchholz }) => (
                    <li key={id}>
                      {name} · {score} pts
                      {competition.format === 'swiss' ? ` · Buchholz ${buchholz}` : ''}
                    </li>
                  ))}
                </ol>
              </div>
              <div className="space-y-3">
                {competition.rounds.map(({ matches }, index) => (
                  <div key={index}>
                    <h3 className="font-semibold">Round {index + 1}</h3>
                    <ul className="space-y-1 text-sm">
                      {matches.map(({ white, black, result, room }, board) => (
                        <li key={board}>
                          {competitionNames.get(white) ?? 'Withdrawn player'}
                          {black
                            ? ` vs ${competitionNames.get(black) ?? 'Withdrawn player'} · ${result ?? 'Pending'}`
                            : ' · Bye'}
                          {room &&
                            !result &&
                            user &&
                            tournament.players?.some(
                              (p) =>
                                (p.id === white || p.id === black) &&
                                (typeof p.userRef === 'string' ? p.userRef : p.userRef?.id) ===
                                  user.id,
                            ) && (
                              <Link
                                className="ml-3 font-semibold text-primary"
                                href={'/play/' + room}
                              >
                                Play match
                              </Link>
                            )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Tournament Hero Banner */}
        <div className="bg-card border border-border p-6 md:p-8 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="capitalize text-xs font-semibold">
              {tournament.category === 'popular_tournament' ? 'World Tournament' : 'Academy Event'}
            </Badge>
            <Badge variant="secondary" className="capitalize text-xs font-semibold">
              {tournament.format || 'Classical'}
            </Badge>
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">{tournament.name}</h1>

          <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
            {tournament.location && (
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-primary" />
                <span>{tournament.location}</span>
              </div>
            )}
            {(tournament.startDate || tournament.endDate) && (
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-primary" />
                <span>
                  {tournament.startDate ? new Date(tournament.startDate).toLocaleDateString() : ''}
                  {tournament.endDate
                    ? ` – ${new Date(tournament.endDate).toLocaleDateString()}`
                    : ''}
                </span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <Swords className="w-4 h-4 text-primary" />
              <span>{games.length} Games Logged</span>
            </div>
            {tournament.externalLink && (
              <a
                href={tournament.externalLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Official Standings</span>
              </a>
            )}
          </div>
        </div>

        {competition.rounds.length === 0 && (
          <section aria-label="Tournament results" className="space-y-4">
            <details className="rounded-xl border p-4">
              <summary role="button" className="cursor-pointer font-semibold">
                Standings / Leaderboard
              </summary>
              {standings.length ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left">
                    <caption className="sr-only">Tournament standings</caption>
                    <thead>
                      <tr>
                        {['Rank', 'Player Name', 'Rating', 'Total Points', 'Buchholz'].map(
                          (label) => (
                            <th key={label} scope="col">
                              {label}
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {standings.map(({ player, buchholz }, index) => (
                        <tr key={player.id ?? player.playerName}>
                          <td>{player.rank ?? index + 1}</td>
                          <td>{player.playerName}</td>
                          <td>{player.rating ?? '—'}</td>
                          <td>{player.score ?? '—'}</td>
                          <td>{buchholz ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>No standings published yet.</p>
              )}
            </details>
            <details className="rounded-xl border p-4">
              <summary role="button" className="cursor-pointer font-semibold">
                Round Pairings
              </summary>
              {rounds.length === 0 && <p>No pairings published yet.</p>}
              {rounds.map((round) => (
                <section key={round.roundNumber} className="mt-4">
                  <h3>Round {round.roundNumber}</h3>
                  {round.games?.length ? (
                    <table className="w-full text-left">
                      <thead>
                        <tr>
                          {['Board #', 'White Player', 'Black Player', 'Result'].map((label) => (
                            <th key={label} scope="col">
                              {label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {round.games.map(
                          (game, index) =>
                            typeof game === 'object' && (
                              <tr key={game.id}>
                                <td>{index + 1}</td>
                                <td>{game.white.name}</td>
                                <td>{game.black.name}</td>
                                <td>{game.result === '*' ? 'Pending' : game.result}</td>
                              </tr>
                            ),
                        )}
                      </tbody>
                    </table>
                  ) : (
                    <p>No boards published for this round.</p>
                  )}
                </section>
              ))}
            </details>
          </section>
        )}
        {/* Tournament Games List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" /> Tournament Games
            </h2>
            <span className="text-xs text-muted-foreground">{games.length} Games</span>
          </div>

          {games.length === 0 ? (
            <div className="p-8 text-center bg-muted/20 border border-dashed rounded-xl text-sm text-muted-foreground">
              No games logged for this tournament yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {games.map((game) => {
                const whiteTitle =
                  game.white?.fideTitle && game.white.fideTitle !== 'None'
                    ? `${game.white.fideTitle} `
                    : ''
                const blackTitle =
                  game.black?.fideTitle && game.black.fideTitle !== 'None'
                    ? `${game.black.fideTitle} `
                    : ''

                return (
                  <Link key={game.id} href={`/games/${game.id}`} className="group block">
                    <Card className="h-full border border-border hover:border-primary/50 transition-all duration-200 hover:shadow-md bg-card flex flex-col justify-between">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>{game.round ? `Round ${game.round}` : 'Match'}</span>
                          <div className="flex items-center gap-1.5">
                            {game.eco && (
                              <Badge variant="outline" className="font-mono text-[10px] py-0 px-1">
                                {game.eco}
                              </Badge>
                            )}
                            <Badge variant="secondary" className="font-mono font-bold text-xs">
                              {game.result}
                            </Badge>
                          </div>
                        </div>

                        {/* Players */}
                        <div className="space-y-1.5 text-sm font-semibold">
                          <div className="flex items-center justify-between">
                            <span className="truncate group-hover:text-primary transition-colors">
                              ⚪ {whiteTitle}
                              {game.white?.name || 'White'}
                            </span>
                            {game.white?.rating && (
                              <span className="text-xs text-muted-foreground font-mono">
                                {game.white.rating}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="truncate group-hover:text-primary transition-colors">
                              ⚫ {blackTitle}
                              {game.black?.name || 'Black'}
                            </span>
                            {game.black?.rating && (
                              <span className="text-xs text-muted-foreground font-mono">
                                {game.black.rating}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="pt-2 border-t flex items-center justify-between text-xs text-muted-foreground">
                          <span className="truncate max-w-[180px]">
                            {game.openingName || 'Chess Game'}
                          </span>
                          <span className="flex items-center gap-0.5 text-foreground font-medium group-hover:translate-x-0.5 transition-transform">
                            Replay <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
