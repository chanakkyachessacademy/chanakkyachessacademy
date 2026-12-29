import { studentSummary } from '@/lib/student-summary'
import config from '@payload-config'
import { getPayload } from 'payload'
import { requireCoachUser } from '../require-coach-user'
import { CoachAttendanceSheet } from '@/components/attendance/coach-attendance-sheet'
import { LeaveRequestList } from '@/components/attendance/leave-request-list'
import { PortalPageHeader } from '@/components/portal/portal-ui'

export const metadata = { title: 'Attendance Hub' }

export default async function CoachAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ batch?: string }>
}) {
  const user = await requireCoachUser()
  const { batch } = await searchParams
  const payload = await getPayload({ config })
  const leave = await payload.find({
    collection: 'attendance-leave-requests',
    user,
    overrideAccess: false,
    depth: 1,
    pagination: false,
    sort: '-date',
    populate: { batches: { name: true }, users: { name: true } },
  })

  const leaveAlerts = leave.docs.map((req) => ({
    studentId: typeof req.student === 'string' ? req.student : req.student.id,
    batchId: typeof req.batch === 'string' ? req.batch : req.batch.id,
    date: req.date ? req.date.split('T')[0] : '',
    reason: req.reason,
  }))

  // Only look up students from leave requests this coach can read.
  const ids = [...new Set(leaveAlerts.map(({ studentId }) => studentId))]
  const learners = ids.length ? (await payload.find({
    collection: 'users',
    where: { id: { in: ids } },
    select: { name: true, chessProfile: true },
    depth: 0,
    pagination: false,
  })).docs : []
  const labels = new Map(learners.map(({ id, name, chessProfile }) => [
    id, [name || 'Student', studentSummary(chessProfile)].filter(Boolean).join(' · '),
  ] as const))

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Attendance Hub"
        description="Record batch attendance, class topics, and review planned student leave requests."
      />
      <CoachAttendanceSheet initialBatchId={batch} leaveAlerts={leaveAlerts} />
      <LeaveRequestList requests={leave.docs} showStudent studentLabels={labels} />
    </div>
  )
}
