import { studentOptions } from '@/access/studentOptions'
import type { CollectionConfig } from 'payload'
import { coachQuizAttempts } from '@/access/quiz-roster'
import { isAdmin } from '@/access/attendance'
import { getPortal } from '@/lib/portal'

export const QuizAttempts: CollectionConfig = {
  slug: 'quiz-attempts',
  admin: { group: 'Chess & Learning', useAsTitle: 'quiz' },
  access: {
    create: ({ req }) => getPortal(req.user) === 'student' && req.context.gradeAcademyQuiz === true,
    read: async ({ req }) => {
      if (getPortal(req.user) === 'coach') return coachQuizAttempts(req)
      if (isAdmin({ req })) return true
      return req.user && getPortal(req.user) === 'student'
        ? { student: { equals: req.user.id } }
        : false
    },
    update: ({ req }) => {
      if (req.context.reviewQuiz !== true) return false
      return isAdmin({ req }) ? true : coachQuizAttempts(req)
    },
    delete: () => false,
  },
  indexes: [{ fields: ['quiz', 'student'], unique: true }],
  fields: [
    { name: 'feedback', type: 'textarea', maxLength: 600, access: { create: () => false } },
    {
      name: 'quiz',
      type: 'relationship',
      relationTo: 'quizzes',
      required: true,
      access: { update: () => false },
    },
    {
      name: 'student',
      type: 'relationship',
      relationTo: 'users',
      filterOptions: studentOptions,
      required: true,
      access: { update: () => false },
      index: true,
    },
    { name: 'correct', type: 'number', required: true, access: { update: () => false }, min: 0 },
    {
      name: 'total',
      type: 'number',
      required: true,
      access: { update: () => false },
      min: 1,
      max: 25,
    },
  ],
}
