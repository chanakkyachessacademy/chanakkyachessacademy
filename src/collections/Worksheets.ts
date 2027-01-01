import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access/attendance'

export const Worksheets: CollectionConfig = {
  slug: 'worksheets',
  labels: { singular: 'PDF material', plural: 'PDF materials' },
  admin: { group: 'Chess & Learning', useAsTitle: 'title' },
  access: {
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
    read: ({ req }) =>
      isAdmin({ req }) ||
      (req.user?.worksheetApproved === true ? { students: { in: [req.user.id] } } : false),
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'groupPicker',
      type: 'ui',
      admin: { components: { Field: '/components/WorksheetGroups#WorksheetGroups' } },
    },
    {
      name: 'students',
      label: 'Recipients',
      filterOptions: { roles: { equals: 'user' } },
      admin: {
        description:
          'Add individual students or remove names here. Only approved recipients can open this PDF.',
      },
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
          value.length <= 2666668 &&
          Buffer.byteLength(value, 'base64') <= 2000000 &&
          value.startsWith('JVBERi0') &&
          /^[A-Za-z0-9+/]+=*$/.test(value)) ||
        'Choose a PDF up to 2 MB.',
    },
  ],
}
