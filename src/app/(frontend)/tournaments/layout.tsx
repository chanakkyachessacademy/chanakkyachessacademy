import { getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  if (!(await getCurrentUser())) redirect('/login?redirect=/tournaments')
  return children
}
