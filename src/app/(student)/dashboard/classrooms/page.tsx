import { ClassReports } from '@/components/classrooms/class-reports'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { ClassroomsView } from '@/components/classrooms/classrooms-view'

export const metadata = { title: 'Live Chess Classrooms' }

export default async function ClassroomsPage() {
  const user = await requirePortalUser('student')
  return (
    <>
      <ClassroomsView user={user} basePath="/dashboard/classrooms" />
      <ClassReports />
    </>
  )
}
