import { getPayload } from 'payload'
import config from '@payload-config'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import GameViewer from '@/components/chess/game-viewer'
import { requirePortalUser } from '@/lib/auth/portal-access'

export default async function ReviewLine({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requirePortalUser('student', '/dashboard/review-line/' + id)
  const payload = await getPayload({ config })
  const review = await payload.findByID({
    collection: 'game-reviews', id, user, overrideAccess: false, disableErrors: true,
    depth: 0, select: { status: true, annotatedPgn: true, studyPlan: true },
  })
  if (review?.status !== 'completed' || !review.annotatedPgn) notFound()
  return (
    <section className="space-y-5">
      <Link href="/dashboard#game-reviews" className="text-sm underline">Back to game reviews</Link>
      <GameViewer game={{ id, title: 'Coach’s practice line', pgn: review.annotatedPgn, result: '*' }} />
      {review.studyPlan && <p className="whitespace-pre-wrap break-words rounded-xl border bg-card p-4">{review.studyPlan}</p>}
    </section>
  )
}
