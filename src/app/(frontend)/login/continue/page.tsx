import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { signInDestination } from '@/lib/portal'

export default async function ContinueSignIn({ searchParams }: { searchParams: Promise<{ redirect?: string }> }) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  redirect(signInDestination(user, (await searchParams).redirect))
}
