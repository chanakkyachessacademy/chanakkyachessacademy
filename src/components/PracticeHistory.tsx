import 'server-only'
import { getCurrentUser } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@payload-config'
import { linkedStudents } from '@/lib/academy/guardians'
import { readActivity } from '@/lib/chess/activity-store'
import { academyDay, summarizeActivity } from '@/lib/chess/game-activity'

export async function PracticeHistory({ childId }: { childId?: string }) {
  const viewer = await getCurrentUser()
  if (!viewer) return null
  const payload = await getPayload({ config })
  // Cross-account reads are scoped to a verified, staff-maintained guardian link.
  if (childId && !(await linkedStudents(viewer.id)).some((child) => child.id === childId))
    return null
  const student = childId
    ? await payload.findByID({
        collection: 'users',
        id: childId,
        depth: 0,
        overrideAccess: true,
        select: { name: true, chessProfiles: true },
      })
    : viewer
  const [accounts] = await readActivity(payload, [student])
  const now = Date.now()
  const stats = summarizeActivity(
    accounts.flatMap((a) => (a.activity ? [a.activity] : [])),
    now,
  )
  const current =
    accounts.length > 0 &&
    accounts.every(
      (a) => !a.failed && a.activity && academyDay(a.activity.checked) === academyDay(now),
    )
  const daily = new Map<string, number>()
  {
    const since = new Date(now - 30 * 86400000).toISOString()
    const common = {
      overrideAccess: true,
      depth: 0,
      pagination: false,
      select: { createdAt: true },
    } as const
    const [archive, starters] = await Promise.all([
      payload.find({
        ...common,
        collection: 'puzzle-attempts',
        where: {
          user: { equals: student.id },
          solved: { equals: true },
          createdAt: { greater_than: since },
        },
      }),
      payload.find({
        ...common,
        collection: 'starter-solves',
        where: { student: { equals: student.id }, createdAt: { greater_than: since } },
      }),
    ])
    for (const row of [...archive.docs, ...starters.docs]) {
      const date = academyDay(Date.parse(row.createdAt))
      daily.set(date, (daily.get(date) ?? 0) + 1)
    }
  }
  return (
    <details className="overflow-x-auto rounded-xl border p-4">
      <summary className="cursor-pointer font-semibold">
        {childId && student.name + ' · '}Practice today · {daily.get(academyDay(now)) ?? 0} academy
        puzzles solved · {current ? stats.games[0] + ' games' : 'Games awaiting sync'} · View 30
        days
      </summary>
      <p className="my-3 text-sm">
        India time. Game counts reflect linked profiles at last sync. A dash means no current data.
        Time controls show seconds plus increment.
      </p>
      <table className="w-full text-left text-sm">
        <thead>
          <tr>
            <th>Date</th>
            <th>Puzzles</th>
            <th>Games</th>
            <th>Format</th>
          </tr>
        </thead>
        <tbody>
          {stats.games.slice(0, 30).map((count, i) => {
            const date = academyDay(now - i * 86400000)
            const formats = accounts.flatMap((a) =>
              Object.entries(a.activity?.days[date]?.formats ?? {}).map(
                ([label, n]) => label + ' × ' + n,
              ),
            )
            return (
              <tr className="border-t" key={date}>
                <td className="py-2">{date}</td>
                <td>{daily.get(date) ?? 0}</td>
                <td>{current || count ? count : '—'}</td>
                <td>{formats.join(', ') || '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </details>
  )
}
