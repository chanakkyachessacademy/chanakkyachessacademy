import { studentOptions } from '@/access/studentOptions'
import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access/attendance'

export const GuardianReports: CollectionConfig = {
  slug: 'guardian-reports',
  admin: { group: 'Academy & Students', useAsTitle: 'month' },
  access: { read: isAdmin, create: () => false, update: () => false, delete: isAdmin },
  fields: [
    { name: 'student', type: 'relationship', relationTo: 'users', filterOptions: studentOptions, required: true, index: true },
    { name: 'month', type: 'text', required: true },
    { name: 'classesAttended', type: 'number', required: true, min: 0 },
    { name: 'puzzlesSolved', type: 'number', required: true, min: 0 },
    { name: 'quizzesCompleted', type: 'number', required: true, min: 0 },
    { name: 'puzzleRating', type: 'number' },
  ],
  indexes: [{ fields: ['student', 'month'], unique: true }],
}
