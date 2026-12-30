import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import React from 'react'
import type { Metadata } from 'next'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Trophy, Calendar, MapPin, Swords, Globe, ArrowRight } from 'lucide-react'
import { academyConfig } from '@/config/academy.config'
import { cn } from '@/utilities/ui'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: `Chess Tournaments | ${academyConfig.name}`,
  description:
    'Browse popular chess championships and academy student tournaments with interactive games and standings.',
}

function formatDate(dateStr?: string | null) {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getTournamentStatus(startDate?: string | null, endDate?: string | null) {
  if (!startDate) {
    return {
      label: 'Schedule pending',
      badgeClass: 'bg-muted text-muted-foreground border-border font-semibold',
      isLive: false,
    }
  }

  const now = new Date()
  const start = new Date(startDate)
  const end = endDate ? new Date(endDate) : new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000)
  end.setHours(23, 59, 59, 999)

  if (now < start) {
    const diffTime = start.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return {
      label: `Upcoming • ${diffDays}d`,
      badgeClass:
        'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-semibold',
      isLive: false,
    }
  }

  if (now >= start && now <= end) {
    return {
      label: 'Ongoing',
      badgeClass:
        'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 font-bold',
      isLive: true,
    }
  }

  return {
    label: 'Completed',
    badgeClass: 'bg-muted text-muted-foreground border-border font-medium',
    isLive: false,
  }
}

export default async function TournamentsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login?redirect=/tournaments')
  const payload = await getPayload({ config: configPromise })

  const { docs: tournaments } = await payload.find({
    user,
    overrideAccess: false,
    collection: 'tournaments',
    sort: '-startDate',
    limit: 50,
  })

  const popularTournaments = tournaments.filter((t) => t.category === 'popular_tournament')
  const studentTournaments = tournaments.filter((t) => t.category === 'student_tournament')

  return (
    <main className="min-h-screen bg-background text-foreground pt-24 pb-20">
      <div className="container max-w-7xl mx-auto px-4 space-y-12">
        {/* Header Hero */}
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
            <Trophy className="w-3.5 h-3.5" />
            <span>Tournaments & Events</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">
            Chess Tournaments Hub
          </h1>

          <p className="text-muted-foreground max-w-2xl text-sm md:text-base leading-relaxed">
            Follow the greatest clashes from super-tournaments worldwide, alongside our own academy
            championships and student sparring leagues.
          </p>
        </div>

        {/* Section 1: Popular World Tournaments */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary" />
              <h2 className="text-xl md:text-2xl font-bold">World & Super Tournaments</h2>
            </div>
            <Badge variant="outline">{popularTournaments.length} Events</Badge>
          </div>

          {popularTournaments.length === 0 ? (
            <div className="p-8 text-center bg-muted/20 border border-dashed rounded-xl text-sm text-muted-foreground">
              No world tournaments logged yet. Check back soon for Tata Steel, Candidates, and
              Olympiad games!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {popularTournaments.map((t) => {
                const status =
                  t.resultsPublishedAt || t.registrationOpen
                    ? {
                        label: t.resultsPublishedAt ? 'Results announced' : 'Registration open',
                        isLive: false,
                        badgeClass: 'bg-primary/10 text-primary border-primary/30',
                      }
                    : getTournamentStatus(t.startDate, t.endDate)
                return (
                  <Link key={t.id} href={`/tournaments/${t.slug}`} className="group block">
                    <Card className="h-full border border-border hover:border-primary/50 transition-all duration-200 hover:shadow-md bg-card flex flex-col justify-between">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge
                              variant="secondary"
                              className="capitalize text-[11px] font-medium"
                            >
                              {t.format || 'Classical'}
                            </Badge>
                            <span
                              data-testid="event-status"
                              className={cn(
                                'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] border',
                                status.badgeClass,
                              )}
                            >
                              {status.isLive && (
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                                </span>
                              )}
                              <span>{status.label}</span>
                            </span>
                          </div>
                          {t.isFeatured && (
                            <Badge
                              variant="default"
                              className="text-[10px] bg-primary/90 text-primary-foreground font-semibold"
                            >
                              Featured
                            </Badge>
                          )}
                        </div>
                        <CardTitle className="text-lg font-bold group-hover:text-primary transition-colors">
                          {t.name}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3 text-xs text-muted-foreground">
                        {(t.startDate || t.endDate) && (
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {formatDate(t.startDate)}{' '}
                              {t.endDate ? `– ${formatDate(t.endDate)}` : ''}
                            </span>
                          </div>
                        )}
                        {t.location && (
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.location}</span>
                          </div>
                        )}
                        <div className="pt-2 border-t flex items-center justify-between font-medium text-foreground">
                          <span>View Games & Analysis</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* Section 2: Student & Academy Tournaments */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2">
              <Swords className="w-5 h-5 text-blue-500" />
              <h2 className="text-xl md:text-2xl font-bold">Academy & Student Championships</h2>
            </div>
            <Badge variant="outline">{studentTournaments.length} Events</Badge>
          </div>

          {studentTournaments.length === 0 ? (
            <div className="p-8 text-center bg-muted/20 border border-dashed rounded-xl text-sm text-muted-foreground">
              No academy tournaments scheduled yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {studentTournaments.map((t) => {
                const status =
                  t.resultsPublishedAt || t.registrationOpen
                    ? {
                        label: t.resultsPublishedAt ? 'Results announced' : 'Registration open',
                        isLive: false,
                        badgeClass: 'bg-primary/10 text-primary border-primary/30',
                      }
                    : getTournamentStatus(t.startDate, t.endDate)
                return (
                  <Link key={t.id} href={`/tournaments/${t.slug}`} className="group block">
                    <Card className="h-full border border-border hover:border-blue-500/50 transition-all duration-200 hover:shadow-md bg-card flex flex-col justify-between">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge
                              variant="secondary"
                              className="capitalize text-[11px] font-medium"
                            >
                              {t.format || 'Classical'}
                            </Badge>
                            <span
                              data-testid="event-status"
                              className={cn(
                                'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] border',
                                status.badgeClass,
                              )}
                            >
                              {status.isLive && (
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                                </span>
                              )}
                              <span>{status.label}</span>
                            </span>
                          </div>
                          {t.isFeatured && (
                            <Badge
                              variant="default"
                              className="text-[10px] bg-blue-600 text-white font-semibold"
                            >
                              Featured
                            </Badge>
                          )}
                        </div>
                        <CardTitle className="text-lg font-bold group-hover:text-blue-500 transition-colors">
                          {t.name}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3 text-xs text-muted-foreground">
                        {(t.startDate || t.endDate) && (
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {formatDate(t.startDate)}{' '}
                              {t.endDate ? `– ${formatDate(t.endDate)}` : ''}
                            </span>
                          </div>
                        )}
                        {t.location && (
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.location}</span>
                          </div>
                        )}
                        <div className="pt-2 border-t flex items-center justify-between font-medium text-foreground">
                          <span>Review Student Games</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
