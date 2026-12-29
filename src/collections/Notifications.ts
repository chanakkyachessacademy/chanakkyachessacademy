import type { CollectionConfig, Access } from 'payload'
import { isAdmin } from '@/access/user-access'

const adminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.roles?.includes('admin')) return true
  return { user: { equals: user.id } }
}

export const Notifications: CollectionConfig = {
  slug: 'notifications',
  admin: {
    group: 'Communications & Logs',
    defaultColumns: ['user', 'type', 'message', 'isRead', 'createdAt'],
  },
  access: {
    read: adminOrSelf,
    create: isAdmin,
    update: adminOrSelf,
    delete: isAdmin,
  },
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', required: true, index: true },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: [
        { label: 'Attendance Reminder', value: 'attendance' },
        { label: 'Game Review Ready', value: 'game-review' },
        { label: 'Tournament Update', value: 'tournament' },
        { label: 'Puzzle Streak', value: 'puzzle' },
        { label: 'Payment', value: 'payment' },
        { label: 'Course Update', value: 'course' },
        { label: 'Achievement', value: 'achievement' },
        { label: 'General', value: 'general' },
      ],
    },
    { name: 'message', type: 'text', required: true },
    { name: 'link', type: 'text', label: 'Action URL (Optional)' },
    { name: 'isRead', type: 'checkbox', defaultValue: false, index: true },
  ],
  timestamps: true,
}
