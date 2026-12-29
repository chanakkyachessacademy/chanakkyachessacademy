import { getPayload } from 'payload'
import config from '@payload-config'

export const dynamic = 'force-dynamic'

export async function GET() {
  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({
    slug: 'ai-settings',
    select: { enabled: true, features: true },
  })
  return Response.json({
    chat: settings.enabled !== false && settings.features?.studentChatBot !== false,
    puzzleHints: settings.enabled !== false && settings.features?.puzzleHints !== false,
  }, { headers: { 'Cache-Control': 'no-store' } })
}
