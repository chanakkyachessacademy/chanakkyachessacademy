import { studentSummary } from '@/lib/student-summary'
import { requireCoachUser } from '../require-coach-user'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { type StudentItem } from './students-client'
import { StudentsWorkspace } from './students-workspace'
import { academyConfig } from '@/config/academy.config'
import { getPortalNow } from '@/components/portal/portal-ui'

export const dynamic = 'force-dynamic'
export const metadata = { title: `My Students — Coach Panel | ${academyConfig.name}` }

export default async function StudentsPage() {
  const user = await requireCoachUser()

  const payload = await getPayload({ config: configPromise })

  const { docs: batches } = await payload.find({
    collection: 'batches',
    where: { coaches: { equals: user.id }, isActive: { equals: true } },
    depth: 0,
    pagination: false,
    user,
    overrideAccess: false,
  })

  const batchNames = new Map<string, string[]>()
  for (const batch of batches) {
    for (const student of batch.students ?? []) {
      const id = typeof student === 'string' ? student : student.id
      batchNames.set(id, [...(batchNames.get(id) ?? []), batch.name])
    }
  }

  // User records are private. Fetch only roster-linked display fields for this authorized coach.
  const roster = batchNames.size
    ? await payload.find({
        collection: 'users',
        where: { id: { in: [...batchNames.keys()] } },
        select: { name: true, email: true, plan: true, trainingGroup: true, chessProfile: true },
        pagination: false,
        depth: 0,
        sort: ['name', 'id'],
      })
    : null
  const students: StudentItem[] = (roster?.docs ?? []).map((student) => ({
    id: student.id,
    name: student.name || student.email,
    email: student.email,
    groups: [student.trainingGroup ?? []].flat().filter(Boolean),
    profile: student.chessProfile,
    summary: studentSummary(student.chessProfile),
    plan: student.plan ?? 'none',
    batches: batchNames.get(student.id) ?? [],
  }))

  const homework = await payload
    .find({
      collection: 'homework',
      where: { coach: { equals: user.id }, student: { in: students.map((student) => student.id) } },
      sort: 'dueAt',
      depth: 0,
      pagination: false,
      user,
      overrideAccess: false,
    })
    .then((result) => result.docs)
    .catch((error) => {
      console.error('Coach homework unavailable', error)
      return null
    })

  const now = getPortalNow()

  return (
    <StudentsWorkspace
      coachId={user.id}
      students={students}
      totalBatches={batches.length}
      homework={homework}
      now={now}
    />
  )
}
