import type { CollectionConfig } from 'payload'
import { academyDate } from '@/lib/academy/calendar'
import { validateCoachAttendance, assignedSessionAccess, isCoachOrAdmin, isAdmin } from '@/access/attendance'

export const AttendanceSessions: CollectionConfig = {
  slug: 'attendance-sessions',
  indexes: [{ fields: ['batch', 'sessionDate'], unique: true }],
  admin: {
    group: 'Academy & Students',
    useAsTitle: 'topic',
    defaultColumns: ['sessionDate', 'batch', 'coach', 'topic'],
  },
  access: {
    create: isCoachOrAdmin,
    read: assignedSessionAccess,
    update: assignedSessionAccess,
    delete: isAdmin,
  },
  hooks: {
    beforeValidate: [validateCoachAttendance, ({ data }) => {
      if (typeof data?.sessionDate !== 'string') return data
      const date = new Date(data.sessionDate)
      return Number.isFinite(date.getTime())
        ? { ...data, sessionDate: new Date(academyDate(date)).toISOString() }
        : data
    }],
  },
  fields: [
    {
      name: 'sessionDate',
      type: 'date',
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
      name: 'batch',
      type: 'relationship',
      relationTo: 'batches',
      required: true,
    },
    {
      name: 'coach',
      type: 'relationship',
      relationTo: 'users',
      filterOptions: { roles: { in: ['coach', 'admin'] } },
      defaultValue: ({ user }) => user?.id,
    },
    {
      name: 'topic',
      type: 'text',
      label: 'Session Topic',
      admin: {
        placeholder: 'Sicilian Defense - Dragon Variation',
      },
    },
    {
      name: 'notes',
      type: 'textarea',
      label: 'Coach Session Notes',
    },
  ],
  timestamps: true,
}
