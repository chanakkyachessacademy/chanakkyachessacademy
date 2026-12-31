import { PortalDeviceProvider } from '@/components/auth/portal-device'
import { Suspense } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { PortalAccessNotice } from '@/components/auth/portal-access-notice'
import {
  PortalMobileBottomNav,
  PortalMobileMenu,
  PortalNavigation,
} from '@/components/auth/portal-navigation'
import { CoachSignOut } from './coach-sign-out'
import { ThemeToggle } from '@/components/theme-toggle'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import { requireCoachUser } from './require-coach-user'
import { academyBranding } from '@/lib/academy/branding'
import { InstallPortalApp } from '@/components/auth/install-portal-app'

export default async function CoachLayout({ children }: { children: React.ReactNode }) {
  const user = await requireCoachUser()
  const payload = await getPayload({ config })

  const [{ name }, pendingReviews, leaveRequests] = await Promise.all([
    academyBranding(),
    payload
      .count({
        collection: 'game-reviews',
        where: { status: { in: ['pending', 'in-review'] } },
        user,
        overrideAccess: false,
      })
      .then((res) => res.totalDocs)
      .catch(() => 0),
    payload
      .count({
        collection: 'attendance-leave-requests',
        user,
        overrideAccess: false,
      })
      .then((res) => res.totalDocs)
      .catch(() => 0),
  ])

  const badges: Record<string, number> = {}
  if (pendingReviews > 0) badges['/coach/reviews'] = pendingReviews
  if (leaveRequests > 0) badges['/coach/attendance'] = leaveRequests

  const displayName = user.name || user.email
  const initials = (displayName || 'C').charAt(0).toUpperCase()

  return (
    <PortalDeviceProvider owner={user.id} portal="coach">
    <div className="min-h-dvh bg-muted/25 lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col justify-between overflow-y-auto border-r border-border/80 bg-card px-4 py-6 lg:flex">
        <div>
          <div className="mb-6 px-3">
            <p className="text-lg font-bold tracking-tight">Coach Dashboard</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{name}</p>
          </div>
          <PortalNavigation portal="coach" badges={badges} />
        </div>
        <div className="mt-6 flex items-center gap-3 rounded-xl border border-border/70 bg-muted/35 p-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">{displayName}</p>
            <p className="truncate text-[11px] text-muted-foreground">Faculty Coach</p>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-2 border-b border-border/80 bg-card/95 px-4 py-2 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <PortalMobileMenu portal="coach" badges={badges} />
            <p className="truncate text-sm font-semibold">{displayName}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <NotificationBell userId={user.id} />
            <ThemeToggle />
            <InstallPortalApp title="Coach Panel" compact />
            <CoachSignOut />
          </div>
        </header>
        <main
          id="coach-content"
          className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 lg:pb-12 lg:px-8"
        >
          <Suspense>
            <PortalAccessNotice />
          </Suspense>
          {children}
        </main>
      </div>
      <PortalMobileBottomNav portal="coach" />
    </div>
    </PortalDeviceProvider>
  )
}
