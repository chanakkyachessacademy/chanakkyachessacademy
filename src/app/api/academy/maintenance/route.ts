import { timingSafeEqual } from 'node:crypto'
import { getPayload } from 'payload'
import config from '@payload-config'
import { maintainAcademyRecords } from '@/lib/academy/maintenance'
import { reconcileExternalProfiles, syncExternalArchives } from '@/lib/chess/external-game-archive'
import { refreshActivity } from '@/lib/chess/activity-store'
import { getCurrentUser } from '@/lib/auth'
import { runWhatsAppFeeReminders } from '@/lib/academy/whatsapp-fees'

export const maxDuration = 120

async function run(scheduled = false) {
  const payload = await getPayload({ config })
  const now = new Date()
  const academyJob = maintainAcademyRecords(payload, now)
  const whatsappJob = scheduled ? academyJob.then(() => runWhatsAppFeeReminders(payload, now).catch(() => {
    payload.logger.error('WhatsApp fee reminder job failed. Check the reminder history.')
    return { error: 'WhatsApp fee reminder job failed.' }
  })) : undefined
  const profiles = reconcileExternalProfiles(payload, now)
  const replayJob = profiles.then(() => syncExternalArchives(payload, now))
  const activityJob = (process.env.VERCEL === '1' ? profiles : replayJob).then(() =>
    scheduled ? refreshActivity(payload, now) : 0,
  )
  const [academy, externalGames, whatsapp, activity] = await Promise.all([
    academyJob, replayJob, whatsappJob, activityJob,
  ])
  return Response.json({ academy, externalGames, activity, whatsapp }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  const supplied = Buffer.from(request.headers.get('authorization') ?? '')
  const expected = Buffer.from(`Bearer ${secret ?? ''}`)
  if (!secret || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return run(true)
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin || !(await getCurrentUser())?.roles.includes('admin')) {
    return Response.json({ error: 'Unauthorized' }, { status: 403 })
  }
  return run()
}
