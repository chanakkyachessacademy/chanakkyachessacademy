import { studentOptions } from '@/access/studentOptions'
import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access/attendance'

export const AcademyFeeSchedules: CollectionConfig = {
  slug: 'academy-fee-schedules',
  admin: { group: 'Academy Admin', useAsTitle: 'title' },
  access: { read: isAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 100 },
    { name: 'student', type: 'relationship', relationTo: 'users', filterOptions: studentOptions, required: true, index: true },
    { name: 'amount', type: 'number', required: true, min: 1, max: 1_000_000 },
    { name: 'currency', type: 'select', required: true, defaultValue: 'INR', options: ['INR', 'USD'] },
    { name: 'startsIn', type: 'text', required: true, validate: (value: unknown) =>
      typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) || 'Enter a month as YYYY-MM.' },
    { name: 'dueDay', type: 'number', required: true, min: 1, max: 28, validate: (value: unknown) =>
      typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 28 || 'Enter a day from 1 through 28.' },
    { name: 'active', type: 'checkbox', defaultValue: true, index: true },
  ],
}
