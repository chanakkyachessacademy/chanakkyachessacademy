import { studentOptions } from '@/access/studentOptions'
import { APIError, type CollectionConfig } from 'payload'
import { isAdmin } from '../access/user-access'
import { getPortal } from '../lib/portal'

export const Certificates: CollectionConfig = {
  slug: 'certificates',
  admin: {
    group: 'Academy',
    useAsTitle: 'event',
    defaultColumns: ['recipient', 'event', 'result', 'eventDate'],
  },
  access: {
    create: isAdmin,
    delete: isAdmin,
    update: () => false,
    read: ({ req: { user } }) => {
      if (!user) return false
      if (getPortal(user) === 'admin') return true
      return getPortal(user) === 'student' ? { student: { equals: user.id } } : false
    },
  },
  hooks: {
    beforeValidate: [
      async ({ req, data, operation }) => {
        if (operation !== 'create' || !data) return data
        const student = await req.payload.findByID({
          collection: 'users',
          id: data.student,
          req,
          user: req.user,
          overrideAccess: false,
          depth: 0,
        })
        if (getPortal(student) !== 'student' || !student.name?.trim())
          throw new APIError('Choose a student with a name.', 400)
        data.recipient = student.name.trim()
        const date = String(data.eventDate)
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          !Number.isFinite(Date.parse(date)) ||
          new Date(date).toISOString().slice(0, 10) !== date ||
          date > new Date(Date.now() + 19800000).toISOString().slice(0, 10)
        )
          throw new APIError('Enter a valid event date up to today.', 400)
        for (const field of ['event', 'result']) {
          if (typeof data[field] !== 'string' || !data[field].trim())
            throw new APIError('Enter the event and result.', 400)
          data[field] = data[field].trim().replace(/\s+/g, ' ')
        }
        data.awardKey = JSON.stringify([
          student.id,
          date,
          data.event.toLowerCase(),
          data.result.toLowerCase(),
        ])
        return data
      },
    ],
  },
  fields: [
    { name: 'student', type: 'relationship', relationTo: 'users', filterOptions: studentOptions, required: true, index: true },
    { name: 'recipient', type: 'text', required: true, admin: { readOnly: true } },
    { name: 'event', type: 'text', required: true, maxLength: 100 },
    { name: 'result', type: 'text', required: true, maxLength: 70 },
    { name: 'eventDate', label: 'Event date (YYYY-MM-DD)', type: 'text', required: true },
    { name: 'awardKey', type: 'text', unique: true, hidden: true },
  ],
}
