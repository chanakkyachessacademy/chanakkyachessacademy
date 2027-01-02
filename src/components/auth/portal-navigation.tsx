'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ArrowLeft,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Menu,
  Sparkles,
  Trophy,
  Users,
  Video,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/utilities/ui'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'

type NavItem = { href: string; label: string; icon: LucideIcon }
type NavSection = { title: string; items: NavItem[] }

const coachSections: NavSection[] = [
  {
    title: 'Coaching',
    items: [
      { href: '/coach', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/coach/reviews', label: 'Game Reviews', icon: ClipboardList },
      { href: '/coach/students', label: 'My Students', icon: Users },
      { href: '/coach/activity', label: 'Game Activity', icon: CalendarDays },
      { href: '/coach/quizzes', label: 'Quizzes', icon: ClipboardList },
      { href: '/coach/courses', label: 'Courses', icon: BookOpen },
      { href: '/coach/puzzle-library', label: 'Puzzle Library', icon: Sparkles },
      { href: '/coach/pdf-library', label: 'PDF Library', icon: BookOpen },
      { href: '/coach/attendance', label: 'Attendance Hub', icon: CalendarCheck },
    ],
  },
  {
    title: 'Live & Events',
    items: [
      { href: '/coach/classrooms', label: 'Live Classrooms', icon: Video },
      { href: '/coach/openings', label: 'Opening academy', icon: BookOpen },
      { href: '/coach/schedule', label: 'Schedule', icon: CalendarDays },
      { href: '/coach/tournaments', label: 'Tournaments', icon: Trophy },
      { href: '/coach/exhibitions', label: 'Exhibitions', icon: Trophy },
    ],
  },
  {
    title: 'Studio',
    items: [{ href: '/coach/ai-tools', label: 'Coaching AI Tools', icon: Sparkles }],
  },
]

const studentSections = (guardian?: boolean): NavSection[] => [
  {
    title: 'Learning',
    items: [
      { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { href: '/resources', label: 'PDF materials', icon: BookOpen },
      { href: '/dashboard/classrooms', label: 'Live Classrooms', icon: Video },
      { href: '/dashboard/openings', label: 'Opening academy', icon: BookOpen },
      { href: '/dashboard/quizzes', label: 'Quizzes', icon: ClipboardList },
      { href: '/dashboard/certificates', label: 'Certificates', icon: Trophy },
      { href: '/dashboard/attendance', label: 'My Attendance', icon: CalendarCheck },
    ],
  },
  {
    title: 'Coaching & Account',
    items: [
      { href: '/plans', label: 'Coaching fees', icon: CalendarDays },
      { href: '/dashboard/fees', label: 'Academy Fees', icon: CreditCard },
      ...(guardian
        ? [{ href: '/dashboard/guardian', label: 'Guardian Reports', icon: Users }]
        : []),
    ],
  },
]

type NavigationProps = {
  portal: 'student' | 'coach'
  guardian?: boolean
  badges?: Record<string, number>
}

export function PortalNavigation({
  portal,
  guardian,
  badges,
  onNavigate,
}: NavigationProps & { onNavigate?: () => void }) {
  const pathname = usePathname()
  const sections = portal === 'coach' ? coachSections : studentSections(guardian)
  const rootHref = portal === 'coach' ? '/coach' : '/dashboard'
  const label = portal === 'coach' ? 'Coach' : 'Student'

  return (
    <nav aria-label={label + ' dashboard'} className="flex flex-col gap-5">
      {sections.map((section) => (
        <div key={section.title} className="space-y-1">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/75">
            {section.title}
          </p>
          {section.items.map(({ href, label: itemLabel, icon: Icon }) => {
            const active =
              pathname === href || (href !== rootHref && pathname.startsWith(href + '/'))
            const count = badges?.[href] ?? 0
            return (
              <div key={href} className="relative flex items-center">
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                    count > 0 && 'pr-10',
                    active
                      ? 'bg-primary/15 text-primary font-semibold'
                      : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground',
                  )}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">{itemLabel}</span>
                </Link>
                {count > 0 && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'pointer-events-none absolute right-2.5 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                      active ? 'bg-primary text-primary-foreground' : 'bg-primary/15 text-primary',
                    )}
                  >
                    {count > 99 ? '99+' : count}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      ))}
      <div className="border-t border-border/70 pt-3">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
          Back to Academy Site
        </Link>
      </div>
    </nav>
  )
}

export function PortalMobileMenu({ portal, guardian, badges }: NavigationProps) {
  const [open, setOpen] = useState(false)
  const title = portal === 'coach' ? 'Coach Panel' : 'Student Dashboard'

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="flex size-10 items-center justify-center rounded-xl border border-transparent text-foreground transition-colors hover:bg-muted lg:hidden"
        >
          <Menu aria-hidden="true" className="size-5" />
          <span className="sr-only">{portal === 'coach' ? 'Coach menu' : 'Student menu'}</span>
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="flex w-72 flex-col overflow-y-auto bg-card p-5">
        <SheetHeader className="border-b border-border/70 pb-4 text-left">
          <SheetTitle className="text-base font-bold">{title}</SheetTitle>
          <SheetDescription className="text-xs">Navigate workspace tabs</SheetDescription>
        </SheetHeader>
        <div className="mt-4 flex-1">
          <PortalNavigation
            portal={portal}
            guardian={guardian}
            badges={badges}
            onNavigate={() => setOpen(false)}
          />
        </div>
      </SheetContent>
    </Sheet>
  )
}

export function PortalMobileBottomNav({ portal }: { portal: 'student' | 'coach' }) {
  const pathname = usePathname()
  const rootHref = portal === 'coach' ? '/coach' : '/dashboard'

  const quickTabs: NavItem[] =
    portal === 'coach'
      ? [
          { href: '/coach', label: 'Home', icon: LayoutDashboard },
          { href: '/coach/reviews', label: 'Reviews', icon: ClipboardList },
          { href: '/coach/attendance', label: 'Attendance', icon: CalendarCheck },
          { href: '/coach/students', label: 'Students', icon: Users },
        ]
      : [
          { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
          { href: '/dashboard/classrooms', label: 'Classes', icon: Video },
          { href: '/dashboard/quizzes', label: 'Quizzes', icon: ClipboardList },
          { href: '/dashboard/certificates', label: 'Certificates', icon: Trophy },
          { href: '/dashboard/attendance', label: 'Attendance', icon: CalendarCheck },
        ]

  return (
    <div
      aria-label="Quick mobile tabs"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-card/95 backdrop-blur-md lg:hidden"
    >
      {quickTabs.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || (href !== rootHref && pathname.startsWith(href + '/'))
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors',
              active ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            <span>{label}</span>
          </Link>
        )
      })}
    </div>
  )
}
