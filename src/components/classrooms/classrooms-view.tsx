import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import type { User } from '@/payload-types'
import { ClassroomsListClient } from './classrooms-list-client'
import { getPortalNow } from '@/components/portal/portal-ui'

export async function ClassroomsView({
  basePath,
  user: authenticatedUser,
}: {
  basePath: string
  user?: User
}) {
  const user = authenticatedUser ?? (await getCurrentUser())
  if (!user) redirect('/login')
  return (
    <ClassroomsListClient
      basePath={basePath}
      isCoach={basePath.startsWith('/coach')}
      nowMs={getPortalNow()}
    />
  )
}
