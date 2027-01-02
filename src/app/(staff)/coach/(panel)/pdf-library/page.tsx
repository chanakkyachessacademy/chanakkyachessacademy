import { getPayload } from 'payload'
import config from '@payload-config'
import { requireCoachUser } from '../require-coach-user'
import { pdfRoster } from '@/lib/pdf-roster'
import { Library } from './library'

export const metadata = { title: 'PDF Library · Coach Panel' }

export default async function LibraryPage() {
  const user = await requireCoachUser()
  const payload = await getPayload({ config })
  const [students, { docs }] = await Promise.all([
    pdfRoster(payload, user),
    payload.find({
      collection: 'worksheets',
      overrideAccess: true,
      select: { title: true, students: true },
      depth: 0,
      pagination: false,
      sort: '-createdAt',
    }),
  ])
  const roster = new Set(students.map((s) => s.id))
  const materials = docs.map(({ id, title, students }) => ({
    id,
    title,
    assigned: (students ?? [])
      .map((s) => (typeof s === 'string' ? s : s.id))
      .filter((id) => roster.has(id)),
  }))
  return <Library students={students} materials={materials} />
}
