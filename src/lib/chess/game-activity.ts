import type { GameProvider } from './external-games'
import { publicChessUsername } from './external-games'
import { fetchProvider } from './external-game-provider'

const day = 86400000
const ist = 330 * 60000
export const academyDay = (time: number) => new Date(time + ist).toISOString().slice(0, 10)

// A rolling 24-hour delay could skip tomorrow's job if it starts a few minutes earlier.
export function nextActivityDay(time: number) {
  return new Date((Math.floor((time + ist) / day) + 1) * day - ist)
}

type Counts = { wins: number; losses: number; draws: number; formats?: Record<string, number> }
export type Activity = { checked: number; days: Record<string, Counts> }

export function summarizeActivity(records: Activity[], now: number) {
  const dates = Array.from({ length: 90 }, (_, i) => academyDay(now - i * day))
  const totals = { wins: 0, losses: 0, draws: 0 }
  const games = dates.map((date, i) =>
    records.reduce((sum, record) => {
      const counts = record.days[date]
      if (!counts) return sum
      if (i < 30) {
        totals.wins += counts.wins
        totals.losses += counts.losses
        totals.draws += counts.draws
      }
      return sum + counts.wins + counts.losses + counts.draws
    }, 0),
  )
  let best = 0,
    run = 0,
    streak = 0
  games.forEach((count, i) => {
    run = count ? run + 1 : 0
    best = Math.max(best, run)
    if (count && i === streak + (games[0] ? 0 : 1)) streak++
  })
  return { games, streak, best, totals, last: dates[games.findIndex(Boolean)] }
}

// Replace overlapping days to absorb provider caching without storing individual game IDs.
export async function loadActivity(
  provider: GameProvider,
  username: string,
  now: number,
  previous?: Activity,
  request = fetchProvider,
): Promise<Activity> {
  if (publicChessUsername(username) !== username) throw new Error('Invalid profile')
  const oldest = academyDay(now - 89 * day)
  const start = academyDay(
    Math.max(now - 89 * day, previous ? previous.checked - 2 * day : now - 29 * day),
  )
  const since = Date.parse(start + 'T00:00:00+05:30')
  const days = Object.fromEntries(
    Object.entries(previous?.days ?? {}).filter(([date]) => date >= oldest && date < start),
  )
  function add(time: number, outcome: 'wins' | 'losses' | 'draws', format?: string) {
    if (!Number.isFinite(time) || time < since || time > now) return
    const counts = (days[academyDay(time)] ??= { wins: 0, losses: 0, draws: 0 })
    counts[outcome]++
    if (format) {
      const formats = (counts.formats ??= {})
      formats[format] = (formats[format] ?? 0) + 1
    }
  }
  if (provider === 'lichess') {
    const raw = await request(
      `https://lichess.org/api/games/user/${username}?since=${since}&until=${now}&moves=false&ongoing=false&finished=true&perfType=bullet,blitz,rapid,classical,ultraBullet,correspondence`,
      'application/x-ndjson',
    )
    for (const line of raw.split('\n')) {
      if (!line.trim()) continue
      const game = JSON.parse(line)
      if (
        game.variant !== 'standard' ||
        ['aborted', 'noStart', 'started', 'created'].includes(game.status)
      )
        continue
      const side = ['white', 'black'].find((color) => game.players[color].user?.id === username)
      if (side && (game.winner || ['draw', 'stalemate'].includes(game.status))) {
        add(
          game.createdAt,
          !game.winner ? 'draws' : game.winner === side ? 'wins' : 'losses',
          game.speed
            ? 'Lichess · ' +
                game.speed +
                (game.clock ? ' ' + game.clock.initial + 's + ' + game.clock.increment + 's' : '')
            : undefined,
        )
      }
    }
  } else {
    const cursor = new Date(since)
    cursor.setUTCDate(1)
    cursor.setUTCHours(0, 0, 0, 0)
    while (cursor.getTime() <= now) {
      const month = cursor.toISOString().slice(0, 7).replace('-', '/')
      const raw = await request(
        `https://api.chess.com/pub/player/${username}/games/${month}`,
        'application/json',
        8 * 1024 * 1024,
      )
      for (const game of JSON.parse(raw).games) {
        if (game.rules !== 'chess') continue
        const side = [game.white, game.black].find(
          (player) => player.username.toLowerCase() === username,
        )
        if (!side || !game.end_time) continue
        const won = game.white.result === 'win' || game.black.result === 'win'
        add(
          game.end_time * 1000,
          side.result === 'win' ? 'wins' : won ? 'losses' : 'draws',
          game.time_class
            ? 'Chess.com · ' + game.time_class + ' ' + (game.time_control ?? '')
            : undefined,
        )
      }
      cursor.setUTCMonth(cursor.getUTCMonth() + 1)
    }
  }
  return { checked: now, days }
}
