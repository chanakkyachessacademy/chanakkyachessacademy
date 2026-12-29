import { NextRequest, NextResponse } from 'next/server'
import { APIError, getPayload } from 'payload'
import configPromise from '@payload-config'

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: req.headers })

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = (user as any).roles || []
    if (!roles.includes('coach') && !roles.includes('admin')) {
      return NextResponse.json({ error: 'Forbidden — coaches and admins only' }, { status: 403 })
    }

    const body = await req.json()
    const { reviewId } = body

    if (!reviewId) {
      return NextResponse.json({ error: 'reviewId is required' }, { status: 400 })
    }

    const updated = await payload.update({
      collection: 'game-reviews',
      id: reviewId,
      data: {
        assignedCoach: user.id,
        status: 'in-review',
      },
      overrideAccess: false,
      user,
    })

    return NextResponse.json({ success: true, review: updated })
  } catch (err: unknown) {
    if (err instanceof APIError && err.status < 500) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: 'Could not claim the review.' }, { status: 500 })
  }
}
