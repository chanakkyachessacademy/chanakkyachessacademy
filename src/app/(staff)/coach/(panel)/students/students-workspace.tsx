'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { BookOpenCheck, CalendarCheck, Users } from 'lucide-react'
import type { Homework } from '@/payload-types'
import { Button } from '@/components/ui/button'
import { HomeworkSection } from '@/components/homework/homework-section'
import { PortalPageHeader } from '@/components/portal/portal-ui'
import { TrainingGroups } from './training-groups'
import { TrainingProfiles } from './training-profiles'
import { StudentsClient, type StudentItem } from './students-client'
import { cn } from '@/utilities/ui'

const subscribeEmpty = (cb: () => void) => {
  window.addEventListener('popstate', cb)
  return () => window.removeEventListener('popstate', cb)
}

export function StudentsWorkspace({
  students,
  coachId,
  totalBatches,
  homework,
  now,
  initialTab = 'roster',
}: {
  students: StudentItem[]
  coachId?: string
  totalBatches: number
  homework: Homework[] | null
  now: number
  initialTab?: 'roster' | 'homework'
}) {
  const urlTab = useSyncExternalStore<'roster' | 'homework'>(
    subscribeEmpty,
    () =>
      new URLSearchParams(window.location.search).get('tab') === 'homework'
        ? 'homework'
        : initialTab,
    () => initialTab,
  )
  const [tabOverride, setTabOverride] = useState<'roster' | 'homework' | null>(null)
  const [preselectedStudentId, setPreselectedStudentId] = useState<string | undefined>(undefined)

  const [profile, showProfile] = useState<string>()
  const [group, setGroup] = useState<string>()
  const [compose, openComposer] = useState(0)
  const tab = tabOverride ?? urlTab
  const submittedCount = (homework ?? []).filter((h) => h.status === 'submitted').length

  const handleAssignForStudent = (studentId: string) => {
    setGroup(undefined)
    openComposer((n) => n + 1)
    setPreselectedStudentId(studentId)
    setTabOverride('homework')
  }

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="My students"
        description={`${students.length} unique ${students.length === 1 ? 'student' : 'students'} across ${totalBatches} active training batch${totalBatches === 1 ? '' : 'es'}`}
        actions={
          <Button asChild size="sm" className="gap-1.5 rounded-xl text-xs font-semibold">
            <Link href="/coach/attendance">
              <CalendarCheck aria-hidden="true" className="size-4" />
              Attendance Hub
            </Link>
          </Button>
        }
      />

      <div className="inline-flex max-w-full rounded-xl bg-muted/70 p-1 text-xs">
        <button
          type="button"
          onClick={() => setTabOverride('roster')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3.5 py-2 font-medium transition-all',
            tab === 'roster'
              ? 'bg-card font-semibold text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Users aria-hidden="true" className="size-3.5" />
          Roster ({students.length})
        </button>
        <button
          type="button"
          onClick={() => setTabOverride('homework')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3.5 py-2 font-medium transition-all',
            tab === 'homework'
              ? 'bg-card font-semibold text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <BookOpenCheck aria-hidden="true" className="size-3.5" />
          Homework Tracker
          {submittedCount > 0 && (
            <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
              {submittedCount}
            </span>
          )}
        </button>
      </div>

      <div className={tab === 'roster' ? 'block' : 'hidden'}>
        {students.length > 0 && (
          <TrainingGroups
            students={students}
            assign={(label) => {
              setGroup(label)
              setPreselectedStudentId(undefined)
              openComposer((n) => n + 1)
              setTabOverride('homework')
            }}
          />
        )}
        {profile && (
          <TrainingProfiles
            key={profile}
            students={students}
            initial={profile}
            close={() => showProfile(undefined)}
          />
        )}
        <h2 className="mb-3 text-lg font-bold tracking-tight">Student directory</h2>
        <StudentsClient
          students={students}
          totalBatches={totalBatches}
          onProfile={showProfile}
          onAssignHomework={handleAssignForStudent}
        />
      </div>
      <div className={tab === 'homework' ? 'block' : 'hidden'}>
        <HomeworkSection
          coachId={coachId}
          key={compose}
          preselectedGroup={group}
          items={homework}
          students={students.map(({ id, name, summary, groups, batches }) => ({
            id, name: [name, summary].filter(Boolean).join(' · '), groups, batches,
          }))}
          now={now}
          preselectedStudentId={preselectedStudentId}
        />
      </div>
    </div>
  )
}
