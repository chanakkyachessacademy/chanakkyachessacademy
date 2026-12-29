import type { Payload } from 'payload'
import type { User } from '@/payload-types'
import { profileKey } from './external-game-archive'
import { type Activity, loadActivity, nextActivityDay } from './game-activity'
import { ProviderError } from './external-game-provider'
import { publicChessUsername, type GameProvider } from './external-games'

type Profile = Pick<User, 'id' | 'chessProfiles'>
type Row = {
  _id: string
  owner: unknown
  provider: GameProvider
  username: string
  activity?: Activity
  activityDue?: Date
  activityFailed?: boolean
}

// Only pass the signed-in student or members of the requesting coach's verified roster.
export async function readActivity(payload: Payload, students: Profile[]) {
  const rows = await payload.db.collections['external-game-archives']
    .find(
      { owner: { $in: students.map((student) => student.id) } },
      { owner: 1, provider: 1, username: 1, activity: 1, activityFailed: 1 },
    )
    .lean<Row[]>()
  const byOwner = new Map(
    rows.map((row) => [`${String(row.owner)}:${row.provider}:${row.username}`, row]),
  )
  return students.map((student) =>
    (['lichess', 'chess-com'] as const).flatMap((provider) => {
      const username = publicChessUsername(student.chessProfiles?.[profileKey[provider]] ?? '')
      if (!username) return []
      const row = byOwner.get(`${student.id}:${provider}:${username}`)
      return [
        {
          provider,
          username,
          activity: row?.activity,
          failed: row?.activityFailed,
        },
      ]
    }),
  )
}

export type ActivityJob = { provider: GameProvider; until: number; batch: number }

// Process one provider serially. A page limits memory, never the daily roster.
export async function runActivityBatch(
  payload: Payload,
  job: ActivityJob,
  deadline: number,
  load = loadActivity,
) {
  const { provider, until } = job
  const model = payload.db.collections['external-game-archives']
  let updated = 0
  let failed = 0
  let pause = 0
  while (Date.now() < Math.min(deadline, until)) {
    const now = new Date()
    const due = { provider, $or: [{ activityDue: null }, { activityDue: { $lte: now } }] }
    const rows = await model
      .find(due, {
        owner: 1,
        username: 1,
        activity: 1,
        activityFailed: 1,
        activityDue: 1,
      })
      .sort({ activityDue: 1 })
      .limit(50)
      .lean<Row[]>()
    if (!rows.length) break
    const { docs } = await payload.find({
      collection: 'users',
      where: { id: { in: rows.map((row) => String(row.owner)) } },
      depth: 0,
      pagination: false,
      select: { chessProfiles: true },
    })
    const owners = new Map(docs.map((student) => [student.id, student.chessProfiles]))
    for (const row of rows) {
      if (Date.now() >= Math.min(deadline, until)) break
      const { username, _id } = row
      const linked = publicChessUsername(
        owners.get(String(row.owner))?.[profileKey[provider]] ?? '',
      )
      if (linked !== username) {
        // Do not let a removed or changed account block every following page.
        await model.updateOne({ ...due, _id, username }, { $set: { activityDue: new Date(until) } })
        continue
      }
      const lease = new Date(Date.now() + 120000)
      const claim = await model.updateOne(
        { ...due, _id, username },
        { $set: { activityDue: lease } },
      )
      if (!claim.modifiedCount) continue
      const filter = { _id, username, activityDue: lease }
      let activity: Activity
      try {
        activity = await load(provider, username, Date.now(), row.activity)
      } catch (error) {
        const status = error instanceof ProviderError ? error.status : 0
        // A failed retry is due at midnight. Only a failure scheduled within
        // this same day has already used its first attempt.
        const retried = row.activityFailed && (row.activityDue?.getTime() ?? 0) > until - 86400000
        const retryAt = retried || status === 404 ? until : Math.min(until, Date.now() + 300000)
        await model.updateOne(filter, {
          $set: { activityFailed: true, activityDue: new Date(retryAt) },
        })
        failed++
        if (status === 429) {
          pause = 65
          break
        }
        continue
      }
      const saved = await model.updateOne(filter, {
        $set: {
          activity,
          activityFailed: false,
          activityDue: new Date(until),
        },
      })
      updated += saved.modifiedCount
    }
    if (pause) break
  }
  // Includes abandoned leases and delayed retries, excluding tomorrow's work.
  const next = await model
    .findOne(
      { provider, $or: [{ activityDue: null }, { activityDue: { $lt: new Date(until) } }] },
      { activityDue: 1 },
    )
    .sort({ activityDue: 1 })
    .lean<Pick<Row, 'activityDue'>>()
  const delay = Math.max(
    pause,
    Math.ceil(((next?.activityDue?.getTime() ?? 0) - Date.now()) / 1000),
  )
  return { updated, failed, delay: next && Date.now() + delay * 1000 < until ? delay : null }
}

export async function refreshActivity(payload: Payload, now: Date) {
  const until = nextActivityDay(now.getTime()).getTime()
  const jobs = (['lichess', 'chess-com'] as const).map((provider) => ({
    provider,
    until,
    batch: 0,
  }))
  if (process.env.VERCEL === '1') {
    const { enqueueActivity } = await import('./activity-queue')
    // Give the four scheduled replay downloads time to finish before querying the same providers.
    await Promise.all(jobs.map((job) => enqueueActivity(job, 75)))
    return { queued: jobs.length }
  }
  // Self-hosted and local installations need no queue credentials.
  const results = await Promise.all(
    jobs.map(async (job) => {
      let total = 0
      while (Date.now() < until) {
        const result = await runActivityBatch(payload, job, until)
        total += result.updated
        const delay = result.delay
        if (delay === null) break
        await new Promise((resolve) => setTimeout(resolve, delay * 1000))
      }
      return total
    }),
  )
  return results[0] + results[1]
}
