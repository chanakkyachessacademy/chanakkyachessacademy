import { getPayload } from 'payload'
import config from '@payload-config'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { CertificateForm } from './certificate-form'
import { Award } from 'lucide-react'

export async function CertificateDesk({ student = false }: { student?: boolean }) {
  const user = await requirePortalUser(
    student ? 'student' : 'admin',
    student ? '/dashboard/certificates' : '/management/certificates',
  )
  const db = await getPayload({ config })
  const access = { user, overrideAccess: false, depth: 0, pagination: false } as const
  const { docs } = await db.find({ ...access, collection: 'certificates', sort: '-createdAt' })
  const people = student
    ? []
    : (
        await db.find({
          ...access,
          collection: 'users',
          where: {
            and: [{ roles: { equals: 'user' } }, { roles: { not_in: ['admin', 'coach'] } }],
          },
          select: { name: true, email: true },
          sort: 'name',
        })
      ).docs.filter((p) => p.name?.trim())
  const students = people.map((p) => ({
    id: p.id,
    name: p.name!.trim(),
    label: people.some((q) => q.id !== p.id && q.name?.trim() === p.name?.trim())
      ? p.name + ' · ' + p.email
      : p.name!.trim(),
  }))
  return (
    <div className="mx-auto grid w-full max-w-4xl gap-5 p-4">
      <div>
        <h1 className="text-2xl font-bold">
          {student ? 'My certificates' : 'Achievements and certificates'}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {student
            ? 'Your academy awards appear here after they are issued.'
            : 'Issue a private student award without publishing it on the website.'}
        </p>
      </div>
      {!student && (
        <CertificateForm
          students={students}
          today={new Date(Date.now() + 19800000).toISOString().slice(0, 10)}
        />
      )}
      {!student && <h2 className="text-xl font-semibold">Issued certificates ({docs.length})</h2>}
      {!docs.length && (
        <p className="rounded-xl border border-dashed p-6">No certificates issued yet.</p>
      )}
      {docs.map((c) => (
        <article
          key={c.id}
          className="min-w-0 break-words rounded-xl border-4 border-double border-teal-600 bg-teal-50 px-4 py-7 text-center text-slate-900"
        >
          <Award className="mx-auto mb-2 text-teal-800" size={38} />
          <h2 className="font-serif text-2xl">Certificate of Achievement</h2>
          <p className="mt-4">Presented to</p>
          <h3 className="text-3xl font-bold">{c.recipient}</h3>
          <p className="mt-3 text-xl font-semibold text-teal-900">{c.result}</p>
          <p>{c.event}</p>
          <p className="mt-2 text-sm">
            Event date ·{' '}
            {new Date(c.eventDate).toLocaleDateString('en-IN', {
              dateStyle: 'long',
              timeZone: 'UTC',
            })}
          </p>
        </article>
      ))}
    </div>
  )
}
