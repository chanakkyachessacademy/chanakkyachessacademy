import type { Metadata, Viewport } from 'next'
import { AcademyDocument } from '@/components/academy-document'
import { academyBranding } from '@/lib/academy/branding'
import '../(frontend)/globals.css'

export const metadata: Metadata = {
  title: { default: 'Coach Dashboard', template: '%s | Coach Panel' },
  manifest: '/coach.webmanifest',
  appleWebApp: { capable: true, title: 'Coach Panel' },
  icons: { apple: '/logo/coach-192.png' },
  robots: { index: false, follow: false },
}

export const viewport: Viewport = { themeColor: '#090d16' }

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const { colors } = await academyBranding()
  return <AcademyDocument brandColors={colors}>{children}</AcademyDocument>
}
