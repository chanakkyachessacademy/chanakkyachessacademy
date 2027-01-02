import { APIError, type CollectionConfig } from 'payload'
import { isClockTime, weeklyConflict } from '@/lib/academy/schedule'
import { isAdmin, isCoachOrAdmin } from '@/access/attendance'

export const CoachAvailability: CollectionConfig = {
  slug: 'coach-availability',
  admin: {
    group: 'Academy & Students',
    useAsTitle: 'coach',
    defaultColumns: ['coach', 'scheduleDays', 'startTime', 'endTime', 'slotDurationMins', 'isActive'],
    description: 'Weekly recurring available time slots for each coach.',
  },
  access: {
    create: isCoachOrAdmin,
    read: () => true, // Public — needed to show available slots on booking page
    update: ({ req: { user } }) => user?.roles.includes('admin') || (user?.roles.includes('coach') ? { coach: { equals: user.id } } : false),
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [async ({ data, originalDoc, req }) => {
      if (req.user?.roles.includes('coach') && !req.user.roles.includes('admin')) {
        if (data.coach && data.coach !== req.user.id) throw new APIError('Choose your own calendar.', 403)
        data.coach = req.user.id
      }
      const row = { ...originalDoc, ...data }
      if (!row.isActive) return data
      if (!isClockTime(row.startTime) || !isClockTime(row.endTime) || row.startTime >= row.endTime)
        throw new APIError('Choose a finish time after the start time.', 400)
      if (await weeklyConflict(req.payload, {
        days: row.scheduleDays, start: row.startTime, end: row.endTime, coaches: [row.coach],
      }, req)) throw new APIError('This time overlaps a batch class.', 409)
      return data
    }],
  },
  fields: [
    {
      name: 'coach',
      type: 'relationship',
      relationTo: 'users',
      filterOptions: { roles: { equals: 'coach' } },
      required: true,
      admin: {
        description: 'The coach whose availability this record represents.',
      },
    },
    {
      name: 'scheduleDays',
      type: 'select',
      hasMany: true,
      required: true,
      label: 'Available Days',
      defaultValue: ['saturday', 'sunday'],
      options: [
        { label: 'Monday', value: 'monday' },
        { label: 'Tuesday', value: 'tuesday' },
        { label: 'Wednesday', value: 'wednesday' },
        { label: 'Thursday', value: 'thursday' },
        { label: 'Friday', value: 'friday' },
        { label: 'Saturday', value: 'saturday' },
        { label: 'Sunday', value: 'sunday' },
      ],
    },
    {
      name: 'startTime',
      type: 'text',
      required: true,
      label: 'Start Time (IST)',
      defaultValue: '10:00',
      admin: {
        placeholder: '10:00',
        description: '24-hour format in IST, e.g. 10:00 or 14:30',
      },
    },
    {
      name: 'endTime',
      type: 'text',
      required: true,
      label: 'End Time (IST)',
      defaultValue: '13:00',
      admin: {
        placeholder: '13:00',
        description: '24-hour format in IST',
      },
    },
    {
      name: 'slotDurationMins',
      type: 'number',
      label: 'Slot Duration (mins)',
      defaultValue: 60,
      admin: {
        description: 'How long each bookable slot is (30, 45, or 60 minutes).',
      },
    },
    {
      name: 'bufferMins',
      type: 'number',
      label: 'Buffer Between Sessions (mins)',
      defaultValue: 15,
      admin: {
        description: 'Break time between consecutive sessions.',
      },
    },
    {
      name: 'isActive',
      type: 'checkbox',
      label: 'Currently Accepting Bookings',
      defaultValue: true,
      admin: {
        position: 'sidebar',
        description: 'Uncheck to temporarily pause new bookings.',
      },
    },
  ],
  timestamps: true,
}
