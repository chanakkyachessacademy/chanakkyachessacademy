'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { usePortalDevice } from '@/components/auth/portal-device'
import { SnapshotStatus, usePortalSnapshot } from '@/components/auth/device-snapshot'
import { getPortalEntry } from '@/lib/db/portal'

type ClassroomSummary = { id: string; title: string; startsAt: string }
type RecentLesson = { lessonId: string; title: string }

export function StudentDeviceOverview() {
  const identity = usePortalDevice()
  const next = usePortalSnapshot<ClassroomSummary[]>('student-next-class', '/routes/portal-summary?kind=next-class')
  const [recent, setRecent] = useState<RecentLesson>()
  const classroom = next.view?.[0]

  useEffect(() => {
    if (!identity) return
    let active = true
    void getPortalEntry<RecentLesson>(identity, 'last-lesson').then(entry => {
      if (active && entry?.data) setRecent(entry.data)
    }).catch(() => {})
    return () => { active = false }
  }, [identity])

  if (!classroom && !recent && !next.failed) return null
  return (
    <section aria-label="Class and lesson shortcuts" className="space-y-2 rounded-2xl border border-border/80 bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {classroom && (
          <div>
            <h2 className="text-sm font-semibold">Next classroom</h2>
            <p className="text-sm text-muted-foreground">{classroom.title} · {new Date(classroom.startsAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</p>
          </div>
        )}
        {recent && (
          <Button asChild variant="outline" size="sm">
            <Link href={`/video-classes/${encodeURIComponent(recent.lessonId)}`}>Resume lesson: {recent.title}</Link>
          </Button>
        )}
      </div>
      <SnapshotStatus cachedAt={next.cachedAt} failed={next.failed} />
    </section>
  )
}
