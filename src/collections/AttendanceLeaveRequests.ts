import { studentOptions } from '@/access/studentOptions'
import { APIError, type CollectionConfig } from 'payload'
import { assignedSessionAccess, isAdmin } from '@/access/attendance'
import { academyDate } from '@/lib/academy/maintenance'
import { getPortal } from '@/lib/portal'

export const AttendanceLeaveRequests: CollectionConfig = {
  slug: 'attendance-leave-requests',
  admin: {
    group: 'Academy & Students',
    defaultColumns: ['date', 'student', 'batch'],
  },
  indexes: [{ fields: ['student', 'batch', 'date'], unique: true }],
  access: {
    create: ({ req }) => getPortal(req.user) === 'student',
    read: (args) => {
      const { user } = args.req
      if (getPortal(user) === 'student' && user) return { student: { equals: user.id } }
      return assignedSessionAccess(args)
    },
    update: () => false,
    delete: isAdmin,
  },
  fields: [
    { name: 'student', type: 'relationship', relationTo: 'users', filterOptions: studentOptions, required: true, index: true },
    { name: 'batch', type: 'relationship', relationTo: 'batches', required: true, index: true },
    {
      name: 'date', type: 'text', required: true,
      validate: (value: string | null | undefined) => {
        if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Enter a valid leave date.'
        const date = new Date(`${value}T12:00:00Z`)
        if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return 'Enter a valid leave date.'
        return value >= academyDate(new Date()) || 'Choose today or a future date.'
      },
    },
    { name: 'reason', type: 'textarea', required: true, maxLength: 500 },
  ],
  hooks: {
    beforeValidate: [async ({ data, operation, req }) => {
      if (operation !== 'create' || !data) return data
      const { user, payload } = req
      if (!user || getPortal(user) !== 'student') throw new APIError('Sign in as a student to request leave.', 403, undefined, true)
      if (typeof data.batch !== 'string') throw new APIError('Choose an enrolled batch.', 400, undefined, true)
      const batch = await payload.findByID({
        collection: 'batches', id: data.batch, depth: 0, req, user, overrideAccess: false,
        disableErrors: true, select: { name: true },
      })
      if (!batch) throw new APIError('Choose an enrolled batch.', 403, undefined, true)
      const reason = typeof data.reason === 'string' ? data.reason.trim() : ''
      if (!reason) throw new APIError('Enter a reason for your absence.', 400, undefined, true)
      return { ...data, student: user.id, reason }
    }],
    afterChange: [async ({ doc, operation, req }) => {
      if (operation !== 'create') return
      const id = typeof doc.batch === 'string' ? doc.batch : doc.batch.id
      // The request already checked enrollment. Read staff assignments for internal delivery.
      const batch = await req.payload.findByID({
        collection: 'batches', id, depth: 0, req, overrideAccess: true,
        select: { coaches: true, name: true },
      })
      const coaches = new Set((batch.coaches ?? []).map((coach) => typeof coach === 'string' ? coach : coach.id))
      for (const coach of coaches) {
        await req.payload.create({
          collection: 'notifications', req, overrideAccess: true,
          data: {
            user: coach, type: 'attendance', link: '/coach/attendance#leave-requests',
            message: `A student requested leave for ${batch.name} on ${doc.date}.`,
          },
        })
      }
    }],
  },
}
