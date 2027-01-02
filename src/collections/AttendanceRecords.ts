import { studentOptions } from '@/access/studentOptions'
import type { CollectionConfig } from 'payload'
import { validateCoachAttendance, assignedRecordAccess, isCoachOrAdmin, isAdmin, ownAttendanceOnly } from '@/access/attendance'

export const AttendanceRecords: CollectionConfig = {
  slug: 'attendance-records',
  indexes: [{ fields: ['session', 'student'], unique: true }],
  admin: {
    group: 'Academy & Students',
    useAsTitle: 'status',
    defaultColumns: ['session', 'student', 'status', 'createdAt'],
  },
  access: {
    create: isCoachOrAdmin,
    read: ownAttendanceOnly,
    update: assignedRecordAccess,
    delete: isAdmin,
  },
  hooks: { beforeValidate: [validateCoachAttendance] },
  fields: [
    {
      name: 'session',
      type: 'relationship',
      relationTo: 'attendance-sessions',
      required: true,
      index: true,
    },
    {
      name: 'student',
      type: 'relationship',
      relationTo: 'users',
      filterOptions: studentOptions,
      required: true,
      index: true,
    },
    {
      name: 'batch',
      type: 'relationship',
      relationTo: 'batches',
      index: true,
    },
    {
      name: 'sessionDate',
      type: 'date',
      index: true,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'present',
      options: [
        { label: 'Present', value: 'present' },
        { label: 'Absent', value: 'absent' },
        { label: 'Late', value: 'late' },
        { label: 'Excused', value: 'excused' },
      ],
    },
    {
      name: 'remarks',
      type: 'text',
      label: 'Student Remarks / Reason',
    },
  ],
  timestamps: true,
}
