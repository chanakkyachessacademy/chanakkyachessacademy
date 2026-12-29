import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { lessonCompletionPercent } from '@/lib/student-learning'
import configPromise from '@payload-config'
import { getPortal } from '@/lib/portal'

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: req.headers })

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (getPortal(user) !== 'student') return NextResponse.json({ error: 'A student account is required.' }, { status: 403 })

    const body = await req.json()
    const { videoClassId, watchPercent = 100, courseId } = body

    if (!videoClassId) {
      return NextResponse.json({ error: 'videoClassId is required' }, { status: 400 })
    }

    // Find existing progress record for this user + video
    const existing = await payload.find({
      collection: 'progress',
      where: {
        and: [{ user: { equals: user.id } }, { videoClass: { equals: videoClassId } }],
      },
      limit: 1,
      overrideAccess: false,
      user,
    })

    const updateData: Record<string, unknown> = {
      watchPercent,
      ...(courseId ? { course: courseId } : {}),
    }

    if (watchPercent >= lessonCompletionPercent) {
      updateData.completedAt = new Date().toISOString()
    }

    if (existing.docs.length > 0) {
      const updated = await payload.update({
        collection: 'progress',
        id: existing.docs[0].id,
        data: updateData,
        overrideAccess: false,
        user,
      })
      return NextResponse.json({ success: true, progress: updated })
    } else {
      const created = await payload.create({
        collection: 'progress',
        data: {
          user: user.id,
          videoClass: videoClassId,
          ...updateData,
        },
        overrideAccess: false,
        user,
      })
      return NextResponse.json({ success: true, progress: created })
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
