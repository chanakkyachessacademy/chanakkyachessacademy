import { getPayload } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { classroomVideoUrl } from '@/lib/classroom-video'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  const { id } = await params
  if (!user || !/^[a-f0-9]{24}$/.test(id)) return new Response(null, { status: 404 })
  const payload = await getPayload({ config })
  const room = await payload.findByID({ collection: 'classrooms', id, user, overrideAccess: false, depth: 0, disableErrors: true })
  if (!room?.active || (room.videoProvider && room.videoProvider!=='jitsi')) return new Response(null, { status: 404 })
  const moderator = user.roles.includes('admin') || (user.roles.includes('coach') && room.coach === user.id)
  const url = classroomVideoUrl(room.liveSession ? id+'-'+room.liveSession : id, user, moderator)
  if (!url) return Response.json({ error: 'Classroom video is unavailable.' }, { status: 503 })
  return Response.json({ url }, { headers: { 'Cache-Control': 'private, no-store' } })
}
