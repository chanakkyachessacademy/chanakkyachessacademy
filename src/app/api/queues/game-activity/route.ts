import { handleCallback } from '@vercel/queue'
import { getPayload } from 'payload'
import config from '@payload-config'
import { enqueueActivity } from '@/lib/chess/activity-queue'
import { runActivityBatch, type ActivityJob } from '@/lib/chess/activity-store'
import { nextActivityDay } from '@/lib/chess/game-activity'

export const maxDuration = 120

const consume = handleCallback<ActivityJob>(async (job) => {
  const started = Date.now()
  if (job.until !== nextActivityDay(started).getTime()) return
  if (job.provider !== 'lichess' && job.provider !== 'chess-com') return
  const payload = await getPayload({ config })
  const result = await runActivityBatch(payload, job, started + 75000)
  payload.logger.info({
    msg: 'Daily game activity',
    provider: job.provider,
    batch: job.batch,
    ...result,
  })
  if (result.delay !== null) {
    await enqueueActivity({ ...job, batch: job.batch + 1 }, result.delay)
  }
})

// Vercel routes this private trigger. Local maintenance runs inline instead.
export async function POST(request: Request) {
  if (process.env.VERCEL !== '1') return new Response(null, { status: 404 })
  return consume(request)
}
