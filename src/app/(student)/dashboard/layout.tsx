import { PortalDeviceProvider } from '@/components/auth/portal-device'
import { Suspense } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { InstallPortalApp } from '@/components/auth/install-portal-app'
import { PortalAccessNotice } from '@/components/auth/portal-access-notice'
import { PortalSignOut } from '@/components/auth/portal-sign-out'
import { ThemeToggle } from '@/components/theme-toggle'
import { Logo } from '@/components/Logo/Logo'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import {
  PortalMobileBottomNav,
  PortalMobileMenu,
  PortalNavigation,
} from '@/components/auth/portal-navigation'
import { hasLinkedStudents } from '@/lib/academy/guardians'
import { academyBranding } from '@/lib/academy/branding'
import { requirePortalUser } from '@/lib/auth/portal-access'

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePortalUser('student')
  const payload = await getPayload({ config })

  const [guardian, { display, name: academyName }, pendingQuizzes, outstandingFees] = await Promise.all([
    hasLinkedStudents(user.id),
    academyBranding(),
    Promise.all([
      payload.count({
        collection: 'quizzes',
        where: { published: { equals: true } },
        user,
        overrideAccess: false,
      }),
      payload.count({
        collection: 'quiz-attempts',
        where: { student: { equals: user.id } },
        user,
        overrideAccess: false,
      }),
    ])
      .then(([quizzes, attempts]) => Math.max(0, quizzes.totalDocs - attempts.totalDocs))
      .catch(() => 0),
    payload
      .count({
        collection: 'academy-fees',
        where: { student: { equals: user.id }, status: { equals: 'outstanding' } },
        user,
        overrideAccess: false,
      })
      .then((res) => res.totalDocs)
      .catch(() => 0),
  ])

  const badges: Record<string, number> = {}
  if (pendingQuizzes > 0) badges['/dashboard/quizzes'] = pendingQuizzes
  if (outstandingFees > 0) badges['/dashboard/fees'] = outstandingFees

  const displayName = user.name || user.email
  const initials = (displayName || 'S').charAt(0).toUpperCase()

  return (
    <PortalDeviceProvider owner={user.id} portal="student">
    <div className="min-h-dvh bg-muted/25 lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col justify-between overflow-y-auto border-r border-border/80 bg-card px-4 py-6 lg:flex">
        <div>
          <div className="mb-6 px-3">
            <p className="text-lg font-bold tracking-tight">Student Dashboard</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{display?.name || academyName}</p>
          </div>
          <PortalNavigation portal="student" guardian={guardian} badges={badges} />
        </div>
        <div className="mt-6 flex items-center gap-3 rounded-xl border border-border/70 bg-muted/35 p-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">{displayName}</p>
            <p className="truncate text-[11px] capitalize text-muted-foreground">
              {user.plan && user.plan !== 'none' ? `${user.plan} plan` : 'Free plan'}
            </p>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-2 border-b border-border/80 bg-card/95 px-4 py-2 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <PortalMobileMenu portal="student" guardian={guardian} badges={badges} />
            <Logo brand={display} className="[&>div:last-child]:hidden lg:[&>div:last-child]:flex" />
            <p className="sr-only sm:not-sr-only sm:text-sm sm:font-semibold lg:hidden">Student Dashboard</p>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <InstallPortalApp title="Student Dashboard" compact />
            <NotificationBell userId={user.id} />
            <ThemeToggle />
            <PortalSignOut />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 lg:pb-12 lg:px-8">
          <Suspense>
            <PortalAccessNotice />
          </Suspense>
          {children}
        </main>
      </div>
      <PortalMobileBottomNav portal="student" />
    </div>
    </PortalDeviceProvider>
  )
}
