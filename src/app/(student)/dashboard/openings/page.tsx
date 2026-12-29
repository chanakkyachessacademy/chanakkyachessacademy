import { Academy } from '@/components/openings/academy'
import { requirePortalUser } from '@/lib/auth/portal-access'

export const metadata = { title: 'Opening academy' }

export default async function OpeningsPage() {
  const user = await requirePortalUser('student', '/dashboard/openings')
  return <Academy userId={user.id} coach={false} />
}
