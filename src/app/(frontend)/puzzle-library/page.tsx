import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'


export default async function LibraryPage() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || !user.roles.some((role) => role === 'coach' || role === 'admin')) redirect('/')
  redirect(user.roles.includes('coach') ? '/coach/puzzle-library' : '/admin/puzzle-library')
}
