import { classroomSummaries } from '@/lib/classroom-series'
import config from '@payload-config'
import { getPayload } from 'payload'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'

export const dynamic = 'force-dynamic'
const classroomFields = {
  title: true, startsAt: true, active: true, batch: true, student: true,
  students: true, coach: true, createdAt: true, seriesId: true,
} as const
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
    if (portal === 'student') {
      // Invitations need titles and times before the room opens. Never return the meeting URL or roster.
      const {docs:batches}=await payload.find({collection:'batches',overrideAccess:true,depth:0,pagination:false,
        where:{isActive:{equals:true},students:{equals:user.id}},select:{coaches:true}})
      if(!batches.length)return Response.json([],options)
      const coaches=[...new Set(batches.flatMap(b=>b.coaches??[]).map(c=>typeof c==='string'?c:c.id))]
      const future={startsAt:{greater_than_equal:new Date().toISOString()}}
      const {docs:rooms}=await payload.find({collection:'classrooms',overrideAccess:true,depth:0,
        select: classroomFields,
        sort:'startsAt',...(kind==='next-class'?{limit:1}:{pagination:false}),
        where:{and:[kind==='next-class'?future:{or:[future,{active:{equals:true}}]},
          {or:[
            {batch:{in:batches.map(b=>b.id)},or:[{student:{exists:false}},{student:{equals:null}},{student:{equals:user.id}}]},
            {coach:{in:coaches},students:{equals:user.id}},
          ]}]}})
      return Response.json(classroomSummaries(rooms),options)
    }
    const { docs } = await payload.find({
      collection: 'classrooms', select: classroomFields,
      user, overrideAccess: false, depth: 0, sort: kind === 'next-class' ? 'startsAt' : '-startsAt', ...(kind === 'next-class' ? { limit: 1 } : { pagination: false }),
      ...(kind === 'next-class' ? { where: { startsAt: { greater_than_equal: new Date().toISOString() } } } : {}),
    })
    return Response.json(classroomSummaries(docs), options)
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
