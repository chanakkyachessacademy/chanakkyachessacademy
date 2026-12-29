'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, BookOpen, Sparkles, Trophy, User } from 'lucide-react'
import { dashboardFor } from '@/lib/portal'
import { cn } from '@/utilities/ui'

interface MobileDockProps {
  user?: any
}

export function MobileDock({ user }: MobileDockProps) {
  const pathname = usePathname()

  const navItems = [
    {
      label: 'Home',
      href: '/',
      icon: Home,
      isActive: pathname === '/',
    },
    {
      label: 'Learn',
      href: '/courses',
      icon: BookOpen,
      isActive: pathname.startsWith('/courses') || pathname.startsWith('/video-classes'),
    },
    {
      label: 'Puzzles',
      href: '/puzzles',
      icon: Sparkles,
      badge: 'Daily',
      isActive: pathname.startsWith('/puzzles') || pathname.startsWith('/leaderboard'),
    },
    {
      label: 'Games',
      href: '/games',
      icon: Trophy,
      isActive: pathname.startsWith('/games') || pathname.startsWith('/tournaments'),
    },
    {
      label: user ? 'Profile' : 'Login',
      href: user ? dashboardFor(user) : '/login',
      icon: User,
      isActive: pathname === (user ? dashboardFor(user) : '/login'),
    },
  ]

  return (
    <nav
      aria-label="Mobile Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/90 backdrop-blur-lg border-t border-border/60 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-2 py-1.5"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = item.isActive

          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                'relative flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all duration-200 text-[10px] font-medium',
                active
                  ? 'text-primary font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <div className="relative">
                <Icon
                  className={cn(
                    'w-5 h-5 transition-transform duration-200',
                    active ? 'scale-110 stroke-[2.25]' : 'stroke-[1.75]'
                  )}
                />
                {item.badge && (
                  <span className="absolute -top-1 -right-3 text-[8px] font-bold px-1 rounded-full bg-primary text-primary-foreground leading-tight">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="mt-1">{item.label}</span>
              {active && (
                <span className="absolute bottom-0 w-3 h-0.5 rounded-full bg-primary" />
              )}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
