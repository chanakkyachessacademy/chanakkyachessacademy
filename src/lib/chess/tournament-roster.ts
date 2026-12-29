import { getPayload } from 'payload'
import config from '@payload-config'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { getPortal } from '@/lib/portal'
import type { StaffPortal } from './exhibition-path'

export async function roster(portal: StaffPortal) {
  const user = await requirePortalUser(portal === 'management' ? 'admin' : portal)
  const payload = await getPayload({ config })
  if (portal !== 'coach') {
    const { docs } = await payload.find({
      collection: 'users',
      user,
      overrideAccess: false,
      depth: 0,
      pagination: false,
      where: { roles: { equals: 'user' } },
      select: { name: true, roles: true },
      sort: 'name',
    })
    return { students: docs.filter((student) => getPortal(student) === 'student'), user, payload }
  }
  const batches = await payload.find({
    collection: 'batches',
    user,
    overrideAccess: false,
    depth: 0,
    pagination: false,
    where: {
      isActive: { equals: true },
      coaches: { equals: user.id },
    },
  })
  const ids = new Set(
    batches.docs.flatMap((b) => (b.students ?? []).map((s) => (typeof s === 'string' ? s : s.id))),
  )
  const students = ids.size
    ? (
        await payload.find({
          collection: 'users',
          depth: 0,
          pagination: false,
          where: { id: { in: [...ids] } },
          select: { name: true, roles: true },
          sort: 'name',
        })
      ).docs
    : []
  return { students: students.filter((student) => getPortal(student) === 'student'), user, payload }
}
