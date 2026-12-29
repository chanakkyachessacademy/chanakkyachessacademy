import test from 'node:test'
import assert from 'node:assert/strict'
import {
  academyDay,
  nextActivityDay,
  loadActivity,
  summarizeActivity,
} from '../src/lib/chess/game-activity'

const now = Date.parse('2026-04-02T10:00:00Z')
const midnight = Date.parse('2026-04-01T18:30:00Z')
const day = 86400000
test('IST midnight, open day, missed day and rolling window', () => {
  assert.equal(academyDay(midnight - 1), '2026-04-01')
  assert.equal(academyDay(midnight), '2026-04-02')
  const record = {
    checked: now,
    days: Object.fromEntries(
      [1, 2, 4, 5, 6, 91].map((i) => [academyDay(now - i * day), { wins: 1, losses: 0, draws: 0 }]),
    ),
  }
  const stats = summarizeActivity([record], now)
  assert.equal(stats.streak, 2)
  assert.equal(stats.best, 3)
  assert.equal(stats.totals.wins, 5)
  assert.equal(summarizeActivity([record], now + day).streak, 0)
})

test('both providers, month boundary, more than 20 games, overlapping refresh', async () => {
  const game = {
    variant: 'standard',
    status: 'mate',
    createdAt: midnight,
    winner: 'black',
    players: { white: {}, black: { user: { id: 'student' } } },
  }
  const lichess = async () =>
    [...Array.from({ length: 23 }, (_, id) => ({ ...game, id })), { ...game, status: 'aborted' }]
      .map((g) => JSON.stringify(g))
      .join('\n')
  const first = await loadActivity('lichess', 'student', now, undefined, lichess)
  const again = await loadActivity('lichess', 'student', now, first, lichess)
  assert.deepEqual(first, again)
  const chess = await loadActivity('chess-com', 'student', now, undefined, async (url) =>
    JSON.stringify({
      games: [
        {
          rules: 'chess',
          white: { username: 'Student', result: 'resigned' },
          black: { username: 'Other', result: 'win' },
          end_time: (url.endsWith('/03') ? midnight - day - 1000 : midnight - 1000) / 1000,
        },
      ],
    }),
  )
  const stats = summarizeActivity([again, chess], now)
  assert.deepEqual(stats.games.slice(0, 3), [23, 1, 1])
  assert.equal(stats.streak, 3)
  assert.equal(stats.totals.losses, 2)
})

test('daily sync becomes eligible at the next Indian midnight', () => {
  assert.equal(nextActivityDay(midnight - 1).getTime(), midnight)
  assert.equal(nextActivityDay(midnight).getTime(), midnight + day)
  assert.equal(nextActivityDay(now).getTime(), midnight + day)
})
