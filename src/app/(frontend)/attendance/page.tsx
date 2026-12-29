import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'

export default async function LegacyAttendance() {
  const user = await getCurrentUser()
  if (!user) redirect('/login?redirect=%2Fattendance')
  const role = getPortal(user)
  redirect(role === 'coach' ? '/coach/attendance' : role === 'admin' ? '/admin/collections/attendance-sessions' : '/dashboard/attendance')
}
