import { APIError, type Access, type CollectionBeforeValidateHook, type CollectionConfig } from 'payload'
import { relationship } from 'payload/shared'
import { isAdmin, isCoachOrAdmin } from '@/access/attendance'
import { isAdminField } from '@/access/user-access'
import { activeStudentBatchIds } from '@/access/active-student-batches'
import { validateClassroomFen } from '@/lib/chess/fen-utils'
import { DEFAULT_POSITION } from 'chess.js'
import { getPortal } from '@/lib/portal'
import { meetingReady } from '@/lib/classroom-video'

const assignedCoach: Access = ({ req }) => {
  if (isAdmin({ req })) return true
  if (!req.user?.roles.includes('coach')) return false
  return { coach: { equals: req.user.id } }
}

const validateCoachClassroom: CollectionBeforeValidateHook = async ({ data, req, operation, originalDoc }) => {
  const user = req.user
  if (!data) return data
  const coach = user && getPortal(user) === 'coach' ? user : null
  if (coach && operation === 'update' && data.active !== true) return data
  const audience = coach && operation === 'update' ? originalDoc : { ...originalDoc, ...data }
  const { batch, student, students } = audience ?? {}
  if (students != null && (!Array.isArray(students) || students.some((id) => typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id)))) {
    throw new APIError('Choose valid students from your assigned batches.', 400, undefined, true)
  }
  if (students?.length ? batch != null || student != null : !batch) {
    throw new APIError('Choose either one batch or specific students.', 400, undefined, true)
  }
  if (!coach) return data
  if (operation === 'create' && data.coach != null && data.coach !== coach.id) {
    throw new APIError('You can only create a classroom for yourself.', 403, undefined, true)
  }
  if (students?.length) {
    const { docs } = await req.payload.find({
      collection: 'batches', req, overrideAccess: false, pagination: false, depth: 0,
      select: { students: true },
      where: { isActive: { equals: true }, coaches: { equals: coach.id }, students: { in: students } },
    })
    const roster = new Set(docs.flatMap((doc) => doc.students ?? []).map((learner) => typeof learner === 'string' ? learner : learner.id))
    if (!students.every((id: string) => roster.has(id))) {
      throw new APIError('Select students from your assigned active batches.', 403, undefined, true)
    }
    return operation === 'create' ? { ...data, coach: coach.id } : data
  }
  if (typeof batch !== 'string' || (student != null && typeof student !== 'string')) {
    throw new APIError('Choose a batch and student from your roster.', 400, undefined, true)
  }
  const { totalDocs } = await req.payload.count({
    collection: 'batches',
    req,
    overrideAccess: false,
    where: {
      id: { equals: batch },
      isActive: { equals: true },
      coaches: { equals: coach.id },
      ...(student ? { students: { equals: student } } : {}),
    },
  })
  if (!totalDocs) {
    throw new APIError('Choose an active batch and a student from your assigned roster.', 403, undefined, true)
  }
  return operation === 'create' ? { ...data, coach: coach.id } : data
}

