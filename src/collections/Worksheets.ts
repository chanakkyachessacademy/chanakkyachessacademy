import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access/attendance'

export const Worksheets: CollectionConfig = {
  slug: 'worksheets',
  admin: { group: 'Chess & Learning', useAsTitle: 'title' },
  access: {
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
    read: ({ req }) => isAdmin({ req }) || (req.user ? { students: { in: [req.user.id] } } : false),
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'students',
      type: 'relationship',
      relationTo: 'users',
      hasMany: true,
      required: true,
      access: { read: ({ req }) => Boolean(req.user?.roles.includes('admin')) },
    },
    {
      name: 'pdf',
      type: 'textarea',
      required: true,
      admin: { components: { Field: '/components/WorksheetField#WorksheetField' } },
      validate: (value) =>
        (typeof value === 'string' &&
          value.length <= 2800000 &&
          value.startsWith('JVBERi0') &&
          /^[A-Za-z0-9+/]+=*$/.test(value)) ||
        'Choose a PDF up to 2 MB.',
    },
  ],
}
