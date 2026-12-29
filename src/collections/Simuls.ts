import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access/attendance'

export const Simuls: CollectionConfig = {
  slug: 'simuls',
  admin: { group: 'Chess & Learning', useAsTitle: 'title' },
  access: {
    read: ({ req }) => req.user ? { host: { equals: req.user.id } } : false,
    create: () => false,
    update: () => false,
    delete: isAdmin,
  },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 100 },
    { name: 'host', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'hostName', type: 'text', required: true, maxLength: 120 },
    { name: 'minutes', type: 'number', required: true, min: 0, max: 30 },
    { name: 'boards', type: 'json', required: true },
  ],
}
