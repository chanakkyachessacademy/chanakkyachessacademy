import {jitsiReady} from '@/lib/classroom-video'
import { studentSummary } from '@/lib/student-summary'
import config from '@payload-config'
import { getPayload } from 'payload'
import { PortalPageHeader } from '@/components/portal/portal-ui'
import { requireCoachUser } from '../../require-coach-user'
import { ClassroomForm } from './classroom-form'

export const metadata = { title: 'Create classroom' }

export default async function NewClassroomPage() {
  const user = await requireCoachUser()
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'batches', user, overrideAccess: false,
    where: { isActive: { equals: true }, coaches: { equals: user.id } },
    depth: 0, pagination: false, sort: 'name', select: { name: true, students: true },
  })
  const rosters = docs.map(({ id, name, students }) => ({
    id, name, studentIds: (students ?? []).map((student) => typeof student === 'string' ? student : student.id),
  }))
  const studentIds = [...new Set(rosters.flatMap((batch) => batch.studentIds))]
  // The Users collection restricts direct reads. Resolve only display information from the coach's verified rosters.
  const students = studentIds.length ? (await payload.find({
    collection: 'users', overrideAccess: true,
    where: { id: { in: studentIds }, roles: { equals: 'user' } },
    depth: 0, pagination: false, sort: 'name', select: { name: true, chessProfile: true },
  })).docs : []
  const batches = rosters.map(({ id, name, studentIds: ids }) => ({
    id, name, students: students
      .filter((student) => ids.includes(student.id))
      .map((student) => ({ id: student.id, name: [student.name || 'Student ' + student.id.slice(-6), studentSummary(student.chessProfile)].filter(Boolean).join(' · ') })),
  }))
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PortalPageHeader title="Create classroom" backHref="/coach/classrooms" backLabel="Live classrooms"
        description="Invite a full batch or choose students from across your assigned batches." />
      {batches.length ? <ClassroomForm batches={batches} jitsi={jitsiReady()} /> : (
        <p className="rounded-xl border bg-card p-5">Ask the academy to assign you to an active batch to create a classroom.</p>
      )}
    </div>
  )
}
