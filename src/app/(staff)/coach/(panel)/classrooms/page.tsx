import { requireCoachUser } from '../require-coach-user'
import { ClassroomsView } from '@/components/classrooms/classrooms-view'

export const metadata = { title: 'Live Chess Classrooms' }

export default async function ClassroomsPage() {
  const user = await requireCoachUser()
  return <ClassroomsView user={user} basePath="/coach/classrooms" />
}
