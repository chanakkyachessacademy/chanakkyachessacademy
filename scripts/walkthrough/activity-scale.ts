import assert from 'node:assert/strict'
import { runActivityBatch } from '../../src/lib/chess/activity-store'
import { reconcileExternalProfiles } from '../../src/lib/chess/external-game-archive'
import { nextActivityDay } from '../../src/lib/chess/game-activity'
import { ProviderError } from '../../src/lib/chess/external-game-provider'

assert.match(
  process.env.DATABASE_URL ?? '',
  /^mongodb:\/\/127\.0\.0\.1:\d+\/chess_qa_activity_scale_[a-z0-9_]+$/,
)
assert.equal(process.env.QA_DISPOSABLE_DATA, '1')
assert.equal(process.env.QA_MAIL_CAPTURE, '1')
const { getPayload } = await import('payload')
const { default: config } = await import('../../src/payload.config')
const payload = await getPayload({ config })
try {
  const users = payload.db.collections.users
  const archives = payload.db.collections['external-game-archives']
  assert.equal(await users.countDocuments(), 0, 'Use an empty disposable database')
  const students = Array.from({ length: 250 }, (_, i) => ({
    email: `student${i}@example.invalid`,
    name: `Student ${i}`,
    roles: ['user'],
    chessProfiles: { lichess: `student${i}`, chessCom: `student${i}` },
  }))
  await users.collection.insertMany(students)
  const providers = ['lichess', 'chess-com'] as const
  await reconcileExternalProfiles(payload, new Date())
  assert.equal(await archives.countDocuments(), 500)
  const until = nextActivityDay(Date.now()).getTime()
  const seen = new Set<string>()
  for (const provider of providers) {
    const job = { provider, until, batch: 0 }
    const limited = await runActivityBatch(payload, job, until, async () => {
      throw new ProviderError('simulated throttle', 429)
    })
    assert.equal(limited.delay, 65)
    assert.equal(limited.failed, 1)
    const load = async (site: string, name: string, checked: number) => {
      const key = site + name
      assert(!seen.has(key), 'repeated successful profile')
      seen.add(key)
      return { checked, days: {} }
    }
    const interrupted = await runActivityBatch(payload, job, Date.now() - 1, load)
    assert.equal(interrupted.delay, 0)
    const first = await runActivityBatch(payload, job, until, load)
    assert.equal(first.updated, 249)
    assert(first.delay && first.delay > 0)
    // Advance the one retry without waiting five minutes.
    await archives.updateOne(
      { provider, activityFailed: true },
      { $set: { activityDue: new Date() } },
    )
    const retry = await runActivityBatch(payload, job, until, load)
    assert.equal(retry.updated, 1)
    assert.equal(retry.delay, null)
    assert.equal((await runActivityBatch(payload, job, until, load)).updated, 0)
  }
  assert.equal(seen.size, 500)
  assert.equal(
    await archives.countDocuments({ activityDue: new Date(until), activityFailed: false }),
    500,
  )
  console.log('Passed: 250 students, 500 profiles, throttle, timeout, retry and duplicate delivery')
} finally {
  await payload.destroy()
}
