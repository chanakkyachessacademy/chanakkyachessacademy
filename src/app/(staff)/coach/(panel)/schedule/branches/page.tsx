import { BranchSchedules } from '@/components/academy/branch-schedules'

export default async function CoachBranchSchedules({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  return <BranchSchedules portal="coach" status={(await searchParams).status} />
}
