import Link from 'next/link'
import { createLocalReq, getPayload } from 'payload'
import { Calendar, Video } from 'lucide-react'
import config from '@payload-config'
import { requireCoachUser } from '../require-coach-user'
import { coachManagedBranches } from '@/access/managed-branches'
import { Button } from '@/components/ui/button'
import { PortalPageHeader } from '@/components/portal/portal-ui'
import { ScheduleClient } from './schedule-client'

export const metadata = { title: 'Academy Schedule' }

export default async function AcademySchedulePage() {
  const user = await requireCoachUser()
  const payload = await getPayload({ config })
  const managedBranches = await coachManagedBranches(await createLocalReq({ user }, payload))

  const todayKey = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    timeZone: 'Asia/Kolkata',
  })
    .format(new Date())
    .toLowerCase()

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Academy schedule"
        description="Weekly training timetable across active batches and academy branches."
        actions={
          <div className="flex flex-wrap gap-2">
            {managedBranches.length > 0 && (
              <Button asChild size="sm" variant="outline" className="gap-1.5 rounded-xl text-xs font-semibold">
                <Link href="/coach/schedule/branches">
                  <Calendar aria-hidden="true" className="size-3.5" />
                  Manage branch schedules
                </Link>
              </Button>
            )}
            <Button asChild size="sm" variant="outline" className="gap-1.5 rounded-xl text-xs font-semibold">
              <Link href="/coach/classrooms">
                <Video aria-hidden="true" className="size-3.5" />
                Live classrooms
              </Link>
            </Button>
          </div>
        }
      />

      <ScheduleClient todayKey={todayKey} />
    </div>
  )
}
