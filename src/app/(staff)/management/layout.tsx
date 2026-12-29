import { requirePortalUser } from '@/lib/auth/portal-access'
import { academyBranding } from '@/lib/academy/branding'
import { Shell } from './controls'
import { PortalAccessNotice } from '@/components/auth/portal-access-notice'
import './styles.css'
export const metadata = {
  title: { absolute: 'Academy management' },
  manifest: '/manifest.webmanifest',
  appleWebApp: { title: 'Academy management' },
}
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requirePortalUser('admin')
  return <Shell brand={(await academyBranding()).name}><PortalAccessNotice />{children}</Shell>
}
