import type { CollectionConfig } from 'payload'
import { slugField } from 'payload'
import { isAdmin } from '@/access/user-access'
import { isCoachOrAdmin } from '@/access/attendance'

export const Courses: CollectionConfig = {
  slug: 'courses',
  admin: {
    group: 'Chess & Learning',
    useAsTitle: 'title',
    defaultColumns: ['title', 'level', 'isPremium', 'estimatedHours'],
  },
  access: {
    read: ({ req }) => isAdmin({ req }) || { isPublished: { equals: true } },
    create: isCoachOrAdmin,
    update: isCoachOrAdmin,
    delete: isAdmin,
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField({ fieldToUse: 'title' }),
    { name: 'description', type: 'richText' },
    { name: 'thumbnail', type: 'upload', relationTo: 'media' },
    {
      name: 'level',
      type: 'select',
      required: true,
      defaultValue: 'beginner',
      options: [
        { label: 'Beginner', value: 'beginner' },
        { label: 'Intermediate', value: 'intermediate' },
        { label: 'Advanced', value: 'advanced' },
      ],
    },
    { name: 'isPremium', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    { name: 'estimatedHours', type: 'number', label: 'Estimated Hours to Complete' },
    {
      name: 'prerequisites',
      type: 'relationship',
      relationTo: 'courses',
      hasMany: true,
      label: 'Prerequisite Courses',
    },
    {
      name: 'modules',
      type: 'array',
      label: 'Course Modules',
      fields: [
        { name: 'moduleTitle', type: 'text', required: true },
        { name: 'moduleDescription', type: 'textarea' },
        { name: 'lessons', type: 'relationship', relationTo: 'video-classes', hasMany: true },
      ],
    },
    { name: 'isPublished', type: 'checkbox', defaultValue: true, index: true, admin: { position: 'sidebar' } },
    {
      name: 'order',
      type: 'number',
      defaultValue: 0,
      index: true,
      label: 'Display Order',
      admin: { description: 'Lower numbers appear first' },
    },
  ],
  timestamps: true,
}
