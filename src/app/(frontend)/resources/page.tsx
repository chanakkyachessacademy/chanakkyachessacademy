import { worksheetScope } from '@/lib/worksheet'
import { WorksheetReader } from '@/components/WorksheetReader'
import { getCurrentUser } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@payload-config'
import Link from 'next/link'

export default async function Resources() {
  const user = await getCurrentUser()
  const payload = await getPayload({ config })
  const canRead = worksheetScope(user)
  const sheets =
    user && canRead
      ? (
          await payload.find({
            collection: 'worksheets',
            where: canRead,
            overrideAccess: true,
            depth: 0,
            pagination: false,
            select: { title: true },
          })
        ).docs
      : []
  return (
    <main className="container py-32 space-y-6">
      <h1 className="text-3xl font-bold">PDF materials and worksheets</h1>
      <p>
        Find PDFs shared with you or your training group. Open a title to read it here. Pages are
        watermarked for your account.
      </p>
      {!user ? (
        <Link className="underline" href="/login?redirect=/resources">
          Player Login
        </Link>
      ) : !canRead ? (
        <p>PDF access requires academy approval. Contact your coach to request access.</p>
      ) : sheets.length === 0 ? (
        <p>No PDF materials assigned yet.</p>
      ) : (
        sheets.map((sheet) => <WorksheetReader key={sheet.id} id={sheet.id} title={sheet.title} />)
      )}
    </main>
  )
}
