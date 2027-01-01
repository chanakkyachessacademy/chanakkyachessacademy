import { StudentEvents } from '@/components/academy/student-events'
import Link from 'next/link'
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  ChevronDown,
  Clock,
  Flame,
  ListTodo,
  MessageSquare,
  Puzzle,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Video,
} from 'lucide-react'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

import { requirePortalUser } from '@/lib/auth/portal-access'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { StudentDeviceOverview } from '@/components/academy/student-device-overview'
import { HomeworkSection } from '@/components/homework/homework-section'
import { getStudentDashboard } from '@/lib/student-dashboard'
import { academyTimeZone } from '@/lib/student-learning'
import { plans } from '@/lib/plans'
import { academyConfig } from '@/config/academy.config'
import RichText from '@/components/RichText'
import { PortalPageHeader } from '@/components/portal/portal-ui'

export const dynamic = 'force-dynamic'
export const metadata = { title: `My Dashboard — ${academyConfig.name}` }

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string }>
}) {
  const { payment } = await searchParams
  const user = await requirePortalUser('student', '/dashboard')

  const plan = user.plan ?? 'none'
  const currentPlan = plans.find((candidate) => candidate.id === plan)
  const planLabel = currentPlan ? `${currentPlan.name}` : 'Free Tier'
  const planColors: Record<string, string> = {
    none: 'border-border bg-muted text-muted-foreground',
    beginner: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    intermediate: 'border-blue-500/30 bg-blue-500/15 text-blue-600 dark:text-blue-400',
    advanced: 'border-purple-500/30 bg-purple-500/15 text-purple-600 dark:text-purple-400',
  }

  const quickActions = [
    {
      href: '/puzzles',
      icon: Puzzle,
      label: 'Daily Puzzle',
      desc: 'Sharpen tactics today',
      color: 'bg-primary/10 text-primary',
    },
    {
      href: '/play',
      icon: Swords,
      label: 'Play a Friend',
      desc: 'Instant 1v1 match link',
      color: 'bg-emerald-500/10 text-emerald-500',
    },
    {
      href: '/video-classes',
      icon: BookOpen,
      label: 'Video Classes',
      desc: 'Watch recorded lessons',
      color: 'bg-blue-500/10 text-blue-500',
    },
    {
      href: '/games',
      icon: Trophy,
      label: 'Games Explorer',
      desc: 'Analyze master games',
      color: 'bg-amber-500/10 text-amber-500',
    },
  ]

  const payload = await getPayload({ config: configPromise })
  const [
    { puzzles, attendance, learning, sessions, batches, reviews, homework, now },
    completedReviews,
  ] = await Promise.all([
    getStudentDashboard(payload, user),
    payload
      .find({
        collection: 'game-reviews',
        user,
        overrideAccess: false,
        depth: 1,
        limit: 10,
        where: { student: { equals: user.id }, status: { equals: 'completed' } },
        sort: '-completedAt',
        populate: { games: { title: true } },
        select: {
          status: true,
          game: true,
          coachFeedback: true,
          keyMistakes: true,
          studyPlan: true,
          annotatedPgn: true,
        },
      })
      .then(({ docs }) => docs)
      .catch((error) => {
        payload.logger.error({ err: error, msg: 'Could not load completed student reviews' })
        return null
      }),
  ])

  const activeCourse = learning?.course
  const nextSession = sessions?.find(
    ({ status }) => status === 'confirmed' || status === 'rescheduled',
  )
  const progress = learning?.total ? Math.round((100 * learning.completed) / learning.total) : null
  const pendingHomeworkCount = (homework ?? []).filter(
    (item) => item.status === 'assigned' || item.status === 'needs-revision',
  ).length
  const totalReviewsCount = reviews ? reviews.pending + reviews.inReview + reviews.completed : 0
  const activeRooms = await payload.find({
    collection: 'online-games',
    depth: 0,
    where: {
      status: { in: ['waiting', 'active'] },
      or: [{ whitePlayer: { equals: user.id } }, { blackPlayer: { equals: user.id } }],
    },
    select: { roomId: true, whiteName: true, blackName: true },
    sort: '-updatedAt',
    limit: 25,
  })
  const greetingName = user.name?.split(' ')[0] || 'Player'

  return (
    <div className="space-y-6">
      {activeRooms.docs.map((g) => (
        <a
          className="block rounded-xl border border-primary p-4 font-semibold"
          key={g.id}
          href={'/play/' + g.roomId}
        >
          Resume Game: {g.whiteName} vs {g.blackName}
        </a>
      ))}
      {payment === 'processing' && (
        <p
          role="status"
          className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-medium text-foreground"
        >
          Stripe Checkout returned. Your dashboard updates automatically after payment is verified.
        </p>
      )}

      <PortalPageHeader
        title="Student Dashboard"
        description={`Welcome back, ${greetingName} · ${academyConfig.name}`}
        badge={
          <Badge
            variant="outline"
            className={`rounded-full px-3 py-1 text-xs font-semibold ${planColors[plan]}`}
          >
            {plan !== 'none' ? `👑 ${planLabel}` : planLabel}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/games/external" className="p-2 text-sm underline">Practice history</Link>
            <Link href="/resources" className="p-2 text-sm underline">PDF materials &amp; worksheets</Link>
            {plan === 'none' && (
              <Button
                asChild
                size="sm"
                variant="outline"
                className="rounded-xl text-xs font-semibold"
              >
                <Link href="/plans">
                  <Sparkles aria-hidden="true" className="mr-1.5 size-3.5 text-primary" />
                  Coaching fees
                </Link>
              </Button>
            )}
            <Button asChild size="sm" className="rounded-xl text-xs font-semibold">
              <Link href="https://wa.me/919629223331?text=Please%20share%20private%20coaching%20rates">
                <Video aria-hidden="true" className="mr-1.5 size-3.5" />
                Enquire on WhatsApp
              </Link>
            </Button>
          </div>
        }
      />

      <StudentEvents payload={payload} studentId={user.id}/>
      <StudentDeviceOverview />

      {/* Up Next Priority Hero */}
      {nextSession ? (
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/15 via-primary/5 to-card p-5 shadow-xs sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/20 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
              <Clock aria-hidden="true" className="size-3" />
              Up Next · Private 1-on-1 Class
            </div>
            <h2 className="text-lg font-bold capitalize text-foreground">
              {nextSession.sessionType?.replaceAll('_', ' ') || 'Private Coaching Session'}
            </h2>
            <p className="font-mono text-xs text-muted-foreground">
              {new Intl.DateTimeFormat('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
                timeZone: academyTimeZone,
              }).format(new Date(nextSession.scheduledAt))}{' '}
              IST
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {nextSession.meetLink &&
            nextSession.meetLink !== 'https://meet.google.com' &&
            nextSession.meetLink !== 'https://meet.google.com/' ? (
              <Button
                asChild
                size="sm"
                className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <a href={nextSession.meetLink} target="_blank" rel="noopener noreferrer">
                  <Video aria-hidden="true" className="mr-1.5 size-3.5" />
                  Join Meet
                </a>
              </Button>
            ) : null}
            <Button asChild size="sm" variant="outline" className="rounded-xl">
              <Link href="#private-sessions">
                View booking
                <ArrowRight aria-hidden="true" className="ml-1.5 size-3.5" />
              </Link>
            </Button>
          </div>
        </section>
      ) : activeCourse && learning ? (
        <section className="flex flex-col justify-between gap-5 rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/10 via-primary/5 to-card p-5 shadow-xs md:flex-row md:items-center">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/20 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
              <Sparkles aria-hidden="true" className="size-3" />
              {learning.resume ? 'Resume Learning' : learning.enrolled ? 'Enrolled Course' : 'Recommended Course'}
            </div>
            <h2 className="truncate text-lg font-bold text-foreground sm:text-xl">
              {activeCourse.title}
            </h2>
            <p className="text-xs text-muted-foreground">
              <span className="capitalize font-medium text-foreground">{activeCourse.level}</span> ·{' '}
              {learning.total} {learning.total === 1 ? 'lesson' : 'lessons'}
              {activeCourse.estimatedHours != null && ` · ${activeCourse.estimatedHours} hours`}
            </p>
            {progress !== null && (
              <div className="max-w-md space-y-1 pt-0.5">
                <div className="flex items-center justify-between text-[11px] font-medium">
                  <span className="text-primary">{progress}% complete</span>
                  <span className="tabular-nums text-muted-foreground">
                    {learning.completed}/{learning.total} {learning.total === 1 ? 'lesson' : 'lessons'}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
          <Button asChild size="default" className="shrink-0 rounded-xl font-semibold shadow-sm">
            <Link href={`/courses/${activeCourse.slug}`}>
              {learning.resume ? 'Continue Learning' : learning.enrolled ? 'Open Course' : 'View Course'}
              <ArrowRight aria-hidden="true" className="ml-1.5 size-4" />
            </Link>
          </Button>
        </section>
      ) : null}

      {/* 4-Card KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Link
          href="/puzzles"
          className="group rounded-2xl border border-border/80 bg-card p-4 shadow-xs transition-colors hover:border-primary/50 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Tactical Puzzles</span>
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Flame aria-hidden="true" className="size-4 fill-primary" />
            </div>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold tabular-nums text-foreground">
            {puzzles?.solved ?? '—'}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {!puzzles
              ? 'Puzzle stats unavailable'
              : puzzles.total === 0
                ? 'No puzzle attempts yet'
                : `${Math.round((100 * puzzles.solved) / puzzles.total)}% accuracy · ${puzzles.total} attempts${puzzles.rating != null ? ` · Rating ${puzzles.rating}` : ''}`}
          </p>
        </Link>

        <Link
          href="/dashboard/attendance"
          className="group rounded-2xl border border-border/80 bg-card p-4 shadow-xs transition-colors hover:border-primary/50 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Live Attendance</span>
            <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
              <CalendarCheck aria-hidden="true" className="size-4" />
            </div>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold tabular-nums text-foreground">
            {!attendance
              ? '—'
              : attendance.total === 0
                ? '0'
                : `${Math.round((100 * attendance.attended) / attendance.total)}%`}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {!attendance
              ? 'Attendance unavailable'
              : attendance.total === 0
                ? 'No sessions recorded'
                : `${Math.round((100 * attendance.attended) / attendance.total)}% attendance (${attendance.attended}/${attendance.total} sessions)`}
          </p>
        </Link>

        <Link
          href={activeCourse ? `/courses/${activeCourse.slug}` : '/courses'}
          className="group rounded-2xl border border-border/80 bg-card p-4 shadow-xs transition-colors hover:border-primary/50 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Course Progress</span>
            <div className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500">
              <BookOpen aria-hidden="true" className="size-4" />
            </div>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold tabular-nums text-foreground">
            {progress === null ? '—' : `${progress}%`}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {!learning
              ? 'Course progress unavailable'
              : learning.total
                ? `${learning.completed}/${learning.total} {learning.total === 1 ? 'lesson' : 'lessons'} completed`
                : 'Explore academy courses'}
          </p>
        </Link>

        <Link
          href="#game-reviews"
          className="group rounded-2xl border border-border/80 bg-card p-4 shadow-xs transition-colors hover:border-primary/50 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Homework Due</span>
            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
              <ListTodo aria-hidden="true" className="size-4" />
            </div>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold tabular-nums text-foreground">
            {homework === null ? '—' : pendingHomeworkCount}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {homework === null
              ? 'Homework unavailable'
              : pendingHomeworkCount === 0
                ? 'All caught up!'
                : `${pendingHomeworkCount} task${pendingHomeworkCount === 1 ? '' : 's'} to submit`}
          </p>
        </Link>
      </div>

      {/* Main 2-Column Asymmetric Workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Column: Learning, Homework, Reviews */}
        <div className="space-y-6 lg:col-span-7">
          {nextSession && activeCourse && learning && (
            <section className="flex flex-col justify-between gap-4 rounded-2xl border border-border/80 bg-card p-5 shadow-xs sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                  {learning.resume ? 'Resume Course' : learning.enrolled ? 'Enrolled Course' : 'Recommended Course'}
                </span>
                <h2 className="truncate text-base font-bold text-foreground">
                  {activeCourse.title}
                </h2>
                {progress !== null && (
                  <div className="flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">
                      {learning.completed}/{learning.total}
                    </span>
                  </div>
                )}
              </div>
              <Button asChild size="sm" variant="outline" className="shrink-0 rounded-xl">
                <Link href={`/courses/${activeCourse.slug}`}>
                  Continue
                  <ArrowRight aria-hidden="true" className="ml-1.5 size-3.5" />
                </Link>
              </Button>
            </section>
          )}

          <HomeworkSection items={homework} now={now} />

          {/* Coach Game Reviews */}
          <section
            id="game-reviews"
            className="scroll-mt-24 space-y-4 rounded-2xl border border-border/80 bg-card p-5 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <MessageSquare aria-hidden="true" className="size-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-foreground">Game Reviews</h2>
                  <p className="text-xs text-muted-foreground">
                    {!reviews
                      ? 'Game reviews unavailable.'
                      : totalReviewsCount === 0
                        ? 'No game reviews submitted yet.'
                        : `${reviews.pending} pending · ${reviews.inReview} in review · ${reviews.completed} completed`}
                  </p>
                </div>
              </div>
              <Button asChild size="sm" variant="outline" className="rounded-xl text-xs">
                <Link href="/games">Submit a Game</Link>
              </Button>
            </div>

            {completedReviews === null && (
              <p className="text-sm text-muted-foreground">
                Coach feedback is temporarily unavailable.
              </p>
            )}

            {completedReviews && completedReviews.length > 0 ? (
              <div className="space-y-2.5">
                {completedReviews.map((review) => (
                  <details
                    key={review.id}
                    className="group rounded-xl border border-border/80 bg-background/60 transition-colors open:border-primary/35"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3.5 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0 break-words">
                        {typeof review.game === 'object'
                          ? review.game.title
                          : 'Completed game review'}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge
                          variant="outline"
                          className="border-emerald-500/30 bg-emerald-500/10 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400"
                        >
                          Reviewed
                        </Badge>
                        <ChevronDown
                          aria-hidden="true"
                          className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
                        />
                      </div>
                    </summary>
                    <div className="space-y-3 border-t border-border/60 p-4 text-sm">
                      {review.coachFeedback && (
                        <div className="space-y-1">
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-primary">
                            Coach feedback
                          </h3>
                          <RichText
                            data={review.coachFeedback}
                            enableGutter={false}
                            enableProse={false}
                          />
                        </div>
                      )}
                      {review.keyMistakes && (
                        <div className="rounded-lg bg-muted/40 p-3">
                          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Key mistakes
                          </h3>
                          <p className="whitespace-pre-wrap text-sm">{review.keyMistakes}</p>
                        </div>
                      )}
                      {review.studyPlan && (
                        <div className="rounded-lg bg-primary/5 p-3">
                          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary">
                            Study plan
                          </h3>
                          <p className="whitespace-pre-wrap text-sm">{review.studyPlan}</p>
                        </div>
                      )}
                      {review.annotatedPgn && (
                        <div>
                          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Annotated PGN
                          </h3>
                          <pre className="whitespace-pre-wrap break-words rounded-lg border border-border/70 bg-muted p-3 font-mono text-xs">
                            {review.annotatedPgn}
                          </pre>
                          <Link href={`/dashboard/review-line/${review.id}`} className="inline-block py-3 font-semibold underline">
                            Replay coach’s line
                          </Link>
                        </div>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            ) : completedReviews?.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border/70 px-4 py-6 text-center text-xs text-muted-foreground">
                Completed coach game analyses will appear here once reviewed.
              </p>
            ) : null}
          </section>
        </div>

        {/* Right Column: Schedule, 1-on-1s, Batches, Quick Play */}
        <div className="space-y-6 lg:col-span-5">
          {/* Upcoming 1-on-1 Classes */}
          <section
            id="private-sessions"
            className="scroll-mt-24 space-y-4 rounded-2xl border border-border/80 bg-card p-5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Video aria-hidden="true" className="size-4.5 text-primary" />
                <h2 className="text-lg font-bold text-foreground">Upcoming 1-on-1 Classes</h2>
              </div>
              <Button
                asChild
                size="sm"
                variant="ghost"
                className="h-8 text-xs font-semibold text-primary"
              >
                <Link href="https://wa.me/919629223331?text=Please%20share%20private%20coaching%20rates">+ Book</Link>
              </Button>
            </div>

            {sessions === null ? (
              <p className="text-sm text-muted-foreground">Booking details unavailable.</p>
            ) : sessions.length === 0 ? (
              <div className="space-y-3 rounded-xl border border-dashed border-border/80 bg-muted/20 p-4 text-center">
                <p className="text-sm font-medium text-foreground">No upcoming 1-on-1 sessions</p>
                <p className="text-xs text-muted-foreground">
                  Get dedicated private coaching, game analysis, or opening prep.
                </p>
                <Button asChild size="sm" className="rounded-xl text-xs">
                  <Link href="https://wa.me/919629223331?text=Please%20share%20private%20coaching%20rates">
                    Book a 1-on-1 Class
                    <ArrowRight aria-hidden="true" className="ml-1.5 size-3.5" />
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {sessions.map((session) => {
                  const dateStr = session.scheduledAt
                    ? new Date(session.scheduledAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                        timeZone: academyTimeZone,
                      })
                    : 'TBD'
                  const isUpcoming =
                    session.status === 'confirmed' || session.status === 'rescheduled'
                  const hasValidMeet =
                    Boolean(session.meetLink) &&
                    session.meetLink !== 'https://meet.google.com' &&
                    session.meetLink !== 'https://meet.google.com/'

                  return (
                    <div
                      key={session.id}
                      className="space-y-3 rounded-xl border border-border/80 bg-background/60 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-primary capitalize">
                            {session.sessionType?.replaceAll('_', ' ')}
                          </p>
                          <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
                            {dateStr}{' '}
                            <span className="text-xs font-normal text-muted-foreground">IST</span>
                          </p>
                        </div>
                        <Badge
                          variant={isUpcoming ? 'default' : 'outline'}
                          className="text-[10px] capitalize"
                        >
                          {session.status?.replaceAll('_', ' ')}
                        </Badge>
                      </div>

                      {session.studentGoals && (
                        <p className="line-clamp-2 text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground">Goal:</span>{' '}
                          {session.studentGoals}
                        </p>
                      )}

                      {session.coachNotes && (
                        <div className="rounded-lg border border-primary/15 bg-primary/5 p-2.5 text-xs">
                          <span className="block font-semibold text-primary">Coach Takeaways</span>
                          <p className="mt-0.5 text-muted-foreground">{session.coachNotes}</p>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2.5">
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {[
                            session.durationMins != null
                              ? `${session.durationMins} mins`
                              : 'Duration unavailable',
                            session.amount != null
                              ? `${session.paymentCurrency === 'USD' ? '$' : '₹'}${session.amount}`
                              : 'Price unavailable',
                          ].join(' · ')}
                        </span>

                        <div className="flex items-center gap-2">
                          {isUpcoming && (
                            <Link
                              href={`/dashboard/book-session/confirmation?sessionId=${encodeURIComponent(session.id)}`}
                              className="text-xs font-medium text-primary hover:underline"
                            >
                              Details
                            </Link>
                          )}
                          {hasValidMeet && isUpcoming ? (
                            <Button
                              asChild
                              size="sm"
                              className="h-8 gap-1 rounded-lg bg-emerald-600 text-xs text-white hover:bg-emerald-700"
                            >
                              <a href={session.meetLink!} target="_blank" rel="noopener noreferrer">
                                <Video aria-hidden="true" className="size-3.5" />
                                Join Meet
                              </a>
                            </Button>
                          ) : isUpcoming ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                              <Clock aria-hidden="true" className="size-3" />
                              Link pending
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">Pending payment</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* My Batches */}
          <section className="space-y-3 rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users aria-hidden="true" className="size-4.5 text-primary" />
                <h2 className="text-lg font-bold text-foreground">My Batches</h2>
              </div>
              <Link
                href="/dashboard/attendance"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Attendance →
              </Link>
            </div>
            {batches === null ? (
              <p className="text-sm text-muted-foreground">Batch details unavailable.</p>
            ) : batches.length === 0 ? (
              <p className="text-sm text-muted-foreground">No active batches assigned.</p>
            ) : (
              <ul className="space-y-2.5">
                {batches.map((batch) => (
                  <li
                    key={batch.id}
                    className="rounded-xl border border-border/70 bg-background/60 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-foreground">{batch.name}</h3>
                      <Badge variant="outline" className="text-[10px] capitalize">
                        {batch.level}
                      </Badge>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      {batch.scheduleDays?.length ? (
                        batch.scheduleDays.map((day) => (
                          <span
                            key={day}
                            className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-foreground"
                          >
                            {day.slice(0, 3)}
                          </span>
                        ))
                      ) : (
                        <span>Days to be announced</span>
                      )}
                      {batch.timing && (
                        <span className="ml-auto font-mono text-[11px]">{batch.timing} IST</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Quick Play & Practice */}
          <section className="space-y-3 rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-foreground">Practice &amp; Play</h2>
              <Link href="/courses" className="text-xs font-semibold text-primary hover:underline">
                All courses →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action) => {
                const Icon = action.icon
                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="group flex flex-col gap-2.5 rounded-xl border border-border/70 bg-background/60 p-3.5 transition-all hover:border-primary/45 hover:bg-muted/30"
                  >
                    <div
                      className={`flex size-9 items-center justify-center rounded-lg transition-transform group-hover:scale-105 ${action.color}`}
                    >
                      <Icon aria-hidden="true" className="size-4.5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-foreground group-hover:text-primary sm:text-sm">
                        {action.label}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{action.desc}</p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>


        </div>
      </div>
    </div>
  )
}