export const Classrooms: CollectionConfig = {
  slug: 'classrooms',
  admin: { group: 'Academy & Students', useAsTitle: 'title' },
  hooks: {
    beforeValidate: [validateCoachClassroom],
    beforeChange: [({ data, originalDoc, operation }) => {
      const room = { ...originalDoc, ...data }
      if (operation === 'create' && !room.videoProvider && room.videoUrl) {
        room.videoProvider = data.videoProvider = 'link'
      }
      if (operation === 'create' || data.active === true || data.videoProvider !== undefined || data.videoUrl !== undefined) {
        if ((!room.videoProvider && operation === 'create') || !meetingReady(room)) {
          throw new APIError('A valid video and audio meeting is required.', 400, undefined, true)
        }
      }
      if (data.active && !originalDoc?.active) data.liveSession = crypto.randomUUID()
      else if (originalDoc) data.liveSession = originalDoc.liveSession
      return data
    }],
  },
  access: {
    create: isCoachOrAdmin,
    update: assignedCoach,
    delete: isAdmin,
    read: async ({ req }) => {
      if (isAdmin({ req })) return true
      const role = getPortal(req.user)
      if (!req.user || !role) return false
      const { id } = req.user
      const ids = await activeStudentBatchIds(req)
      const batchAccess = {
        active: { equals: true },
        batch: { in: ids },
        or: [
          { student: { exists: false } },
          { student: { equals: null } },
          ...(role === 'student' ? [{ student: { equals: id } }] : []),
        ],
      }
      if (role === 'coach') return { or: [batchAccess, { coach: { equals: id } }] }
      if (!ids.length) return false
      if (role === 'student') {
        const {docs:batches}=await req.payload.find({collection:'batches',req,overrideAccess:true,depth:0,
          pagination:false,where:{id:{in:ids}},select:{coaches:true}})
        const coaches=batches.flatMap(b=>b.coaches??[]).map(c=>typeof c==='string'?c:c.id)
        return {or:[batchAccess,{active:{equals:true},students:{equals:id},coach:{in:coaches}}]}
      }
      return batchAccess
    },
  },
  fields: [
    { name: 'seriesId', type: 'text', maxLength: 64, admin: { hidden: true }, access: { update: () => false } },
    { name: 'title', type: 'text', required: true, maxLength: 120, access: { update: isAdminField } },
    { name: 'batch', type: 'relationship', relationTo: 'batches', index: true, access: { update: isAdminField } },
    { name: 'coach', type: 'relationship', relationTo: 'users', required: true, index: true, access: { update: isAdminField },
      filterOptions: { roles: { in: ['coach', 'admin'] } } },
    {
      name: 'students', type: 'relationship', relationTo: 'users', hasMany: true, index: true,
      access: { read: ({ req }) => Boolean(req.user?.roles.some((role) => role === 'admin' || role === 'coach')), update: isAdminField },
      filterOptions: { roles: { equals: 'user' } },
      validate: (...[value, options]: Parameters<typeof relationship>) => relationship(value, {
        ...options,
        overrideAccess: getPortal(options.req.user) === 'coach' || options.overrideAccess,
      }),
      admin: { description: 'Select students across batches. Leave Batch and the legacy Student field empty.' },
    },
    {
      name: 'student', type: 'relationship', relationTo: 'users', index: true,
      access: { update: isAdminField },
      filterOptions: { roles: { equals: 'user' } },
      // The coach hook verifies roster membership before validating this restricted Users relationship.
      validate: (...[value, options]: Parameters<typeof relationship>) => relationship(value, {
        ...options,
        overrideAccess: getPortal(options.req.user) === 'coach' || options.overrideAccess,
      }),
      admin: { description: 'Select a student for a private classroom. Leave blank for the full batch.' },
    },
    { name: 'startsAt', type: 'date', required: true, index: true, access: { update: isAdminField },
      admin: { date: { pickerAppearance: 'dayAndTime' } } },
    {
      name:'videoProvider', type:'select',access:{update:({req})=>Boolean(req.user?.roles.includes('admin') || req.context.attachMeeting)},
      options:[{label:'Google Meet',value:'meet'},{label:'Self-hosted Jitsi',value:'jitsi'},{label:'Other meeting link',value:'link'}],
    },
    {
      name: 'videoUrl', type: 'text', maxLength: 1600, access: { update: ({req})=>Boolean(req.user?.roles.includes('admin') || req.context.attachMeeting) },
      validate: (value: unknown) => {
        if (!value) return true
        if (typeof value !== 'string') return 'Enter an HTTPS video meeting link.'
        try {
          const url = new URL(value)
          if (url.protocol === 'https:' && !url.username && !url.password) return true
        } catch { /* invalid URL */ }
        return 'Enter an HTTPS video meeting link.'
      },
    },
    { name: 'liveSession', type: 'text', admin: { hidden: true },
      access: { create: () => false, update: () => false } },
    { name: 'active', type: 'checkbox', defaultValue: false, index: true },
    {
      name: 'fen', type: 'text', required: true, defaultValue: DEFAULT_POSITION, maxLength: 150,
      validate: (value: unknown) => typeof value === 'string' && validateClassroomFen(value) || 'Enter a valid chess position.',
    },
    {
      name: 'arrows', type: 'array', maxRows: 20,
      fields: ['from', 'to'].map((name) => ({
        name, type: 'text', required: true, maxLength: 2,
        validate: (value: unknown) => typeof value === 'string' && /^[a-h][1-8]$/.test(value) || 'Enter a chess square.',
      })),
    },
  ],
}
