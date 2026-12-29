import { requirePortalUser } from '@/lib/auth/portal-access'
import { StudentAttendanceView } from '@/components/attendance/student-attendance-view'
import { LeaveRequestList } from '@/components/attendance/leave-request-list'
import { academyDate } from '@/lib/academy/maintenance'
import config from '@payload-config'
import { getPayload } from 'payload'

export const metadata = { title: 'My Attendance' }

export default async function AttendancePage() {
  const user = await requirePortalUser('student', '/dashboard/attendance')
  const payload = await getPayload({ config })
  const [batches, leave] = await Promise.all([
    payload.find({
      collection: 'batches',
      user,
      overrideAccess: false,
      depth: 0,
      pagination: false,
      select: { name: true },
      sort: 'name',
    }),
    payload.find({
      collection: 'attendance-leave-requests',
      user,
      overrideAccess: false,
      depth: 1,
      pagination: false,
      populate: { batches: { name: true }, users: { name: true } },
      sort: '-date',
    }),
  ])

  const leaveDates = leave.docs
    .map((req) => (req.date ? req.date.split('T')[0] : ''))
    .filter(Boolean)

  return (
    <div className="space-y-6">
      <StudentAttendanceView
        batches={batches.docs}
        today={academyDate(new Date())}
        leaveDates={leaveDates}
      />
      <LeaveRequestList requests={leave.docs} />
    </div>
  )
}
