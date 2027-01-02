import type { UIFieldServerComponent } from 'payload'
import { GroupRecipients } from './GroupRecipients'

export const WorksheetGroups: UIFieldServerComponent = async ({ req, payload }) => {
  if (!req.user?.roles.includes('admin')) return null
  const { docs } = await payload.find({
    collection: 'users',
    where: { roles: { equals: 'user' } },
    req,
    user: req.user,
    overrideAccess: false,
    depth: 0,
    pagination: false,
    select: { trainingGroup: true, worksheetApproved: true },
  })
  const groups = new Map<string, Set<string>>()
  for (const student of docs) {
    for (const name of student.trainingGroup ?? []) {
      if (!groups.has(name)) groups.set(name, new Set())
      groups.get(name)?.add(student.id)
    }
  }
  return (
    <GroupRecipients
      approvedIds={docs.filter((student) => student.worksheetApproved).map((student) => student.id)}
      groups={Array.from(groups, ([name, ids]) => ({
        name,
        ids: Array.from(ids),
      })).sort((a, b) => a.name.localeCompare(b.name))}
    />
  )
}
