import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access/user-access'

export const Achievements: CollectionConfig = {
  slug: 'achievements',

  admin: {
    group: 'Content & Media',
    useAsTitle: 'title',
    defaultColumns: ['title', 'studentName', 'category', 'date', 'isPublished'],
  },

  access: {
    read: ({ req }) => isAdmin({ req }) || { isPublished: { equals: true } },
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },

  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Achievement Title',
      required: true,
      admin: {
        placeholder: 'State Championship Winner – 2024',
      },
    },
    {
      name: 'studentName',
      type: 'text',
      label: 'Student Name',
      required: true,
      admin: {
        placeholder: 'Arjun Kumar',
      },
    },
    {
      name: 'milestone',
      type: 'text',
      label: 'Milestone badge',
    },
    { name: 'category', type: 'relationship', relationTo: 'categories' },
    {
      name: 'description',
      type: 'textarea',
      label: 'Achievement Details',
      required: true,
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      label: 'Achievement Image',
      required: true,
    },
    {
      name: 'date',
      type: 'date',
      label: 'Achievement Date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: {
        date: {
          pickerAppearance: 'dayOnly',
          displayFormat: 'd MMM yyyy',
        },
      },
    },
    {
      name: 'isPublished',
      type: 'checkbox',
      label: 'Publish on Website',
      defaultValue: true,
      admin: {
        position: 'sidebar',
      },
    },
  ],
}
