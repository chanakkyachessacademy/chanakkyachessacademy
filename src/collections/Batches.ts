import { studentOptions } from '@/access/studentOptions'
import type { CollectionConfig, Where } from 'payload'
import { APIError } from 'payload'
import { isClockTime, weeklyConflict } from '@/lib/academy/schedule'
import type { FieldAccess } from 'payload'
import { isCoachOrAdmin, isAdmin } from '@/access/attendance'
import { coachManagedBranches } from '@/access/managed-branches'

const staffOnly: FieldAccess = ({ req }) => Boolean(isCoachOrAdmin({ req }))
const adminOnly: FieldAccess = ({ req }) => Boolean(isAdmin({ req }))

const scheduleAccess: FieldAccess = async ({ req, doc }) => {
  if (isAdmin({ req })) return true
  if (!req.user?.roles.includes('coach')) return false
  const branch = typeof doc?.branch === 'string' ? doc.branch : doc?.branch?.id
  return Boolean(branch && (await coachManagedBranches(req)).some(({ id }) => id === branch))
}

export const Batches: CollectionConfig = {
  slug: 'batches',
  admin: {
    group: 'Academy & Students',
    useAsTitle: 'name',
    defaultColumns: ['name', 'level', 'timing', 'isActive'],
  },
  hooks: { beforeChange: [async ({ data, originalDoc, req }) => {
    const batch = { ...originalDoc, ...data }
    if (!batch.isActive || !batch.startsAtLocal && !batch.endsAtLocal) return data
    if (!isClockTime(batch.startsAtLocal) || !isClockTime(batch.endsAtLocal) || batch.startsAtLocal >= batch.endsAtLocal) {
      throw new APIError('Enter a same-day start and end time in HH:MM format.', 400, undefined, true)
    }
    const coaches: string[] = (batch.coaches ?? []).map((coach: string | { id: string }) => typeof coach === 'string' ? coach : coach.id)
    if (coaches.length && await weeklyConflict(req.payload, {
      days: batch.scheduleDays ?? [], start: batch.startsAtLocal, end: batch.endsAtLocal, coaches, batchId: originalDoc?.id,
    }, req)) throw new APIError('A coach is already assigned to an overlapping batch.', 409, undefined, true)
    return data
  }] },
  access: {
    create: isAdmin,
    read: ({ req }): boolean | Where => {
      if (req.user?.roles.includes('admin')) return true
      if (req.user?.roles.includes('coach')) return { coaches: { equals: req.user.id } }
      if (!req.user) return false
      return { students: { equals: req.user.id }, isActive: { equals: true } }
    },
    update: async ({ req }): Promise<boolean | Where> => {
      const { user } = req
      if (user?.roles.includes('admin')) return true
      if (!user?.roles.includes('coach')) return false
      if (req.context.manageBranchSchedule) {
        const branches = await coachManagedBranches(req)
        return { branch: { in: branches.map(({ id }) => id) }, isActive: { equals: true } }
      }
      return { coaches: { equals: user.id } }
    },
    delete: isAdmin,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      label: 'Batch Name',
      admin: {
        placeholder: 'Weekend Morning Advanced',
      },
    },
    {
      name: 'branch',
      type: 'relationship',
      relationTo: 'branches',
      index: true,
      access: { update: adminOnly },
    },
    {
      name: 'level',
      type: 'select',
      required: true,
      defaultValue: 'intermediate',
      options: [
        { label: 'Beginner', value: 'beginner' },
        { label: 'Intermediate', value: 'intermediate' },
        { label: 'Advanced', value: 'advanced' },
      ],
    },
    {
      name: 'scheduleDays',
      type: 'select',
      hasMany: true,
      access: { update: scheduleAccess },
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
      name: 'timing',
      type: 'text',
      label: 'Class Timing',
      access: { update: scheduleAccess },
      defaultValue: '10:00 AM - 11:30 AM',
    },
    { name: 'startsAtLocal', type: 'text', maxLength: 5, label: 'Start (IST, HH:MM)', access: { update: scheduleAccess } },
    { name: 'endsAtLocal', type: 'text', maxLength: 5, label: 'End (IST, HH:MM)', access: { update: scheduleAccess } },
    {
      name: 'coaches',
      access: { read: staffOnly, update: adminOnly },
      type: 'relationship',
      relationTo: 'users',
      filterOptions: { roles: { equals: 'coach' } },
      hasMany: true,
      label: 'Assigned Coaches',
    },
    {
      name: 'students',
      access: { read: staffOnly, update: adminOnly },
      type: 'relationship',
      relationTo: 'users',
      filterOptions: studentOptions,
      hasMany: true,
      label: 'Enrolled Students',
    },
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: true,
      label: 'Active Batch',
      admin: {
        position: 'sidebar',
      },
    },
  ],
  timestamps: true,
}
