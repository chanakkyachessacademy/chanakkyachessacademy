import type { Payload } from 'payload'
import Link from 'next/link'
import { ArrowRight, Trophy } from 'lucide-react'
import { getCompetition } from '@/lib/chess/tournament-competition'

export async function StudentEvents({
  payload,
  studentId,
}: {
  payload: Payload
  studentId: string
}) {
  // Server-only projection for the authenticated student's own entry. Never serialize account references.
  const { docs } = await payload.find({
    collection: 'tournaments',
    depth: 0,
    limit: 4,
    sort: '-updatedAt',
    where: {
      category: { equals: 'student_tournament' },
      pairingFormat: { exists: true, not_equals: null },
      'players.userRef': { equals: studentId },
    },
  })
  const open = await payload.find({
    collection: 'tournaments',
    depth: 0,
    limit: 2,
    sort: '-updatedAt',
    select: { name: true, slug: true },
    where: {
      category: { equals: 'student_tournament' },
      registrationOpen: { equals: true },
      pairingFormat: { exists: true, not_equals: null },
      'players.userRef': { not_in: [studentId] },
    },
  })
  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <div className="flex items-center justify-between gap-3 p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Trophy size={20} className="text-primary" />
          My tournaments
        </h2>
        <Link href="/tournaments" className="text-sm font-semibold text-primary">
          Browse all →
        </Link>
      </div>
      {docs.map((event) => {
        const me = event.players?.find((p) => p.userRef === studentId)
        if (!me) return null
        const { rounds } = getCompetition(event)
        const game = rounds
          .at(-1)
          ?.matches.find((m) => !m.result && (m.white === me.id || m.black === me.id))
        const final = event.resultsPublishedAt
        return (
          <Link
            key={event.id}
            href={'/tournaments/' + event.slug}
            className={
              'flex flex-wrap items-center justify-between gap-3 border-t p-5 hover:bg-muted ' +
              (final ? 'bg-primary/5' : '')
            }
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                {final
                  ? 'Results announced'
                  : game
                    ? 'Your pairing is ready'
                    : rounds.length
                      ? 'Round ' + rounds.length
                      : 'Registered'}
              </p>
              <h3 className="mt-1 font-semibold">{event.name}</h3>
              <p className="text-sm text-muted-foreground">
                {final
                  ? 'Rank ' +
                    me.rank +
                    ' of ' +
                    event.players?.length +
                    ' · ' +
                    me.score +
                    (me.score === 1 ? ' point' : ' points')
                  : game
                    ? 'You play ' + (game.white === me.id ? 'White' : 'Black')
                    : rounds.length
                      ? 'Check standings and pairings'
                      : 'Waiting for the first round'}
              </p>
            </div>
            <span className="inline-flex items-center gap-2 text-sm font-semibold">
              {final ? 'Final standings' : game ? 'View match' : 'View tournament'}
              <ArrowRight size={16} />
            </span>
          </Link>
        )
      })}
      {!docs.length && !open.docs.length && (
        <p className="px-5 pb-5 text-sm text-muted-foreground">
          Open a tournament link from your coach or browse academy events to register.
        </p>
      )}
      {open.docs
        .filter((e) => !docs.some((d) => d.id === e.id))
        .map((e) => (
          <Link
            key={e.id}
            className="flex flex-wrap justify-between gap-2 border-t p-5 text-sm font-semibold hover:bg-muted"
            href={'/tournaments/' + e.slug}
          >
            {e.name}
            <span className="text-primary">Registration open →</span>
          </Link>
        ))}
    </section>
  )
}
