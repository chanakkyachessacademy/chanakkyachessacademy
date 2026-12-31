import { academyMetadata } from '@/utilities/academyMetadata'
import { getPayload } from 'payload'
import config from '@payload-config'
import Link from 'next/link'

export const metadata = academyMetadata(
  '/events',
  'Chess Events & Tournaments',
  'Find featured chess tournaments and academy events, with dates and details for players and families.',
)

export const revalidate = 600
export default async function Events() {
  const payload = await getPayload({ config })
  // Only featured academy event summaries are public. No roster, games or registrations.
  const { docs } = await payload.find({
    collection: 'tournaments',
    overrideAccess: true,
    depth: 0,
    sort: 'startDate',
    where: {
      isFeatured: { equals: true },
      category: { equals: 'student_tournament' },
      startDate: { greater_than_equal: new Date().toISOString() },
    },
    select: { name: true, startDate: true, format: true },
  })
  return (
    <main className="container py-32 space-y-6">
      <h1 className="text-3xl font-bold">Upcoming Tournaments &amp; Events</h1>
      {docs.length ? (
        docs.map((event) => (
          <article className="rounded-xl border p-6" key={event.id}>
            <h2 className="font-semibold">{event.name}</h2>
            {event.startDate &&
              new Date(event.startDate).toLocaleString('en-IN', {
                timeZone: 'Asia/Kolkata',
                dateStyle: 'long',
              })}{' '}
            · {event.format}
          </article>
        ))
      ) : (
        <p>No upcoming events announced. Contact the academy for the next tournament date.</p>
      )}
      <Link className="underline" href="/contact">
        Contact the academy
      </Link>
    </main>
  )
}
