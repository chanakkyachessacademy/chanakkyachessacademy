import { getCurrentUser } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@payload-config'
import Link from 'next/link'

export default async function Resources() {
  const user = await getCurrentUser()
  const payload = await getPayload({ config })
  const canRead = user?.roles.includes('admin') || user?.worksheetApproved
  const sheets = user && canRead
    ? (
        await payload.find({
          collection: 'worksheets',
          user,
          overrideAccess: false,
          depth: 0,
          pagination: false,
          select: { title: true },
        })
      ).docs
    : []
  return (
    <main className="container py-32 space-y-6">
      <h1 className="text-3xl font-bold">PDF materials and worksheets</h1>
      <p>Find PDFs shared with you or your training group. Open a title to read it here.</p>
      {!user ? (
        <Link className="underline" href="/login?redirect=/resources">
          Player Login
        </Link>
      ) : !canRead ? (
        <p>PDF access requires academy approval. Contact your coach to request access.</p>
      ) : sheets.length === 0 ? (
        <p>No PDF materials assigned yet.</p>
      ) : (
        sheets.map((sheet) => (
          <details key={sheet.id}>
            <summary className="cursor-pointer text-primary">{sheet.title}</summary>
            <iframe
              loading="lazy"
              title={sheet.title}
              className="w-full h-[75vh]"
              src={'/api/worksheet-view/' + sheet.id + '#toolbar=0'}
            />
          </details>
        ))
      )}
    </main>
  )
}
