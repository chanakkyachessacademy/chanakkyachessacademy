import type { CollectionConfig } from 'payload'
import { isAdmin, isCoachOrAdmin } from '@/access/attendance'

export const Branches: CollectionConfig = {
  slug: 'branches',
  admin: { group: 'Academy & Students', useAsTitle: 'name' },
  access: { create: isAdmin, read: isCoachOrAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'name', type: 'text', unique: true, required: true, maxLength: 120 },
    { name: 'location', type: 'text', maxLength: 240 },
    { name: 'managers', type: 'relationship', relationTo: 'users', hasMany: true, index: true, maxDepth: 0,
      access: { read: ({ req }) => Boolean(req.user?.roles.includes('admin')) } },
  ],
}
