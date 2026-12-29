import { createLocalReq, getPayload } from 'payload'
import { seedChessData } from '@/endpoints/seed/seed-chess-data'
import { seed } from '@/endpoints/seed'
import config from '@payload-config'

export const maxDuration = 60 // Maximum allowed execution duration

export async function POST(req: Request): Promise<Response> {
  if (process.env.NODE_ENV === 'production') {
    return new Response(null, { status: 404 })
  }

  const url = new URL(req.url)
  if (req.headers.get('origin') !== url.origin) {
    return new Response('Action forbidden.', { status: 403 })
  }

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: req.headers })
  if (!user?.roles?.includes('admin')) {
    return new Response('Administrator access required.', { status: 403 })
  }

  try {
    const payloadReq = await createLocalReq({ user }, payload)
    if (url.searchParams.get('full') === 'true') {
      await seed({ payload, req: payloadReq })
    } else {
      await seedChessData({ payload, req: payloadReq })
    }

    return Response.json({ success: true, message: 'Chess academy demo data seeded.' })
  } catch (error) {
    payload.logger.error({ err: error, message: 'Error seeding data' })
    return new Response('Error seeding data.', { status: 500 })
  }
}
