import type { CollectionConfig, Access } from 'payload'
import { isAdmin, isAdminField } from '@/access/user-access'
import { coachRoster } from '@/access/coach-roster'
import { getPortal } from '@/lib/portal'

const adminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false
  const portal = getPortal(user)
  if (portal === 'admin') return true
  return portal === 'student' ? { user: { equals: user.id } } : false
}

export const Progress: CollectionConfig = {
  slug: 'progress',
  admin: {
    group: 'Academy & Students',
    defaultColumns: ['user', 'videoClass', 'course', 'watchPercent', 'completedAt'],
  },
  access: {
    read: async (args) => getPortal(args.req.user) === 'coach'
      ? { user: { in: await coachRoster(args.req) } }
      : adminOrSelf(args),
    create: ({ req }) => getPortal(req.user) === 'student' || getPortal(req.user) === 'admin',
    update: adminOrSelf,
    delete: isAdmin,
  },
  hooks: {
    beforeValidate: [({ data, operation, req }) => {
      if (data && operation === 'create' && getPortal(req.user) === 'student') return { ...data, user: req.user?.id }
      return data
    }],
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', required: true, index: true, access: { update: isAdminField } },
    { name: 'videoClass', type: 'relationship', relationTo: 'video-classes', index: true },
    { name: 'course', type: 'relationship', relationTo: 'courses', index: true },
    {
      name: 'watchPercent',
      type: 'number',
      min: 0,
      max: 100,
      defaultValue: 0,
      label: 'Watch Completion %',
    },
    { name: 'completedAt', type: 'date' },
    { name: 'notes', type: 'textarea', label: 'Student Personal Notes' },
  ],
  timestamps: true,
}
