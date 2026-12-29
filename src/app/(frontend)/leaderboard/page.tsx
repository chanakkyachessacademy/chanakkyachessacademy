import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { Trophy, Zap, CalendarCheck, Medal } from 'lucide-react'
import { academyConfig } from '@/config/academy.config'

export const revalidate = 300
export const metadata = { title: `Leaderboard — ${academyConfig.name}` }

const medals = ['🥇', '🥈', '🥉']

export default async function LeaderboardPage() {
  const payload = await getPayload({ config: configPromise })

  // Fetch puzzle attempts aggregated by user
  const { docs: attempts } = await payload.find({
    collection: 'puzzle-attempts',
    where: { solved: { equals: true } },
    depth: 1,
    limit: 500,
    select: {
      user: true,
      ratingAfter: true,
    },
  })

  // Aggregate by user
  const userStats: Record<string, { name: string; solved: number; totalRating: number }> = {}
  for (const attempt of attempts) {
    const user = attempt.user as any
    if (!user || !user.id) continue
    const id = user.id
    if (!userStats[id]) {
      userStats[id] = { name: user.name || 'Anonymous', solved: 0, totalRating: 0 }
    }
    userStats[id].solved += 1
    userStats[id].totalRating = attempt.ratingAfter || userStats[id].totalRating
  }

  const puzzleLeaders = Object.entries(userStats)
    .map(([id, s]) => ({ id, ...s }))
    .sort((a, b) => b.solved - a.solved)
    .slice(0, 20)

  // Fetch attendance records
  const { docs: records } = await payload.find({
    collection: 'attendance-records',
    where: { status: { equals: 'present' } },
    depth: 1,
    limit: 1000,
    select: {
      student: true,
    },
  })

  const attendanceStats: Record<string, { name: string; count: number }> = {}
  for (const r of records) {
    const student = r.student as any
    if (!student || !student.id) continue
    const id = student.id
    if (!attendanceStats[id]) {
      attendanceStats[id] = { name: student.name || 'Anonymous', count: 0 }
    }
    attendanceStats[id].count += 1
  }

  const attendanceLeaders = Object.entries(attendanceStats)
    .map(([id, s]) => ({ id, ...s }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20)

  return (
    <main className="min-h-screen bg-background pt-20 pb-16">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <Trophy className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-3">Academy <span className="text-primary">Leaderboard</span></h1>
          <p className="text-muted-foreground">Celebrate our top performers across puzzles and attendance.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Puzzle Champions */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-border bg-muted/30">
              <Zap className="w-5 h-5 text-primary" />
              <h2 className="font-bold text-foreground">Puzzle Champions</h2>
            </div>
            {puzzleLeaders.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground px-6">
                <p className="text-sm">No puzzle attempts yet. Solve your first puzzle to appear here!</p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {puzzleLeaders.map((player, i) => (
                  <li key={player.id} className="flex items-center gap-4 px-6 py-3 hover:bg-muted/30 transition-colors">
                    <span className="text-xl w-8 text-center">{i < 3 ? medals[i] : <span className="text-sm font-bold text-muted-foreground">#{i + 1}</span>}</span>
                    <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
                      {player.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">{player.name}</p>
                    </div>
                    <span className="text-sm font-bold text-primary">{player.solved} solved</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Attendance Stars */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-border bg-muted/30">
              <CalendarCheck className="w-5 h-5 text-primary" />
              <h2 className="font-bold text-foreground">Attendance Stars</h2>
            </div>
            {attendanceLeaders.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground px-6">
                <p className="text-sm">No attendance records yet.</p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {attendanceLeaders.map((player, i) => (
                  <li key={player.id} className="flex items-center gap-4 px-6 py-3 hover:bg-muted/30 transition-colors">
                    <span className="text-xl w-8 text-center">{i < 3 ? medals[i] : <span className="text-sm font-bold text-muted-foreground">#{i + 1}</span>}</span>
                    <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
                      {player.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">{player.name}</p>
                    </div>
                    <span className="text-sm font-bold text-primary">{player.count} sessions</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
