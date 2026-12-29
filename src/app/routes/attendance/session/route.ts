import { createLocalReq, getPayload } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'
import { academyAttendanceDay, attendanceSession } from '@/lib/academy/attendance-session'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: 'Sign-in required.' }, { status: 401 })
  const owner = request.headers.get('X-Portal-Owner')
  if (owner && owner !== user.id) return Response.json({ error: 'Your signed-in account changed.' }, { status: 403 })
  const portal = getPortal(user)
  if (portal !== 'coach' && portal !== 'admin') return Response.json({ error: 'Staff access required.' }, { status: 403 })
  const { searchParams } = new URL(request.url)
  if (searchParams.has('week')) {
    const start = academyAttendanceDay(searchParams.get('week') ?? '')
    if (!start) return Response.json({}, { status: 400 })
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'attendance-sessions', user, overrideAccess: false, depth: 0, pagination: false,
      select: { batch: true, sessionDate: true },
      where: { sessionDate: { greater_than_equal: start.start.toISOString(),
        less_than: new Date(start.start.getTime() + 7 * 86400000).toISOString() } },
    })
    return Response.json(docs.map(s => (typeof s.batch === 'string' ? s.batch : s.batch.id) + ':' + s.sessionDate.slice(0,10)),
      { headers: { 'Cache-Control': 'private, no-store' } })
  }
  const batchId = searchParams.get('batchId')
  const day = academyAttendanceDay(searchParams.get('date') ?? '')
  if (!batchId || !day) return Response.json({ error: 'A batch and valid date are required.' }, { status: 400 })

  const payload = await getPayload({ config })
  const req = await createLocalReq({ user }, payload)
  const batch = await payload.find({
    collection: 'batches', user, req, overrideAccess: false, depth: 0, limit: 1,
    where: { id: { equals: batchId }, ...(portal === 'coach' ? { coaches: { equals: user.id } } : {}) },
  })
  if (!batch.docs.length) return Response.json({ error: 'Batch unavailable.' }, { status: 403 })
  return Response.json(await attendanceSession(req, batchId, day))
}
