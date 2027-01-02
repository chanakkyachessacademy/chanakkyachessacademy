import type { User } from '@/payload-types'
import type { Where } from 'payload'

// Only use with the authenticated user loaded from the database.
export function worksheetScope(user: User | null): Where | null {
  if (user?.roles.some((role) => role === 'admin' || role === 'coach')) return {}
  if (!user?.roles.includes('user') || user.worksheetApproved !== true) return null
  return { students: { in: [user.id] } }
}
