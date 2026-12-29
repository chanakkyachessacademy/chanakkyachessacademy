import { studentSummary } from '@/lib/student-summary'
import { notFound } from 'next/navigation'
import { requireCoachUser } from '../../require-coach-user'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { CoachReviewClient } from './review-client'
import { academyConfig } from '@/config/academy.config'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: `Game Review Studio — Coach Panel | ${academyConfig.name}`,
}

export default async function ReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireCoachUser()

  const payload = await getPayload({ config: configPromise })

  let review: any
  try {
    review = await payload.findByID({
      collection: 'game-reviews',
      id,
      depth: 2,
      overrideAccess: false,
      user,
    })
  } catch {
    notFound()
  }

  const studentId = typeof review.student === 'string' ? review.student : review.student?.id
  const student = studentId ? await payload.findByID({
    collection: 'users', id: studentId, depth: 0, disableErrors: true, select: { name: true, email: true, chessProfile: true },
  }) : null
  const game = review.game as any

  return (
    <CoachReviewClient
      review={review}
      student={student && {
        id: student.id, name: student.name, email: student.email,
        summary: studentSummary(student.chessProfile),
      }}
      game={game}
      coach={user}
    />
  )
}
