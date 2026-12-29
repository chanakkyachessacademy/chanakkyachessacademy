import { Trophy, Crown } from 'lucide-react'
import { rules } from '@/lib/chess/academy-events'
import { getCompetition } from '@/lib/chess/tournament-competition'
import { competitionStandings } from '@/lib/chess/tournament-pairings'
import type { Tournament } from '@/payload-types'

export function rankings(event: Tournament) {
  const { entrants, rounds } = getCompetition(event)
  return competitionStandings(entrants, rounds, rules(event))
}

export function Scoreboard({ event, player }: { event: Tournament; player?: string }) {
  const rows = rankings(event)
  const final = event.resultsPublishedAt
  const showBuchholz = ['swiss', 'arena', 'round-robin'].includes(event.pairingFormat || '')
  const top = rows[0]
  if (!top) return null
  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      {final && (
        <div className="relative overflow-hidden bg-[#142e32] p-6 text-white sm:p-8">
          <Trophy
            aria-hidden="true"
            className="absolute -bottom-8 -right-3 size-40 -rotate-12 text-[#ffda86]/15"
            strokeWidth={1.2}
          />
          <div className="relative space-y-2">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#ffda86]">
              <Crown size={19} /> Tournament champion
            </p>
            <h2 className="break-words text-3xl font-bold tracking-tight">{top.name}</h2>
            <p className="text-sm text-white/85">
              {top.score} {top.score === 1 ? 'point' : 'points'} · {rows.length} players · Results
              announced{' '}
              {new Date(final).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                timeZone: 'Asia/Kolkata',
              })}
            </p>
          </div>
        </div>
      )}
      <h2 className="px-5 pt-5 text-lg font-bold">
        {final ? 'Final standings' : 'Live standings'}
      </h2>
      <table className="w-full text-left text-sm tabular-nums">
        <thead className="text-xs text-muted-foreground">
          <tr>
            <th className="w-12 p-4">Rank</th>
            <th>Student</th>
            {showBuchholz && <th className="text-right">Buchholz</th>}
            <th className="p-4 text-right">Points</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id} className={'border-t ' + (row.id === player ? 'bg-primary/10' : '')}>
              <td className="p-3 text-center">
                <span
                  className={
                    'inline-grid size-7 place-items-center rounded-full font-bold ' +
                    (i === 0 && final ? 'bg-[#ffe3a3] text-[#61440c]' : 'bg-muted')
                  }
                >
                  {i + 1}
                </span>
              </td>
              <td className="font-medium [overflow-wrap:anywhere]">
                {row.name}
                {row.id === player && (
                  <span className="ml-2 text-xs font-bold text-primary">You</span>
                )}
              </td>
              {showBuchholz && <td className="text-right">{row.buchholz}</td>}
              <td className="p-4 text-right font-bold">{row.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.some((r, i) => i > 0 && r.score === rows[i - 1].score) && (
        <p className="border-t px-5 py-3 text-xs text-muted-foreground">
          Equal scores are ordered by opponents’ total points (Buchholz), then rating and player ID.
        </p>
      )}
    </section>
  )
}
