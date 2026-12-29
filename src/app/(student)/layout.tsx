import type { Metadata, Viewport } from 'next'
import { AcademyDocument } from '@/components/academy-document'
import { academyBranding } from '@/lib/academy/branding'
import '../(frontend)/globals.css'

export async function generateMetadata(): Promise<Metadata> {
  const { host } = await academyBranding()
  return {
    title: { default: 'Student Dashboard', template: '%s | Student Dashboard' },
    manifest: '/dashboard.webmanifest',
    appleWebApp: { capable: true, title: 'Student Dashboard' },
    icons: { apple: '/logo/coach-192.png' },
    robots: { index: false, follow: false },
    ...(host ? { alternates: { canonical: `https://${host}` } } : {}),
  }
}

export const viewport: Viewport = { themeColor: '#090d16' }

export default async function StudentRootLayout({ children }: { children: React.ReactNode }) {
  const { colors } = await academyBranding()
  return <AcademyDocument brandColors={colors}>{children}</AcademyDocument>
}
