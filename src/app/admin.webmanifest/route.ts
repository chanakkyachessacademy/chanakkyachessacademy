import type { MetadataRoute } from 'next'
import { academyConfig } from '@/config/academy.config'

export function GET() {
  const manifest: MetadataRoute.Manifest = {
    id: '/admin',
    name: `${academyConfig.name} Admin Dashboard`,
    short_name: 'Admin Dashboard',
    start_url: '/admin',
    scope: '/admin',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      { src: '/logo/coach-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/logo/coach-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
  return Response.json(manifest, { headers: { 'Content-Type': 'application/manifest+json' } })
}
