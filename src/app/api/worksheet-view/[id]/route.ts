import { getCurrentUser } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@payload-config'
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return new Response(null, { status: 401 })
  const { id } = await params
  const payload = await getPayload({ config })
  const sheet = await payload.findByID({
    collection: 'worksheets',
    id,
    user,
    overrideAccess: false,
    disableErrors: true,
    depth: 0,
    select: { pdf: true },
  })
  if (!sheet) return new Response(null, { status: 404 })
  return new Response(new Uint8Array(Buffer.from(sheet.pdf, 'base64')), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
    },
  })
}
