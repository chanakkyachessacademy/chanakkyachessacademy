import { studentOptions } from '@/access/studentOptions'
import { APIError, type CollectionConfig } from 'payload'
import { isAdmin } from '@/access/user-access'
import { coachRoster } from '@/access/coach-roster'
import { getPortal } from '@/lib/portal'
import { getVideoAccess } from '@/lib/video-access'

export const CourseEnrolments: CollectionConfig = {
  slug: 'course-enrolments',
  admin: { group: 'Academy & Students', defaultColumns: ['student', 'course', 'createdAt'] },
  indexes: [{ fields: ['student', 'course'], unique: true }],
  access: {
    create: ({ req }) => getPortal(req.user) === 'student',
    read: async ({ req }) => {
      const role = getPortal(req.user)
      if (role === 'admin') return true
      if (role === 'coach') return { student: { in: await coachRoster(req) } }
      return role === 'student' && req.user ? { student: { equals: req.user.id } } : false
    },
    update: () => false,
    delete: isAdmin,
  },
  hooks: {
    beforeValidate: [async ({ req, data }) => {
      if (!req.user || getPortal(req.user) !== 'student') throw new APIError('Student account required.', 403)
      if (typeof data?.course !== 'string' || !/^[a-f0-9]{24}$/.test(data.course))
        throw new APIError('Choose a course.', 400)
      const access = { req, user: req.user, overrideAccess: false } as const
      const course = await req.payload.findByID({
        ...access, collection: 'courses', id: data.course, depth: 1, disableErrors: true,
      })
      const first = course?.modules?.flatMap(m => m.lessons || []).find(l => typeof l === 'object' && l?.isPublished)
      if (!course?.isPublished || !first || typeof first === 'string')
        throw new APIError('This course is not open yet.', 400)
      const student = await req.payload.findByID({
        ...access, collection: 'users', id: req.user.id, depth: 0,
      })
      if (getVideoAccess({ isPremium: course.isPremium, difficulty: course.level }, student) ||
          getVideoAccess(first, student))
        throw new APIError('Check your membership level before enrolling.', 403)
      return { student: student.id, course: course.id }
    }],
  },
  fields: [
    { name: 'student', type: 'relationship', relationTo: 'users', filterOptions: studentOptions, required: true },
    { name: 'course', type: 'relationship', relationTo: 'courses', required: true },
  ],
}
