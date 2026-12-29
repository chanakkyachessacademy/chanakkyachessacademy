import config from '@payload-config'
import { getPayload } from 'payload'
import { requireCoachUser } from '../require-coach-user'
import { readActivity } from '@/lib/chess/activity-store'
import { summarizeActivity, academyDay } from '@/lib/chess/game-activity'
import { rosterId } from '@/lib/coach-roster'

export const metadata = { title: 'Game Activity | Coach' }

async function roster() {
  const user = await requireCoachUser()
  const payload = await getPayload({ config })
  const batches = await payload.find({
    collection: 'batches',
    user,
    overrideAccess: false,
    depth: 0,
    pagination: false,
    where: { coaches: { equals: user.id }, isActive: { equals: true } },
    select: { students: true },
  })
  const ids = [...new Set(batches.docs.flatMap((batch) => (batch.students ?? []).map(rosterId)))]
  // Private profile fields are resolved only after enforcing active coach membership.
  const students = ids.length
    ? (
        await payload.find({
          collection: 'users',
          overrideAccess: true,
          depth: 0,
          pagination: false,
          sort: 'name',
          where: { id: { in: ids }, roles: { equals: 'user' } },
          select: { name: true, chessProfiles: true },
        })
      ).docs
    : []
  return { payload, students }
}

export default async function ActivityPage() {
  const { payload, students } = await roster()
  const profiles = await readActivity(payload, students)
  const now = Date.now()
  const rows = students.map((student, i) => {
    const accounts = profiles[i]
    const records = accounts.flatMap((p) => (p.activity ? [p.activity] : []))
    const stats = summarizeActivity(records, now)
    const stale = accounts.some(
      (p) => p.failed || !p.activity || academyDay(p.activity.checked) !== academyDay(now),
    )
    return { student, accounts, stats, stale, ready: !!records.length }
  })
  const inactive = new Set(
    rows
      .filter((r) => r.ready && !r.stale && !r.stats.games.slice(0, 3).some(Boolean))
      .map((r) => r.student.id),
  )
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Game activity</h1>
          <p className="text-sm text-muted-foreground">
            Lichess and Chess.com · Updated daily · India time
          </p>
        </div>
      </header>
      <div className="grid gap-3 sm:grid-cols-3">
        {Object.entries({
          'Linked students': rows.filter((r) => r.accounts.length).length,
          'Played today': rows.filter((r) => r.stats.games[0]).length,
          'No games in 3 days': inactive.size,
        }).map(([label, value]) => (
          <div key={label} className="rounded-xl border bg-card p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <strong className="text-3xl">{value}</strong>
          </div>
        ))}
      </div>
      <p className="text-sm">
        One completed standard game on either site keeps a streak alive. Today stays open until
        midnight. The first sync covers 30 days. Streaks use up to 90 tracked days.
      </p>
      {!rows.length ? (
        <p>No students in your active batches.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
            <thead className="bg-muted">
              <tr>
                {[
                  'Student & last sync (IST)',
                  'Today',
                  'Last 7 days →',
                  'Streak',
                  'Best',
                  '30d W / L / D',
                  'Last played',
                ].map((label) => (
                  <th key={label} className="p-4">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ student, accounts, stats, ready, stale }) => (
                <tr className="border-t" key={student.id}>
                  <td className="p-4">
                    <strong>{student.name || 'Student'}</strong>
                    {!accounts.length && <p className="text-muted-foreground">No profile saved</p>}
                    {accounts.map((p) => (
                      <div className="text-xs leading-5" key={p.provider}>
                        <a
                          className="text-primary underline"
                          target="_blank"
                          rel="noreferrer"
                          href={
                            (p.provider === 'lichess'
                              ? 'https://lichess.org/@/'
                              : 'https://www.chess.com/member/') + p.username
                          }
                        >
                          {p.provider === 'lichess' ? 'Lichess' : 'Chess.com'} · {p.username}
                        </a>
                        {' · '}
                        {p.activity
                          ? new Date(p.activity.checked).toLocaleString('en-IN', {
                              timeZone: 'Asia/Kolkata',
                              day: 'numeric',
                              month: 'short',
                              hour: 'numeric',
                              minute: '2-digit',
                            })
                          : 'Pending'}
                        {p.failed && ' · Sync failed'}
                      </div>
                    ))}
                    {ready && stale && (
                      <p className="text-xs text-amber-600">Partial or outdated</p>
                    )}
                    {inactive.has(student.id) && (
                      <p className="text-xs font-medium text-amber-600">Inactive for 3 days</p>
                    )}
                  </td>
                  {!ready ? (
                    <td colSpan={6} className="p-4 text-muted-foreground">
                      {accounts.length
                        ? 'Waiting for first sync'
                        : 'Ask student to save a profile in External Games'}
                    </td>
                  ) : (
                    <>
                      <td className="p-4">{stale && !stats.games[0] ? '—' : stats.games[0]}</td>
                      <td className="p-4">
                        <div className="flex gap-1">
                          {stats.games
                            .slice(0, 7)
                            .reverse()
                            .map((n, i) => (
                              <span
                                key={i}
                                title={academyDay(now - (6 - i) * 86400000)}
                                className={`grid h-7 min-w-7 place-items-center rounded text-xs ${n ? 'bg-emerald-700 text-white' : 'bg-muted'}`}
                              >
                                {stale && !n ? '–' : n}
                              </span>
                            ))}
                        </div>
                      </td>
                      <td className="p-4 font-bold">{stale ? '—' : stats.streak + 'd'}</td>
                      <td className="p-4">{stats.best}d</td>
                      <td className="p-4">
                        {stats.totals.wins} / {stats.totals.losses} / {stats.totals.draws}
                      </td>
                      <td className="p-4">{stats.last ?? 'None tracked'}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Click a username to review public games. Lichess uses start time and Chess.com uses finish
        time. Provider updates can lag. Games played after the daily sync appear in the next update.
      </p>
    </div>
  )
}
