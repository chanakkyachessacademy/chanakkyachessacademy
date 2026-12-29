import { studentSummary } from '@/lib/student-summary'
import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@payload-config'
import {
  ArrowRight,
  BookOpenCheck,
  CalendarCheck,
  CalendarOff,
  ClipboardList,
  Users,
  Video,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PortalPageHeader } from '@/components/portal/portal-ui'
import { requireCoachUser } from './require-coach-user'
import { AvailabilityEditor, CancelSession } from './private-calendar'

export const metadata = { title: 'Coach Dashboard' }

const sessionDate = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
})

function relationshipId(value: string | { id: string } | null | undefined) {
  return typeof value === 'string' ? value : value?.id
}

export default async function CoachDashboard() {
  const user = await requireCoachUser()

  const payload = await getPayload({ config })
  const { docs: availability } = await payload.find({
    collection: 'coach-availability', user, overrideAccess: false, depth: 0, pagination: false,
    where: { coach: { equals: user.id }, isActive: { equals: true } },
    select: { scheduleDays: true, startTime: true, endTime: true },
  })
  const [reviews, { docs: batches }, sessions, submittedHomework, leaveRequests] =
    await Promise.all([
      payload.count({
        collection: 'game-reviews',
        where: { status: { in: ['pending', 'in-review'] } },
        overrideAccess: false,
        user,
      }),
      payload.find({
        collection: 'batches',
        where: { coaches: { equals: user.id }, isActive: { equals: true } },
        select: { name: true, level: true, timing: true, scheduleDays: true, students: true },
        sort: 'name',
        depth: 0,
        pagination: false,
        overrideAccess: false,
        user,
      }),
      payload.find({
        collection: 'one-on-one-sessions',
        where: {
          coach: { equals: user.id },
          status: { in: ['confirmed', 'rescheduled'] },
          scheduledAt: { greater_than_equal: new Date().toISOString() },
        },
        select: {
          student: true,
          status: true,
          scheduledAt: true,
          durationMins: true,
          sessionType: true,
          studentGoals: true,
          amount: true,
          paymentCurrency: true,
          meetLink: true,
        },
        sort: ['scheduledAt', 'id'],
        depth: 0,
        pagination: false,
        overrideAccess: false,
        user,
      }),
      payload
        .count({
          collection: 'homework',
          where: { coach: { equals: user.id }, status: { equals: 'submitted' } },
          overrideAccess: false,
          user,
        })
        .then((res) => res.totalDocs)
        .catch(() => 0),
      payload
        .count({
          collection: 'attendance-leave-requests',
          overrideAccess: false,
          user,
        })
        .then((res) => res.totalDocs)
        .catch(() => 0),
    ])

  const enrolled = new Set(
    batches.flatMap((batch) =>
      (batch.students ?? []).map((student) =>
        typeof student === 'string' ? student : student.id,
      ),
    ),
  )
  const bookedStudents = new Set(
    sessions.docs.flatMap(({ student }) => relationshipId(student) ?? []),
  )

  const { docs: students } = bookedStudents.size
    ? await payload.find({
        collection: 'users',
        where: { id: { in: [...bookedStudents] } },
        select: { name: true, chessProfile: true },
        depth: 0,
        pagination: false,
      })
    : { docs: [] }
  const studentNames = new Map(students.map(({ id, name, chessProfile }) => [
    id, [name || 'Student', studentSummary(chessProfile)].filter(Boolean).join(' · '),
  ] as const))

  const metrics = [
    {
      label: 'Pending reviews',
      value: reviews.totalDocs,
      hint: reviews.totalDocs === 0 ? 'Queue clear' : 'Awaiting analysis',
      href: '/coach/reviews',
      icon: ClipboardList,
      tone: 'bg-amber-500/10 text-amber-500',
    },
    {
      label: 'Homework to grade',
      value: submittedHomework,
      hint: submittedHomework === 0 ? 'All graded' : 'Submissions waiting',
      href: '/coach/students?tab=homework',
      icon: BookOpenCheck,
      tone: 'bg-blue-500/10 text-blue-500',
    },
    {
      label: 'Enrolled students',
      value: enrolled.size,
      hint: `Across ${batches.length} active batch${batches.length === 1 ? '' : 'es'}`,
      href: '/coach/students',
      icon: Users,
      tone: 'bg-primary/10 text-primary',
    },
    {
      label: '1-on-1 bookings',
      value: sessions.totalDocs,
      hint: sessions.totalDocs === 0 ? 'No upcoming slots' : 'Upcoming private sessions',
      href: '#private-sessions',
      icon: Video,
      tone: 'bg-emerald-500/10 text-emerald-500',
    },
  ]

  const firstName = user.name?.split(' ')[0] || 'Coach'

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Coach Dashboard"
        description={`Welcome back, ${firstName} · ${reviews.totalDocs} review${reviews.totalDocs === 1 ? '' : 's'} & ${submittedHomework} homework submission${submittedHomework === 1 ? '' : 's'} awaiting action`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" className="rounded-xl text-xs font-semibold">
              <Link href="/coach/reviews">
                <ClipboardList aria-hidden="true" className="mr-1.5 size-3.5" />
                Review Queue ({reviews.totalDocs})
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="rounded-xl text-xs font-semibold">
              <Link href="/coach/attendance">
                <CalendarCheck aria-hidden="true" className="mr-1.5 size-3.5" />
                Mark Attendance
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="rounded-xl text-xs font-semibold">
              <Link href="/coach/classrooms">
                <Video aria-hidden="true" className="mr-1.5 size-3.5" />
                Live Classrooms
              </Link>
            </Button>
          </div>
        }
      />

      {/* 4 Action-Oriented KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {metrics.map(({ label, value, hint, href, icon: Icon, tone }) => (
          <Link
            key={label}
            href={href}
            className="group rounded-2xl border border-border/80 bg-card p-4 shadow-xs transition-colors hover:border-primary/50 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className={`flex size-8 items-center justify-center rounded-lg ${tone}`}>
                <Icon aria-hidden="true" className="size-4" />
              </div>
              <ArrowRight
                aria-hidden="true"
                className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
              />
            </div>
            <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-foreground">
              {value}
            </p>
            <p className="text-xs font-semibold text-foreground">{label}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>
          </Link>
        ))}
      </div>

      {/* Main Split Workspace */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
            <AvailabilityEditor coach={user.id} rows={availability} />
            {/* Upcoming 1-on-1 Sessions */}
          <section
            id="private-sessions"
            className="scroll-mt-24 rounded-2xl border border-border/80 bg-card shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 p-4 sm:px-5">
              <div className="flex items-center gap-2">
                <Video aria-hidden="true" className="size-4 text-primary" />
                <h2 className="text-lg font-bold text-foreground">Upcoming 1-on-1 sessions</h2>
              </div>
              <Badge variant="outline" className="font-mono text-xs">
                {sessions.docs.length}
              </Badge>
            </div>
            {sessions.docs.length ? (
              <ul className="divide-y divide-border/60">
                {sessions.docs.map((session) => (
                  <li key={session.id} className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {studentNames.get(relationshipId(session.student) ?? '') || 'Student'}
                        </h3>
                        <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                          {session.sessionType?.replaceAll('_', ' ')}
                        </p>
                      </div>
                      <Badge variant="secondary" className="capitalize">
                        {session.status}
                      </Badge>
                    </div>
                    <p className="font-mono text-xs text-muted-foreground">
                      <time dateTime={session.scheduledAt}>
                        {sessionDate.format(new Date(session.scheduledAt))} IST
                      </time>
                      {' · '}
                      {session.durationMins} mins
                    </p>
                    {session.studentGoals && (
                      <div className="rounded-xl border border-border/70 bg-muted/40 p-3 text-sm">
                        <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Focus goal
                        </span>
                        <span className="mt-0.5 block break-words text-sm text-foreground/90">
                          {session.studentGoals}
                        </span>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {session.amount != null && (
                        <p className="font-mono text-xs text-muted-foreground">
                          Fee{' '}
                          {new Intl.NumberFormat('en-IN', {
                            style: 'currency',
                            currency: session.paymentCurrency || 'INR',
                          }).format(session.amount)}
                        </p>
                      )}
                      {session.meetLink ? (
                        <Button asChild size="sm" className="ml-auto rounded-xl">
                          <a href={session.meetLink} target="_blank" rel="noopener noreferrer">
                            <Video aria-hidden="true" className="mr-1.5 size-4" />
                            Join Room
                          </a>
                        </Button>
                      ) : (
                        <span className="ml-auto text-xs text-muted-foreground">
                          Meeting link pending
                        </span>
                      )}
                    </div>
                      <CancelSession id={session.id} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No upcoming private sessions scheduled.
              </p>
            )}
          </section>

          {/* Leave Notice Shortcut */}
          {leaveRequests > 0 && (
            <Link
              href="/coach/attendance#leave-requests"
              className="flex items-center justify-between gap-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-4 transition-colors hover:border-indigo-500/50"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
                  <CalendarOff aria-hidden="true" className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">
                    {leaveRequests} student leave request{leaveRequests === 1 ? '' : 's'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Review planned absences before taking roll call
                  </p>
                </div>
              </div>
              <ArrowRight aria-hidden="true" className="size-4 text-indigo-500" />
            </Link>
          )}
        </div>

        {/* Right Column: My Active Batches */}
        <section
          id="active-batches"
          className="scroll-mt-24 rounded-2xl border border-border/80 bg-card shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 p-4 sm:px-5">
            <h2 className="text-lg font-bold text-foreground">My active batches</h2>
            <Link
              href="/coach/schedule"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Full Schedule →
            </Link>
          </div>
          {batches.length ? (
            <ul className="divide-y divide-border/60">
              {batches.map((batch) => {
                const enrollment = batch.students?.length ?? 0
                return (
                  <li key={batch.id}>
                    <Link
                      href={`/coach/attendance?batch=${encodeURIComponent(batch.id)}`}
                      className="block space-y-2 p-4 transition-colors hover:bg-muted/30 sm:px-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold text-foreground">{batch.name}</h3>
                        <Badge variant="outline" className="text-[11px] capitalize">
                          {batch.level}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>
                          {enrollment} {enrollment === 1 ? 'student' : 'students'}
                        </span>
                        {batch.timing && <span className="font-mono">{batch.timing}</span>}
                      </div>
                      {!!batch.scheduleDays?.length && (
                        <div className="flex flex-wrap gap-1">
                          {batch.scheduleDays.map((day) => (
                            <span
                              key={day}
                              className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-foreground"
                            >
                              {day.slice(0, 3)}
                            </span>
                          ))}
                        </div>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="p-6 text-center text-sm text-muted-foreground">
              You have no active batches assigned.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
