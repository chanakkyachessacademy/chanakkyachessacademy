import { notFound, redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { signInDestination } from '@/lib/portal'

export async function legacyClassrooms(id?: string) {
  if (id && !/^[a-f0-9]{24}$/i.test(id)) notFound()
  const path = id ? `/classrooms/${id}` : '/classrooms'
  const user = await getCurrentUser()
  if (!user) redirect(`/login?redirect=${encodeURIComponent(path)}`)
  redirect(signInDestination(user, path))
}
