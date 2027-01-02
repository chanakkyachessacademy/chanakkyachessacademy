import { studentOptions } from '@/access/studentOptions'
import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access/attendance'
import { isAdminField } from '@/access/user-access'
import { getPortal } from '@/lib/portal'

export const AcademyFees: CollectionConfig = {
  slug: 'academy-fees',
  admin: {
    group: 'Academy Admin',
    useAsTitle: 'title',
    defaultColumns: ['title', 'student', 'amount', 'currency', 'dueOn', 'status'],
  },
  access: {
    read: ({ req }) => isAdmin({ req }) || (req.user && getPortal(req.user) === 'student' ? { student: { equals: req.user.id } } : false),
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'manualPaymentMethod', type: 'select', options: ['Cash', 'UPI', 'Bank transfer', 'Other'],
      admin: { readOnly: true }, access: { create: () => false, update: () => false },
    },
    {
      name: 'manualPaymentRecordedAt', type: 'date',
      admin: { readOnly: true }, access: { create: () => false, update: () => false },
    },
    { name: 'settledOrder', type: 'text', admin: { hidden: true },
      access: { read: isAdminField, create: () => false, update: () => false } },
    { name: 'title', type: 'text', required: true, maxLength: 120 },
    { name: 'student', type: 'relationship', relationTo: 'users', filterOptions: studentOptions, required: true, index: true },
    {
      type: 'row',
      fields: [
        {
          name: 'amount',
          type: 'number',
          required: true,
          min: 0.01,
          max: 1_000_000,
          validate: (value: unknown) => typeof value === 'number' && Number.isFinite(value) &&
            value >= 0.01 && value <= 1_000_000 && Math.abs(value * 100 - Math.round(value * 100)) < 1e-7
            || 'Enter an amount from 0.01 to 1,000,000 with at most two decimal places.',
        },
        { name: 'currency', type: 'select', options: ['INR', 'USD'], defaultValue: 'INR', required: true },
      ],
    },
    {
      name: 'dueOn',
      type: 'text',
      required: true,
      index: true,
      admin: { description: 'Calendar date in India Standard Time, stored as YYYY-MM-DD.' },
      validate: (value: unknown) => {
        if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
          const date = new Date(`${value}T00:00:00Z`)
          if (!Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)) return true
        }
        return 'Enter a valid due date in YYYY-MM-DD format.'
      },
    },
    {
      name: 'status', type: 'select', required: true, defaultValue: 'outstanding', index: true,
      options: ['outstanding', 'paid', 'waived'],
    },
  ],
}
