import { StaffAiTools } from '@/components/academy/staff-ai-tools'
import { requireCoachUser } from '../require-coach-user'
import { reportStudents } from '@/lib/academy/report-students'

export default async function CoachAiTools() {
  const user = await requireCoachUser()
  return <StaffAiTools title="Coaching AI Tools" students={await reportStudents(user)} />
}
