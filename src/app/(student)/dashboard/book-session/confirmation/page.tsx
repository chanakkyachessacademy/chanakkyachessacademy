import { getPayload } from 'payload'
import config from '@payload-config'
import { notFound, redirect } from 'next/navigation'
import { requirePortalUser } from '@/lib/auth/portal-access'
import Link from 'next/link'
import { CheckCircle2, Calendar, Clock, Video, ArrowRight, BookOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { academyConfig } from '@/config/academy.config'
import { isBookingDemo } from '@/lib/academy/booking-demo'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: `Booking Confirmed | ${academyConfig.name}`,
}

export default async function BookingConfirmationPage({ searchParams }: {
  searchParams: Promise<{ sessionId?: string }>
}) {
  const user = await requirePortalUser('student', '/dashboard/book-session/confirmation')
  const { sessionId } = await searchParams
  if (!sessionId) redirect('/dashboard')
  if (typeof sessionId !== 'string' || !/^[a-f0-9]{24}$/i.test(sessionId)) notFound()
  const payload = await getPayload({ config })
  const booking = await payload.findByID({
    collection: 'one-on-one-sessions',
    id: sessionId,
    user, overrideAccess: false, depth: 0, disableErrors: true,
    select: { student: true, coach: true, sessionType: true, studentGoals: true, scheduledAt: true, status: true },
  })
  if (!booking || booking.student !== user.id) notFound()
  if (booking.status !== 'confirmed' && booking.status !== 'rescheduled') redirect('/dashboard')
  // Resolve the display name only after verifying that this student owns the booking.
  const coachId = typeof booking.coach === 'string' ? booking.coach : booking.coach?.id
  const coach = coachId ? await payload.findByID({
    collection: 'users', id: coachId, depth: 0, select: { name: true }, disableErrors: true,
  }) : null
  const sessionType = booking.sessionType.replaceAll('_', ' ')
  const focusTopic = booking.studentGoals
  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata',
  }).format(new Date(booking.scheduledAt))

  return (
    <div className="mx-auto flex max-w-2xl items-center justify-center py-4">
      <div className="w-full">
        <Card className="rounded-3xl border-border shadow-xl overflow-hidden text-center">
          {/* Header Banner */}
          <div className="bg-gradient-to-b from-emerald-500/15 via-emerald-500/5 to-transparent pt-10 pb-6 px-6 flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20 mb-4 animate-in zoom-in-50 duration-300">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-foreground">
              Booking Confirmed!
            </h1>
            <p className="text-muted-foreground text-sm mt-1 max-w-md mx-auto">
              {isBookingDemo() ? 'Demo session · No payment collected' : 'Your private chess session is confirmed.'}
            </p>
          </div>

          <CardContent className="p-6 md:p-8 space-y-6 text-left">
            {/* Session details box */}
            <div className="bg-muted/40 border border-border rounded-2xl p-5 space-y-3.5 text-xs sm:text-sm">
              <div className="flex items-center justify-between pb-3 border-b border-border/60">
                <span className="text-muted-foreground">Session Package:</span>
                <span className="font-bold capitalize text-foreground">{sessionType}</span>
              </div>
              <div className="flex items-center justify-between pb-3 border-b border-border/60">
                <span className="text-muted-foreground">Coach:</span>
                <span className="font-semibold text-foreground">{coach?.name || 'Assigned coach'}</span>
              </div>
              {focusTopic && (
                <div className="flex flex-col gap-2 pb-3 border-b border-border/60">
                  <span className="text-muted-foreground">Focus and preparation</span>
                  <span className="min-w-0 break-words font-semibold">{focusTopic}</span>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/60">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-primary" /> Date & Time (IST):
                </span>
                <span className="font-mono font-semibold text-foreground text-right">
                  {formattedDate}
                </span>
              </div>
              <div className="flex items-center justify-between pb-3 border-b border-border/60">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-emerald-500" /> Platform:
                </span>
                <span className="font-semibold text-foreground">Google Meet (Online)</span>
              </div>
              {sessionId && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>Booking Reference:</span>
                  <span className="font-mono">{sessionId}</span>
                </div>
              )}
            </div>

            {/* Google Meet Information Card */}
            <div className="p-5 rounded-2xl bg-muted/50 border border-border space-y-3">
              <div className="flex items-center gap-2">
                <Video className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-sm text-foreground">
                  Google Meet Class Access & Preparation
                </h3>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Find your meeting link in Upcoming 1-on-1 Classes once your coach adds it.
              </p>
              <div className="p-3 rounded-xl bg-background border border-border/70 space-y-2 text-xs">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span className="text-foreground">
                    <strong>Meeting Room Access:</strong> Open your Student Dashboard for the latest booking details.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span className="text-muted-foreground">
                    Please join 5 minutes before scheduled start with a stable internet connection and your microphone enabled.
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <Button asChild size="lg" className="w-full sm:w-1/2 rounded-xl">
                <Link href="/dashboard">
                  <BookOpen className="w-4 h-4 mr-2" />
                  Go to Dashboard
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full sm:w-1/2 rounded-xl">
                <Link href="/dashboard/book-session">
                  Book Another Session
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
