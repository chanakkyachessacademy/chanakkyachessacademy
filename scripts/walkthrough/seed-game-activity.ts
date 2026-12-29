import 'dotenv/config'
import assert from 'node:assert/strict'
import { localTestPersonas } from '../../src/lib/qa-personas'
import { academyDay, type Activity, nextActivityDay } from '../../src/lib/chess/game-activity'
import { parseExternalGames, type GameProvider } from '../../src/lib/chess/external-games'
import { mergeExternalGames } from '../../src/lib/chess/external-game-archive'

// Opt-in only. This replaces both profiles of the disposable walkthrough student.
assert.match(
  process.env.DATABASE_URL ?? '',
  /^mongodb:\/\/(127\.0\.0\.1|localhost):\d+\/chess_qa_[a-z0-9_]+$/,
)
assert(
  process.env.QA_DISPOSABLE_DATA === '1' &&
    process.env.QA_MAIL_CAPTURE === '1' &&
    !process.env.S3_BUCKET,
)
const { getPayload } = await import('payload')
const { default: config } = await import('../../src/payload.config')
const payload = await getPayload({ config })
try {
  const people = payload.db.collections.users
  const find = async (role: string) => {
    const email = localTestPersonas.find((p) => p.role === role)!.email
    const person = await people.findOne({ email })
    assert(person, 'Seed walkthrough accounts first')
    return person._id
  }
  const student = await find('student')
  const coach = await find('coach')
  const batch = await payload.db.collections.batches.findOne({
    coaches: coach,
    students: student,
    isActive: true,
  })
  assert(batch, 'The demo student must belong to the walkthrough coach')
  const now = Date.now()
  async function archive(
    owner: unknown,
    provider: GameProvider,
    username: string,
    counts: number[],
  ) {
    const activity: Activity = { checked: now, days: {} }
    counts.forEach((total, i) => {
      if (!total) return
      const draws = total > 2 ? 1 : 0
      const losses = total > 1 ? 1 : 0
      activity.days[academyDay(now - i * 86400000)] = {
        wins: total - losses - draws,
        losses,
        draws,
      }
    })
    const pgn =
      provider === 'lichess'
        ? '[Event "Practice"]\n[White "' +
          username +
          '"]\n[Black "Nila"]\n[Result "1-0"]\n\n1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0'
        : '[Event "Practice"]\n[White "Kavin"]\n[Black "' +
          username +
          '"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1'
    const games = mergeExternalGames(parseExternalGames(pgn), [])
    assert.equal(games.length, 1)
    await payload.db.collections['external-game-archives'].updateOne(
      { owner, provider },
      {
        $set: {
          owner,
          provider,
          username,
          activity,
          activityFailed: false,
          games,
          syncedAt: new Date(now),
          nextSyncAt: nextActivityDay(now),
          activityDue: nextActivityDay(now),
        },
      },
      { upsert: true },
    )
  }
  await people.updateOne(
    { _id: student },
    { $set: { chessProfiles: { lichess: 'aarav_demo', chessCom: 'aarav_plays' } } },
  )
  await archive(student, 'lichess', 'aarav_demo', [2, 0, 1, 2, 0, 0, 1])
  await archive(student, 'chess-com', 'aarav_plays', [1, 2, 0, 1, 2, 0, 0])
  const samples: [string, string, number[]][] = [
    ['Diya Nair', 'diya_demo', [0, 0, 0, 2, 1, 3, 1]],
    ['Kabir Shah', 'kabir_demo', [1, 2, 3, 1, 1, 2, 2]],
    ['Meera Iyer', '', []],
  ]
  for (const [name, username, counts] of samples) {
    const email = name.split(' ')[0].toLowerCase() + '@activity.example.invalid'
    const person = await people.findOneAndUpdate(
      { email },
      { $set: { name, email, roles: ['user'], chessProfiles: { lichess: username || null } } },
      { upsert: true, new: true },
    )
    assert(person)
    await payload.db.collections.batches.updateOne(
      { _id: batch._id },
      { $addToSet: { students: person._id } },
    )
    if (username) await archive(person._id, 'lichess', username, counts)
  }
  console.log('Game activity demo ready for', academyDay(now))
} finally {
  await payload.destroy()
}
