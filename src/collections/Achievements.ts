import { revalidatePath } from 'next/cache'
import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access/user-access'

function refreshAchievements() {
  revalidatePath('/')
  revalidatePath('/achievements')
}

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

  hooks: {
    afterChange: [
      ({ context }) => {
        if (!context.disableRevalidate) refreshAchievements()
      },
    ],
    afterDelete: [
      ({ context }) => {
        if (!context.disableRevalidate) refreshAchievements()
      },
    ],
  },
  fields: [
    { name: 'academyPhoto', type: 'number', index: true, admin: { hidden: true } },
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
