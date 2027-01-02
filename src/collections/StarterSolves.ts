import { studentOptions } from '@/access/studentOptions'
import type { CollectionConfig } from 'payload'
export const StarterSolves: CollectionConfig = {
  slug: 'starter-solves',
  admin: { hidden: true },
  access: {
    create: () => false,
    update: () => false,
    delete: () => false,
    read: ({ req: { user } }) => (user ? { student: { equals: user.id } } : false),
  },
  fields: [
    { name: 'student', type: 'relationship', relationTo: 'users', filterOptions: studentOptions, required: true, index: true },
    { name: 'exercise', type: 'text', required: true },
  ],
}
