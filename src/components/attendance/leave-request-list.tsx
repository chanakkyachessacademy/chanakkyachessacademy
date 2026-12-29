import { CalendarOff } from 'lucide-react'
import type { AttendanceLeaveRequest } from '@/payload-types'
import { formatAcademyDate } from '@/components/portal/portal-ui'

export function LeaveRequestList({
  requests,
  showStudent = false,
  studentLabels,
}: {
  requests: AttendanceLeaveRequest[]
  showStudent?: boolean
  studentLabels?: ReadonlyMap<string, string>
}) {
  return (
    <section
      id="leave-requests"
      className="scroll-mt-24 rounded-2xl border border-border/80 bg-card p-5 shadow-xs"
      aria-labelledby="leave-requests-title"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div>
          <h2 id="leave-requests-title" className="text-lg font-bold text-foreground">
            {showStudent ? 'Student leave requests' : 'My leave requests'}
          </h2>
          <p className="text-xs text-muted-foreground">
            {showStudent
              ? 'Planned absence notices submitted by enrolled students.'
              : 'Submitted leave notices shared with your batch coaches.'}
          </p>
        </div>
        {requests.length > 0 && (
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold tabular-nums text-foreground">
            {requests.length}
          </span>
        )}
      </div>

      {requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <CalendarOff aria-hidden="true" className="mb-2 size-7 text-muted-foreground/45" />
          <p className="text-sm font-medium text-foreground">No leave requests yet</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {showStudent
              ? 'Any student leave notices will appear here.'
              : 'Use "Request leave" above if you need to miss a scheduled batch.'}
          </p>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-border/60">
          {requests.map(({ id, date, reason, batch, student }) => (
            <li key={id} className="space-y-1.5 py-3.5 first:pt-1 last:pb-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-foreground">
                  {formatAcademyDate(date, { dateStyle: 'medium' })}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                    {typeof batch === 'object' ? batch.name : 'Batch'}
                  </span>
                  {showStudent && student && (
                    <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                       {studentLabels?.get(typeof student === 'string' ? student : student.id) ||
                        (typeof student === 'object' && student.name) || 'Student'}
                    </span>
                  )}
                </div>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{reason}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
