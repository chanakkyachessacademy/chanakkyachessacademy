import { PuzzleDesk } from '@/components/homework/puzzle-desk'
import { requirePortalUser } from '@/lib/auth/portal-access'

export const metadata = { title: 'Puzzle Library' }
export default async function StaffLibrary() {
  const user = await requirePortalUser('admin')
  return (
    <div className="mx-auto max-w-5xl px-3 py-5 sm:px-6">
      <PuzzleDesk user={user.id} coach={false} />
    </div>
  )
}
