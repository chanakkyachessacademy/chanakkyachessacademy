import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'

export default async function LegacyBranchManagement({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await getCurrentUser()
  const portal = getPortal(user)
  const { status } = await searchParams
  const query = typeof status === 'string' ? `?status=${encodeURIComponent(status)}` : ''
  if (portal === 'admin') redirect('/admin/branch-schedules' + query)
  if (portal === 'coach' || !user) redirect('/coach/schedule/branches' + query)
  redirect(portal === 'student' ? '/dashboard?access=role' : '/no-access')
}
