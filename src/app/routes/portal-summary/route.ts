import config from '@payload-config'
import { Forbidden, getPayload } from 'payload'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'

export const dynamic = 'force-dynamic'
const options = { headers: { 'Cache-Control': 'private, no-store' } }

export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: 'Sign in to continue.' }, { ...options, status: 401 })
  const portal = getPortal(user)
  const owner = request.headers.get('X-Portal-Owner')
  const role = request.headers.get('X-Portal-Role')
  if ((owner && owner !== user.id) || (role && role !== portal)) {
    return Response.json({ error: 'Your signed-in account changed.' }, { ...options, status: 403 })
  }
  const kind = new URL(request.url).searchParams.get('kind')
  if ((portal !== 'student' && portal !== 'coach') ||
      (kind === 'schedule' && portal !== 'coach') || (kind === 'next-class' && portal !== 'student')) {
    return Response.json({ error: 'This dashboard is unavailable to your account.' }, { ...options, status: 403 })
  }

  const payload = await getPayload({ config })
  if (kind === 'classrooms' || kind === 'next-class') {
    const { docs } = await payload.find({
      collection: 'classrooms', select: { title: true, startsAt: true, active: true, batch: true, student: true },
      user, overrideAccess: false, depth: 0, sort: kind === 'next-class' ? 'startsAt' : '-startsAt', ...(kind === 'next-class' ? { limit: 1 } : { pagination: false }),
      ...(kind === 'next-class' ? { where: { startsAt: { greater_than_equal: new Date().toISOString() } } } : {}),
    }).catch((error: unknown) => {
      // Students without a batch have no classroom access yet.
      if (portal === 'student' && error instanceof Forbidden) return { docs: [] }
      throw error
    })
    return Response.json(docs.map(({ id, title, startsAt, active, batch, student }) => ({
      id, title, startsAt, active, privateLesson: Boolean(student) || !batch,
    })), options)
  }
  if (kind === 'schedule') {
    const { docs } = await payload.find({
      collection: 'batches', where: { isActive: { equals: true } }, user, overrideAccess: false,
      depth: 1, pagination: false, sort: 'name',
      select: { name: true, branch: true, coaches: true, scheduleDays: true, timing: true },
      populate: { branches: { name: true, location: true }, users: { name: true } },
    })
    return Response.json(docs.map(batch => {
      const branch = typeof batch.branch === 'object' ? batch.branch : null
      return {
        id: batch.id, name: batch.name, branchKey: branch?.id ?? '',
        branchName: branch?.name ?? 'Unassigned branch', branchLocation: branch?.location,
        scheduleDays: batch.scheduleDays ?? [], timing: batch.timing,
        coaches: (batch.coaches ?? []).flatMap(coach => typeof coach === 'string'
          ? (coach === user.id ? [user.name ?? 'You'] : [])
          : coach.name ? [coach.name] : []),
      }
    }), options)
  }
  return Response.json({ error: 'Unknown dashboard summary.' }, { ...options, status: 400 })
}
