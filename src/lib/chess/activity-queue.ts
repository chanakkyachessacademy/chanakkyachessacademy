import { send } from '@vercel/queue'
import type { ActivityJob } from './activity-store'

export async function enqueueActivity(job: ActivityJob, delaySeconds: number) {
  await send('game-activity', job, {
    idempotencyKey: `activity-${job.until}-${job.provider}-${job.batch}`,
    delaySeconds,
  })
}
