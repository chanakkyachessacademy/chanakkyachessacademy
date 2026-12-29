import type { Metadata, Viewport } from 'next'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { portalRequest, requirePortalUser } from '@/lib/auth/portal-access'
import { dashboardFor, getPortal, isAdminOperationPath } from '@/lib/portal'
import './operations.css'

export const metadata: Metadata = {
  manifest: '/admin.webmanifest',
  appleWebApp: { capable: true, title: 'Admin Dashboard' },
}

export const viewport: Viewport = { themeColor: '#ffffff' }

export default async function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (user && getPortal(user) !== 'admin') redirect(`${dashboardFor(user)}?access=role`)
  const pathname = (await portalRequest())?.pathname
  if (pathname && isAdminOperationPath(pathname)) {
    await requirePortalUser('admin')
  }
  return children
}
