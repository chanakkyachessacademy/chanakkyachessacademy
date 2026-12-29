import { requirePortalUser } from '@/lib/auth/portal-access'
import { ClassroomView } from '@/components/classrooms/classroom-view'

export default async function ClassroomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requirePortalUser('student')
  return (
    <main className="space-y-6 pb-12">
      <ClassroomView user={user} id={id} basePath="/dashboard/classrooms" />
    </main>
  )
}
