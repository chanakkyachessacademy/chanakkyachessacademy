import { studentSummary } from '@/lib/student-summary'
import { requireCoachUser } from '../require-coach-user'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { ReviewsListClient } from './reviews-list-client'
import { academyConfig } from '@/config/academy.config'

export const dynamic = 'force-dynamic'
export const metadata = { title: `Game Reviews — Coach Panel | ${academyConfig.name}` }

export default async function ReviewsPage() {
  const user = await requireCoachUser()

  const payload = await getPayload({ config: configPromise })

  const { docs: reviews } = await payload.find({
    collection: 'game-reviews',
    depth: 1,
    sort: '-createdAt',
    limit: 100,
    overrideAccess: false,
    user,
  })

  const studentIds = [...new Set(reviews.map(({ student }) => typeof student === 'string' ? student : student?.id).filter(Boolean))]
  // The review query has already authorized this coach to see these learners.
  const students = studentIds.length ? (await payload.find({
    collection: 'users', where: { id: { in: studentIds } }, pagination: false, depth: 0,
    select: { name: true, email: true, chessProfile: true },
  })).docs : []
  const learners = new Map(students.map(student => [student.id, student]))

  const formattedReviews = reviews.map((r: any) => {
    const learner = learners.get(typeof r.student === 'string' ? r.student : r.student?.id)
    return {
      id: r.id,
      status: r.status,
      requestNote: r.requestNote,
      createdAt: r.createdAt,
      completedAt: r.completedAt,
      student: learner ? { id: learner.id, name: [learner.name || learner.email, studentSummary(learner.chessProfile)].filter(Boolean).join(' · '), email: learner.email } : {},
      game: {
        id: r.game?.id,
        title: r.game?.title,
        result: r.game?.result,
        timeControl: r.game?.timeControl,
      },
    }
  })

  return <ReviewsListClient initialReviews={formattedReviews} />
}
