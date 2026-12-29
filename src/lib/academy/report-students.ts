import config from '@payload-config'
import { createLocalReq, getPayload } from 'payload'
import { coachRoster } from '@/access/coach-roster'
import { getPortal } from '@/lib/portal'
import type { User } from '@/payload-types'

export async function reportStudents(user: User & { collection: 'users' }) {
  const portal = getPortal(user)
  if (portal !== 'coach' && portal !== 'admin') return []
  const payload = await getPayload({ config })
  const ids = portal === 'coach' ? await coachRoster(await createLocalReq({ user }, payload)) : undefined
  if (ids?.length === 0) return []
  const { docs } = await payload.find({
    collection: 'users', depth: 0, pagination: false, sort: 'name', select: { name: true },
    where: ids ? { id: { in: ids } } : { roles: { in: ['user'] } },
  })
  return docs.map(({ id, name }) => ({ id, name: name || 'Unnamed student' }))
}
