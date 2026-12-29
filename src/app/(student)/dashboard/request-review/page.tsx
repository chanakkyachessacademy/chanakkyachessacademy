import { getPayload } from 'payload'
import config from '@payload-config'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { RequestForm } from './request-form'

export default async function RequestReview({ searchParams }: { searchParams: Promise<{ game?: string }> }) {
  const { game } = await searchParams
  if (!game || !/^[a-f\d]{24}$/i.test(game)) notFound()
  const user = await requirePortalUser('student', '/dashboard/request-review?game=' + game)
  const payload = await getPayload({ config })
  const saved = await payload.findByID({
    collection: 'games', id: game, depth: 0, user, overrideAccess: false,
    disableErrors: true, select: { title: true },
  })
  if (!saved) notFound()
  const { docs } = await payload.find({
    collection: 'game-reviews', user, overrideAccess: false, depth: 0, limit: 1,
    where: { student: { equals: user.id }, game: { equals: game }, status: { in: ['pending', 'in-review'] } },
    select: { status: true, requestNote: true },
  })
  return (
    <section className="mx-auto max-w-2xl space-y-6 rounded-2xl border bg-card p-5 sm:p-8">
      <Link href={'/games/' + game} className="text-sm underline">Back to the board</Link>
      <h1 className="text-2xl font-bold">Request coach review</h1>
      <p className="break-words rounded-xl bg-muted p-4 font-semibold">{saved.title}</p>
      {docs[0] ? (
        <div role="status" className="space-y-3">
          <h2 className="font-semibold">{docs[0].status === 'pending' ? 'Pending Review' : 'In Progress'}</h2>
          <p className="break-words">{docs[0].requestNote}</p>
          <Link className="inline-block underline" href="/dashboard#game-reviews">View reviews on my dashboard</Link>
        </div>
      ) : <RequestForm key={game} game={game} />}
    </section>
  )
}
