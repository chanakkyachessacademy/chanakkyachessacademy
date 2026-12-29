import { requireCoachUser } from '../../require-coach-user'
import { ClassroomView } from '@/components/classrooms/classroom-view'
import { ClassroomStatusForm } from '@/components/classrooms/classroom-status-form'
import { attachMeeting, setClassroomActive } from '../actions'
import { jitsiReady } from '@/lib/classroom-video'
import { MeetingForm } from './meeting-form'

export default async function ClassroomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireCoachUser()
  return (
    <ClassroomView id={id} user={user} basePath="/coach/classrooms"
      coachControls={(active, missing) => missing ? (
        <div className="space-y-4">
          <MeetingForm save={attachMeeting.bind(null,id)} jitsi={jitsiReady()} />
          {active && <ClassroomStatusForm active update={setClassroomActive.bind(null,id,false)} />}
        </div>
      ) : (
        <ClassroomStatusForm key={String(active)} active={active} update={setClassroomActive.bind(null, id, !active)} />
      )} />
  )
}
