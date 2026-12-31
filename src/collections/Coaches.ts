import type { CollectionConfig } from 'payload'
import { revalidatePath } from 'next/cache'
import { isAdmin } from '../access/user-access'

function refreshTeam() {
  revalidatePath('/')
  revalidatePath('/coaches')
}

export const Coaches: CollectionConfig = {
  slug: 'coaches',
  labels: { singular: 'Coach', plural: 'Coaches' },
  defaultSort: 'displayOrder',
  admin: {
    group: 'Content & Media',
    useAsTitle: 'name',
    defaultColumns: ['portrait', 'name', 'position', 'displayOrder', 'isPublished'],
  },
  access: {
    read: ({ req }) => isAdmin({ req }) || { isPublished: { equals: true } },
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  hooks: {
    afterChange: [
      ({ context }) => {
        if (!context.disableRevalidate) refreshTeam()
      },
    ],
    afterDelete: [
      ({ context }) => {
        if (!context.disableRevalidate) refreshTeam()
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'position', type: 'text', required: true, label: 'Role and branch' },
    { name: 'bio', type: 'textarea', required: true, label: 'Qualifications and experience' },
    {
      name: 'portrait',
      type: 'upload',
      relationTo: 'media',
      required: true,
      filterOptions: { mimeType: { like: 'image/' } },
      admin: { description: 'Choose or upload a coach photo. A 4:5 portrait works best.' },
    },
    { name: 'displayOrder', type: 'number', required: true, defaultValue: 100, min: 0 },
    { name: 'isPublished', type: 'checkbox', label: 'Publish on website', defaultValue: true },
  ],
}
