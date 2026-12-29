import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'
import { exhibitionPath } from '@/lib/chess/exhibition-path'

export default async function LegacyExhibitions() {
  const role = getPortal(await getCurrentUser())
  redirect(exhibitionPath(role === 'admin' ? 'admin' : 'coach'))
}
