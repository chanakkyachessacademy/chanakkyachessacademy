import { getCurrentUser } from '@/lib/auth'
import { worksheetScope } from '@/lib/worksheet'
import { renderWorksheet } from '@/lib/render-worksheet'
import { getPayload } from 'payload'
import config from '@payload-config'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return new Response(null, { status: 401 })
  const scope = worksheetScope(user)
  const { id } = await params
  if (!scope || !/^[a-f0-9]{24}$/i.test(id)) return new Response(null, { status: 404 })
  const page = Number(new URL(request.url).searchParams.get('page') ?? 1)
  if (!Number.isSafeInteger(page) || page < 1) return new Response(null, { status: 400 })
  const payload = await getPayload({ config })
  // Privileged read limited to the authenticated recipient and requested document.
  const {
    docs: [sheet],
  } = await payload.find({
    collection: 'worksheets',
    overrideAccess: true,
    depth: 0,
    limit: 1,
    where: { ...scope, id: { equals: id } },
    select: { pdf: true },
  })
  if (!sheet) return new Response(null, { status: 404 })
  try {
    const result = await renderWorksheet(sheet.pdf, page, user.id)
    if (!result) return new Response(null, { status: 404 })
    return new Response(new Uint8Array(result.image), {
      headers: {
        'Content-Type': 'image/webp',
        'X-Page-Count': String(result.count),
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'X-Frame-Options': 'DENY',
      },
    })
  } catch {
    return new Response(null, { status: 422 })
  }
}
