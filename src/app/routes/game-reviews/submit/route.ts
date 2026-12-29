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
    const { reviewId, status, keyMistakes, studyPlan, annotatedPgn, coachFeedback, expectedVersion } = body

    if (!reviewId) {
      return NextResponse.json({ error: 'reviewId is required' }, { status: 400 })
    }

    // Verify existing review
    const existingReview = await payload.findByID({
      collection: 'game-reviews',
      id: reviewId,
      depth: 1,
      user,
      overrideAccess: false,
      disableErrors: true,
    })

    if (!existingReview) {
      return NextResponse.json({ error: 'Game review not found' }, { status: 404 })
    }

    if (expectedVersion && existingReview.updatedAt !== expectedVersion) {
      return NextResponse.json({ error: 'The review changed. Refresh and review the latest version.' }, { status: 409 })
    }

    const newStatus = status === 'completed' ? 'completed' : 'in-review'

    const updateData: Record<string, any> = {
      status: newStatus,
      assignedCoach: user.id,
      keyMistakes: keyMistakes ?? existingReview.keyMistakes ?? '',
      studyPlan: studyPlan ?? existingReview.studyPlan ?? '',
      annotatedPgn: annotatedPgn ?? existingReview.annotatedPgn ?? '',
    }

    if (newStatus === 'completed') {
      updateData.completedAt = new Date().toISOString()
    }

    // Convert coach feedback string to richText format if provided as text
    if (typeof coachFeedback === 'string' && coachFeedback.trim()) {
      updateData.coachFeedback = {
        root: {
          type: 'root',
          format: '',
          indent: 0,
          version: 1,
          children: [
            {
              type: 'paragraph',
              format: '',
              indent: 0,
              version: 1,
              children: [
                {
                  mode: 'normal',
                  text: coachFeedback.trim(),
                  type: 'text',
                  style: '',
                  detail: 0,
                  format: 0,
                  version: 1,
                },
              ],
              direction: 'ltr',
            },
          ],
          direction: 'ltr',
        },
      }
    }

    const updated = await payload.update({
      collection: 'game-reviews',
      id: reviewId,
      data: updateData,
      user,
      overrideAccess: false,
    })

    // If marked as completed, send in-app notification to the student
    if (newStatus === 'completed') {
      const studentId =
        typeof existingReview.student === 'object'
          ? (existingReview.student as any)?.id
          : existingReview.student

      const gameTitle =
        typeof existingReview.game === 'object'
          ? (existingReview.game as any)?.title || 'Chess Game'
          : 'Chess Game'

      if (studentId) {
        try {
          await payload.create({
            collection: 'notifications',
            data: {
              user: studentId,
              type: 'game-review',
              message: `Coach ${(user as any).name || 'Your coach'} completed your game review for "${gameTitle}".`,
              link: '/dashboard#game-reviews',
              isRead: false,
            },
            overrideAccess: true,
          })
        } catch (notifErr) {
          console.error('Failed to create notification for student:', notifErr)
        }
      }
    }

    return NextResponse.json({ success: true, review: updated })
  } catch (err: unknown) {
    if (err instanceof APIError && err.status < 500) return NextResponse.json({ error: err.message }, { status: err.status })
    return NextResponse.json({ error: 'Could not save the review.' }, { status: 500 })
  }
}
