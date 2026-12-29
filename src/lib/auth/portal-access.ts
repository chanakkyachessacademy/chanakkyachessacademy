import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { dashboardFor, getPortal, portalHome, safePortalReturn, type Portal } from '@/lib/portal'

export async function portalRequest() {
  return safePortalReturn((await headers()).get('x-academy-portal-path'))
}

export async function requirePortalUser(portal: Portal, fallback = portalHome[portal] as string) {
  const user = await getCurrentUser()
  if (!user) {
    const target = await portalRequest()
    const home = portalHome[portal]
    const returnTo = target && ((portal === 'admin' && target.pathname.startsWith('/admin/')) || target.pathname === home || target.pathname.startsWith(`${home}/`))
      ? target.pathname + target.search
      : fallback
    const signIn = portal === 'coach' ? '/coach/sign-in' : '/login'
    redirect(`${signIn}?redirect=${encodeURIComponent(returnTo)}`)
  }
  if (getPortal(user) !== portal) redirect(`${dashboardFor(user)}?access=role`)
  return user
}
