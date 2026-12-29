'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { BookOpen, CalendarCheck, Check, Copy, Search, Users } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PortalEmptyState } from '@/components/portal/portal-ui'
import { cn } from '@/utilities/ui'

export interface StudentItem {
  id: string
  name: string
  email: string
  groups?: string[]
  summary?: string
  profile?: import('@/payload-types').User['chessProfile']
  plan: string
  batches: string[]
}

interface StudentsClientProps {
  students: StudentItem[]
  totalBatches: number
  onProfile: (id: string) => void
  onAssignHomework?: (studentId: string) => void
}

const planBadgeStyles: Record<string, string> = {
  none: 'bg-muted text-muted-foreground border-border',
  free: 'bg-muted text-muted-foreground border-border',
  beginner:
    'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-semibold',
  intermediate: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30 font-semibold',
  advanced:
    'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30 font-semibold',
  master: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 font-semibold',
}

export function StudentsClient({ students, onProfile, onAssignHomework }: StudentsClientProps) {
  const [search, setSearch] = useState('')
  const [selectedPlan, setSelectedPlan] = useState<string>('all')
  const [selectedBatch, setSelectedBatch] = useState<string>('all')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const batchOptions = useMemo(() => {
    const names = new Set<string>()
    for (const s of students) {
      for (const b of s.batches) names.add(b)
    }
    return [...names].sort()
  }, [students])

  const copyEmail = (email: string, id: string) => {
    navigator.clipboard.writeText(email)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const filteredStudents = useMemo(() => {
    const q = search.toLowerCase()
    return students.filter((s) => {
      const matchesSearch =
        s.name.toLowerCase().includes(q) ||
        s.groups?.some((g) => g.toLowerCase().includes(q)) ||
        s.email.toLowerCase().includes(q) ||
        s.batches.some((b) => b.toLowerCase().includes(q))

      const matchesPlan =
        selectedPlan === 'all' ||
        (selectedPlan === 'free' && (!s.plan || s.plan === 'none' || s.plan === 'free')) ||
        s.plan?.toLowerCase() === selectedPlan.toLowerCase()

      const matchesBatch = selectedBatch === 'all' || s.batches.includes(selectedBatch)

      return matchesSearch && matchesPlan && matchesBatch
    })
  }, [students, search, selectedPlan, selectedBatch])

  return (
    <div className="space-y-5">
      {/* Filter and Search Bar */}
      <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              aria-label="Search student roster"
              placeholder="Search students or groups"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 rounded-xl bg-background/80 pl-10 text-sm"
            />
          </div>

          {batchOptions.length > 1 && (
            <select
              aria-label="Filter by batch"
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              className="h-10 rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All batches ({batchOptions.length})</option>
              {batchOptions.map((batchName) => (
                <option key={batchName} value={batchName}>
                  {batchName}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Plan Filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All Plans' },
            { id: 'beginner', label: 'Beginner' },
            { id: 'intermediate', label: 'Intermediate' },
            { id: 'advanced', label: 'Advanced' },
            { id: 'free', label: 'Free Tier' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedPlan(tab.id)}
              className={cn(
                'rounded-xl px-3 py-1.5 text-xs font-medium transition-all',
                selectedPlan === tab.id
                  ? 'bg-primary font-semibold text-primary-foreground shadow-xs'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Students List or Empty State */}
      {filteredStudents.length === 0 ? (
        <PortalEmptyState
          icon={Users}
          title="No students found"
          description={
            search || selectedPlan !== 'all' || selectedBatch !== 'all'
              ? 'Try adjusting your search query, batch, or plan filter to see more students.'
              : 'Students will appear here once they are enrolled in your assigned training batches.'
          }
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <ul className="space-y-3 md:hidden">
            {filteredStudents.map((student) => {
              const initial = (student.name || student.email || 'S').charAt(0).toUpperCase()
              const planKey = (student.plan || 'none').toLowerCase()
              const planClass = planBadgeStyles[planKey] || planBadgeStyles.none

              return (
                <li
                  key={student.id}
                  className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/15 text-sm font-bold text-primary">
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <button
                          className="flex max-w-full items-center gap-2 truncate text-sm font-bold text-foreground hover:text-primary"
                          onClick={() => onProfile(student.id)}
                        >
                          {student.name}
                          <span className="text-xs font-medium text-primary">Profile ↗</span>
                        </button>
                        <p className="truncate font-mono text-xs text-muted-foreground">
                          {student.email}
                        </p>
                        <div className="mt-1 flex max-w-60 flex-wrap gap-1">
                          {student.summary && (
                            <span className="text-xs font-medium text-muted-foreground tabular-nums wrap-anywhere">
                              {student.summary}
                            </span>
                          )}
                          {student.groups?.map((g) => (
                            <span
                              key={g}
                              className="max-w-full truncate rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                            >
                              {g}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className={`shrink-0 text-[11px] capitalize ${planClass}`}
                    >
                      {student.plan === 'none' || !student.plan ? 'Free' : student.plan}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {student.batches.map((batchName) => (
                      <span
                        key={batchName}
                        className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground"
                      >
                        {batchName}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
                    <Button
                      type="button"
                      onClick={() => copyEmail(student.email, student.id)}
                      variant="ghost"
                      size="sm"
                      className="h-8 gap-1 text-xs text-muted-foreground"
                    >
                      {copiedId === student.id ? (
                        <>
                          <Check aria-hidden="true" className="size-3.5 text-emerald-500" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy aria-hidden="true" className="size-3.5" />
                          Copy Email
                        </>
                      )}
                    </Button>
                    {onAssignHomework && (
                      <Button
                        type="button"
                        onClick={() => onAssignHomework(student.id)}
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1 rounded-xl text-xs font-semibold"
                      >
                        <BookOpen aria-hidden="true" className="size-3.5 text-primary" />
                        Assign Homework
                      </Button>
                    )}
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-xl text-xs font-semibold"
                    >
                      <Link href="/coach/attendance">
                        <CalendarCheck aria-hidden="true" className="mr-1 size-3.5" />
                        Attendance
                      </Link>
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-card shadow-xs md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-border bg-muted/50 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Membership Plan</th>
                    <th className="px-5 py-3.5">Enrolled Batches</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {filteredStudents.map((student) => {
                    const initial = (student.name || student.email || 'S').charAt(0).toUpperCase()
                    const planKey = (student.plan || 'none').toLowerCase()
                    const planClass = planBadgeStyles[planKey] || planBadgeStyles.none

                    return (
                      <tr key={student.id} className="transition-colors hover:bg-muted/25">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/15 text-sm font-bold text-primary">
                              {initial}
                            </div>
                            <div className="min-w-0">
                              <button
                                className="flex max-w-full items-center gap-2 truncate text-sm font-bold text-foreground hover:text-primary"
                                onClick={() => onProfile(student.id)}
                              >
                                {student.name}
                                <span className="text-xs font-medium text-primary">Profile ↗</span>
                              </button>
                              <p className="truncate font-mono text-xs text-muted-foreground">
                                {student.email}
                              </p>
                              <div className="mt-1 flex max-w-60 flex-wrap gap-1">
                                {student.summary && (
                                  <span className="text-xs font-medium text-muted-foreground tabular-nums wrap-anywhere">
                                    {student.summary}
                                  </span>
                                )}
                                {student.groups?.map((g) => (
                                  <span
                                    key={g}
                                    className="max-w-full truncate rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                                  >
                                    {g}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <Badge variant="outline" className={`text-xs capitalize ${planClass}`}>
                            {student.plan === 'none' || !student.plan ? 'Free Tier' : student.plan}
                          </Badge>
                        </td>

                        <td className="px-5 py-3.5">
                          <div className="flex flex-wrap gap-1">
                            {student.batches.map((batchName) => (
                              <span
                                key={batchName}
                                className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground"
                              >
                                {batchName}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              onClick={() => copyEmail(student.email, student.id)}
                              variant="ghost"
                              size="sm"
                              className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
                              title="Copy student email"
                            >
                              {copiedId === student.id ? (
                                <>
                                  <Check aria-hidden="true" className="size-3.5 text-emerald-500" />
                                  <span className="hidden lg:inline">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy aria-hidden="true" className="size-3.5" />
                                  <span className="hidden lg:inline">Copy Email</span>
                                </>
                              )}
                            </Button>

                            {onAssignHomework && (
                              <Button
                                type="button"
                                onClick={() => onAssignHomework(student.id)}
                                variant="outline"
                                size="sm"
                                className="h-8 gap-1 rounded-xl text-xs font-semibold"
                              >
                                <BookOpen aria-hidden="true" className="size-3.5 text-primary" />
                                Homework
                              </Button>
                            )}

                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              className="h-8 rounded-xl text-xs font-semibold"
                            >
                              <Link href="/coach/attendance">Attendance</Link>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
