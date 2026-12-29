import { coachRosterSummaries, rosterId } from '@/lib/coach-roster'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import type { User } from '@/payload-types'
import type { ReactNode } from 'react'
import { ArrowLeft, CalendarClock, ExternalLink, LockKeyhole, Radio, Users, Video } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatAcademyDateTime } from '@/components/portal/portal-ui'
import { ClassroomBoard } from './classroom-board'
import { dailyRoom, isMeetLink, jitsiReady, meetingReady } from '@/lib/classroom-video'
import { ClassroomVideo } from './classroom-video'
import { CopyStudentLink } from './copy-student-link'
import { getLiveClassroomFromPostgres } from '@/lib/supabase/live-store'
import { isSupabasePostgresConfigured } from '@/lib/supabase/server'

export async function ClassroomView({
  id, basePath, user: authenticatedUser, coachControls,
}: {
  id: string
  basePath: string
  user?: User
  coachControls?: (active: boolean, missingMeeting?: boolean) => ReactNode
}) {
  const user = authenticatedUser ?? await getCurrentUser()
  if (!user) redirect('/login')
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound()
  const payload = await getPayload({ config })
  const room = await payload.findByID({ collection: 'classrooms', id, user, overrideAccess: false, depth: 0, disableErrors: true })
  if (!room) notFound()
  const canTeach = user.roles.includes('admin') || (user.roles.includes('coach') && room.coach === user.id)
  const privateLesson = Boolean(room.student) || !room.batch
  const roster = coachControls && canTeach && room.coach === user.id
    ? await coachRosterSummaries(payload, user, room.batch && !room.student
      ? { batch: rosterId(room.batch) }
      : { ids: room.student ? [rosterId(room.student)] : (room.students ?? []).map(rosterId) })
    : []
  const audience = privateLesson ? 'Private lesson' : 'Batch lesson'
  const AudienceIcon = privateLesson ? LockKeyhole : Users
  if (!meetingReady(room)) {
    if (!canTeach) return <p>Your coach needs to add a video meeting before you can join.</p>
    return <section className="academy-room space-y-4 rounded-xl border bg-card p-5">
      <h1 className="text-xl font-semibold">{room.title}</h1>
      <p>Add a video and audio meeting to use this classroom.</p>
      {coachControls?.(Boolean(room.active), true)}
    </section>
  }
  const link = room.videoProvider === 'jitsi' ? null : room.videoUrl
  const daily = room.active ? dailyRoom(link) : undefined
  const embeddedVideo = room.active && (!room.videoProvider || room.videoProvider === 'jitsi') && jitsiReady()

  const header = (
    <header className="flex flex-col gap-4 rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-4 shadow-sm sm:p-5 xl:flex-row xl:items-center xl:justify-between">
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap gap-2">
          {room.active ? (
            <Badge className="gap-1.5 border-emerald-600/20 bg-emerald-600/10 text-emerald-800 dark:text-emerald-300">
              <Radio aria-hidden="true" className="size-3" /> Live now
            </Badge>
          ) : <Badge variant="outline">Room closed</Badge>}
          <Badge variant="secondary" className="gap-1.5"><AudienceIcon aria-hidden="true" className="size-3" />{audience}</Badge>
        </div>
        <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">{room.title}</h1>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <CalendarClock aria-hidden="true" className="size-4" />
          <time dateTime={room.startsAt}>{formatAcademyDateTime(room.startsAt)} IST</time>
          {!link && <span className="rounded-md bg-muted px-2 py-0.5 text-xs">Jitsi Meet</span>}
        </p>
        {roster.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer font-medium">Students ({roster.length})</summary>
            <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto">
              {roster.map(({ id, name, summary }) => (
                <li key={id} className="wrap-anywhere">
                  {name}{summary && <span className="text-muted-foreground"> · {summary}</span>}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div className={canTeach ? 'flex flex-wrap items-start gap-2' : 'flex w-full flex-col gap-2 xl:w-auto'}>
        {room.active && link && (
          <Button asChild className={canTeach ? 'min-h-10' : 'min-h-12 w-full sm:w-fit'}>
            <a href={link} target="_blank" rel="noopener noreferrer">
              <Video aria-hidden="true" className="size-4" /> {isMeetLink(link) ? 'Join Google Meet' : 'Open video meeting'} <ExternalLink aria-hidden="true" className="size-3" />
            </a>
          </Button>
        )}
        {!canTeach && !daily && room.active && link && (
          <p className="text-sm text-muted-foreground">The call opens in a new tab. Keep this page open for the shared board.</p>
        )}
        {canTeach && room.active && <CopyStudentLink id={id} />}
        {canTeach && coachControls?.(Boolean(room.active))}
      </div>
    </header>
  )

  const pgSnapshot = isSupabasePostgresConfigured() ? await getLiveClassroomFromPostgres(id) : null
  const initialBoard =
    pgSnapshot && Date.parse(pgSnapshot.updatedAt) >= Date.parse(room.updatedAt)
      ? { fen: pgSnapshot.fen, arrows: pgSnapshot.arrows, updatedAt: pgSnapshot.updatedAt }
      : { fen: room.fen, arrows: room.arrows ?? [], updatedAt: room.updatedAt }

  return (
    <div className="mx-auto max-w-7xl academy-room space-y-4">
      <Link href={basePath} className="inline-flex min-h-8 items-center gap-2 text-sm font-medium text-primary hover:underline">
        <ArrowLeft aria-hidden="true" className="size-4" /> Live classrooms
      </Link>
      <ClassroomBoard key={`${id}:${user.id}:${canTeach}:${Boolean(room.active)}`} id={id} userId={user.id} userName={user.name || user.email || 'Member'} canTeach={canTeach}
        active={Boolean(room.active)}
        initial={initialBoard}
        header={header}>
        {(daily || embeddedVideo) && <ClassroomVideo daily={daily} id={id} userId={user.id} />}
      </ClassroomBoard>
    </div>
  )
}
