import type { MetadataRoute } from 'next'
import { academyConfig } from '@/config/academy.config'

export function GET() {
  const manifest: MetadataRoute.Manifest = {
    name: academyConfig.name,
    short_name: academyConfig.shortName,
    description: academyConfig.tagline,
    start_url: '/',
    display: 'standalone',
    background_color: '#090d16',
    theme_color: '#090d16',
    icons: [
      {
        src: academyConfig.branding.favicon || '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
      {
        src: '/favicon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  }
  return Response.json(manifest, { headers: { 'Content-Type': 'application/manifest+json' } })
}
