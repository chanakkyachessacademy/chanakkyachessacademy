import type { MetadataRoute } from 'next'
import { academyConfig } from '@/config/academy.config'

export function GET() {
  const manifest: MetadataRoute.Manifest = {
    id: '/dashboard',
    name: `${academyConfig.name} Student Dashboard`,
    short_name: 'Student Dashboard',
    start_url: '/dashboard',
    scope: '/dashboard',
    display: 'standalone',
    background_color: '#090d16',
    theme_color: '#090d16',
    icons: [
      { src: '/logo/coach-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/logo/coach-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
  return Response.json(manifest, { headers: { 'Content-Type': 'application/manifest+json' } })
}
