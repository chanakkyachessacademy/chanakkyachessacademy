import type { CollectionConfig, Access } from 'payload'
import { isAdmin } from '@/access/user-access'
import { authenticated } from '@/access/authenticated'

const adminCoachOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.roles?.includes('admin') || user.roles?.includes('coach')) return true
  return { user: { equals: user.id } }
}

export const PuzzleAttempts: CollectionConfig = {
  slug: 'puzzle-attempts',
  admin: {
    group: 'Chess & Learning',
    defaultColumns: ['user', 'puzzle', 'solved', 'timeMs', 'ratingAfter', 'createdAt'],
  },
  access: {
    read: adminCoachOrSelf,
    create: authenticated,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', required: true, index: true },
    {
      name: 'puzzle',
      type: 'relationship',
      relationTo: 'daily-puzzles',
      required: true,
      index: true,
    },
    { name: 'solved', type: 'checkbox', defaultValue: false },
    { name: 'timeMs', type: 'number', label: 'Time Taken (ms)' },
    { name: 'movesPlayed', type: 'textarea', label: 'Moves Played (JSON array)' },
    { name: 'ratingBefore', type: 'number', label: 'User Rating Before Attempt' },
    { name: 'ratingAfter', type: 'number', label: 'User Rating After Attempt' },
    { name: 'ratingChange', type: 'number', label: 'Rating Change (±)' },
  ],
  timestamps: true,
}
