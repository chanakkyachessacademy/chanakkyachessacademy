'use client'

import React, { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  BookOpen,
  Video,
  Trophy,
  LayoutDashboard,
  Award,
  GraduationCap,
  CalendarCheck,
  CreditCard,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  ArrowRight,
  X,
  Swords,
  Mail,
} from 'lucide-react'
import { isSoundEnabled, setSoundEnabled, playMoveSound } from '@/lib/chess/sound'
import { academyConfig } from '@/config/academy.config'

interface PaletteItem {
  id: string
  title: string
  subtitle?: string
  icon: React.ReactNode
  href?: string
  action?: () => void
  category: 'Pages' | 'Training & Lessons' | 'Quick Actions'
}

export function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)

  // Listen for Cmd+K / Ctrl+K
  useEffect(() => {
    const resetAndOpen = () => {
      setQuery('')
      setSelectedIndex(0)
      setIsOpen(true)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        if (!isOpen) {
          setQuery('')
          setSelectedIndex(0)
          setIsOpen(true)
        } else {
          setIsOpen(false)
        }
      } else if (e.key === 'Escape' && isOpen) {
        e.preventDefault()
        setIsOpen(false)
      }
    }

    window.addEventListener('open-command-palette', resetAndOpen)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('open-command-palette', resetAndOpen)
    }
  }, [isOpen])

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  const items: PaletteItem[] = useMemo(
    () => [
      // Training & Lessons
      {
        id: 'puzzles',
        title: 'Daily Tactical Puzzle',
        subtitle: 'Solve today’s challenge and maintain your streak',
        icon: <Sparkles className="w-4 h-4 text-primary" />,
        href: '/puzzles',
        category: 'Training & Lessons',
      },
      {
        id: 'courses',
        title: 'Curriculum & Courses',
        subtitle: 'Structured FIDE master courses & modules',
        icon: <BookOpen className="w-4 h-4 text-emerald-500" />,
        href: '/courses',
        category: 'Training & Lessons',
      },
      {
        id: 'course-tactics',
        title: 'Course: Complete Tactical Mastery (1200-1800)',
        subtitle: 'Pins, double attacks, deflective sacrifices',
        icon: <GraduationCap className="w-4 h-4 text-primary" />,
        href: '/courses/complete-tactical-mastery',
        category: 'Training & Lessons',
      },
      {
        id: 'course-foundations',
        title: 'Course: Foundations of Chess: Pawn to King',
        subtitle: 'Basic checkmates & endgame technique',
        icon: <GraduationCap className="w-4 h-4 text-sky-500" />,
        href: '/courses/foundations-of-chess',
        category: 'Training & Lessons',
      },
      {
        id: 'videos',
        title: 'Video Classes Library',
        subtitle: `Masterclasses & lessons by ${academyConfig.coach.name}`,
        icon: <Video className="w-4 h-4 text-indigo-500" />,
        href: '/video-classes',
        category: 'Training & Lessons',
      },
      {
        id: 'play',
        title: 'Play a Friend Online (1v1)',
        subtitle: 'Create an instant live chess match via shareable link',
        icon: <Swords className="w-4 h-4 text-emerald-500" />,
        href: '/play',
        category: 'Training & Lessons',
      },
      {
        id: 'book-session',
        title: '1-on-1 Private Coaching',
        subtitle: `Book a personalized session with ${academyConfig.coach.name}`,
        icon: <GraduationCap className="w-4 h-4 text-indigo-500" />,
        href: '/book-session',
        category: 'Training & Lessons',
      },
      {
        id: 'games',
        title: 'Games Explorer & Viewer',
        subtitle: 'Interactive board analysis of classical and academy games',
        icon: <Trophy className="w-4 h-4 text-blue-500" />,
        href: '/games',
        category: 'Training & Lessons',
      },
      // Quick Actions
      {
        id: 'toggle-sound',
        title: isSoundEnabled() ? 'Mute Board Sounds' : 'Enable Board Sounds',
        subtitle: 'Toggle tactile WebAudio clicks and checks',
        icon: isSoundEnabled() ? (
          <VolumeX className="w-4 h-4 text-muted-foreground" />
        ) : (
          <Volume2 className="w-4 h-4 text-emerald-500" />
        ),
        action: () => {
          const next = !isSoundEnabled()
          setSoundEnabled(next)
          if (next) playMoveSound()
          setIsOpen(false)
        },
        category: 'Quick Actions',
      },
      {
        id: 'fen-editor',
        title: 'FEN & Board Setup Converter',
        subtitle: 'Setup any custom chess position or import FEN string',
        icon: <RotateCcw className="w-4 h-4 text-primary" />,
        href: '/fen-converter',
        category: 'Quick Actions',
      },
      // Pages
      {
        id: 'dashboard',
        title: 'My Dashboard',
        subtitle: 'Enrolled courses, lesson progress, attendance stats',
        icon: <LayoutDashboard className="w-4 h-4 text-primary" />,
        href: '/login',
        category: 'Pages',
      },
      {
        id: 'leaderboard',
        title: 'Academy Leaderboard',
        subtitle: 'Student tactics accuracy & solving streaks',
        icon: <Award className="w-4 h-4 text-primary" />,
        href: '/leaderboard',
        category: 'Pages',
      },
      {
        id: 'coach-reviews',
        title: 'Coach Review Hub',
        subtitle: 'Submit games for FIDE Master critique and move analysis',
        icon: <GraduationCap className="w-4 h-4 text-emerald-500" />,
        href: '/coach/reviews',
        category: 'Pages',
      },
      {
        id: 'tournaments',
        title: 'Academy Tournaments',
        subtitle: 'Live rounds, pairings, and championship standings',
        icon: <Trophy className="w-4 h-4 text-purple-500" />,
        href: '/tournaments',
        category: 'Pages',
      },
      {
        id: 'attendance',
        title: 'Batch Attendance Tracker',
        subtitle: 'Check coaching sessions & student batches',
        icon: <CalendarCheck className="w-4 h-4 text-sky-500" />,
        href: '/attendance',
        category: 'Pages',
      },
      {
        id: 'plans',
        title: 'Academy Membership Plans',
        subtitle: 'Upgrade coaching tier & batch enrollment',
        icon: <CreditCard className="w-4 h-4 text-emerald-500" />,
        href: '/plans',
        category: 'Pages',
      },
      {
        id: 'achievements',
        title: 'Hall of Fame & Achievements',
        subtitle: 'Student state, national & club championship titles',
        icon: <Trophy className="w-4 h-4 text-amber-500" />,
        href: '/achievements',
        category: 'Pages',
      },
      {
        id: 'posts',
        title: 'Articles & Chess Insights',
        subtitle: 'Strategy guides, tournament reports & academy news',
        icon: <BookOpen className="w-4 h-4 text-primary" />,
        href: '/posts',
        category: 'Pages',
      },
      {
        id: 'contact',
        title: 'Contact & Admissions',
        subtitle: 'Reach out for trial assessments & academy inquiries',
        icon: <Mail className="w-4 h-4 text-amber-500" />,
        href: '/contact',
        category: 'Pages',
      },
    ],
    []
  )

  const filteredItems = useMemo(() => {
    if (!query.trim()) return items
    const q = query.toLowerCase()
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
        item.category.toLowerCase().includes(q)
    )
  }, [items, query])

  const executeItem = (item: PaletteItem) => {
    setIsOpen(false)
    if (item.action) {
      item.action()
    } else if (item.href) {
      router.push(item.href)
    }
  }

  // Keyboard navigation within results
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % Math.max(1, filteredItems.length))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const item = filteredItems[selectedIndex]
      if (item) executeItem(item)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-background/80 backdrop-blur-sm transition-opacity"
        onClick={() => setIsOpen(false)}
      />

      {/* Modal Card */}
      <div className="relative w-full max-w-xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-150">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-muted/20">
          <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelectedIndex(0)
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a command, course, or page (e.g. 'Tactics', 'Puzzle', 'Sound')..."
            className="w-full bg-transparent text-sm focus:outline-none text-foreground placeholder:text-muted-foreground/70"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono font-medium text-muted-foreground/70 px-1.5 py-0.5 rounded border border-border bg-muted">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 divide-y divide-border/20">
          {filteredItems.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No matching pages or commands found for &ldquo;{query}&rdquo;
            </div>
          ) : (
            filteredItems.map((item, index) => {
              const isSelected = index === selectedIndex
              return (
                <button
                  key={item.id}
                  onClick={() => executeItem(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-lg text-left transition-colors text-xs ${
                    isSelected
                      ? 'bg-primary/10 text-primary border border-primary/20'
                      : 'hover:bg-muted/50 text-foreground'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-1.5 rounded-md flex-shrink-0 ${
                        isSelected ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{item.title}</div>
                      {item.subtitle && (
                        <div className="text-[11px] text-muted-foreground truncate">{item.subtitle}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                    <span className="text-[10px] text-muted-foreground/70 border border-border px-1.5 py-0.5 rounded bg-muted/40">
                      {item.category}
                    </span>
                    {isSelected && <ArrowRight className="w-3.5 h-3.5 text-primary" />}
                  </div>
                </button>
              )
            })
          )}
        </div>

        {/* Footer shortcuts hint */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-border bg-muted/10 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="font-mono text-[10px] border border-border px-1 rounded bg-muted">↑</kbd>{' '}
              <kbd className="font-mono text-[10px] border border-border px-1 rounded bg-muted">↓</kbd> Navigate
            </span>
            <span>
              <kbd className="font-mono text-[10px] border border-border px-1 rounded bg-muted">↵</kbd> Select
            </span>
          </div>
          <span className="text-[10px]">{academyConfig.name}</span>
        </div>
      </div>
    </div>
  )
}
