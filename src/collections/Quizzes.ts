import type { CollectionConfig, Where } from 'payload'
import { quizBatches } from '@/access/quiz-roster'
import { isAdmin } from '@/access/attendance'
import { activeStudentBatchIds } from '@/access/active-student-batches'
import { getPortal } from '@/lib/portal'

export const Quizzes: CollectionConfig = {
  slug: 'quizzes',
  admin: { group: 'Chess & Learning', useAsTitle: 'title' },
  access: {
    create: isAdmin,
    update: async ({ req }) => {
      if (isAdmin({ req })) return true
      if (req.context.assignQuiz !== true) return false
      const batches = await quizBatches(req)
      return batches.length
        ? { batch: { in: batches.map((b) => b.id) }, published: { equals: false } }
        : false
    },
    delete: isAdmin,
    read: async ({ req }): Promise<boolean | Where> => {
      if (isAdmin({ req })) return true
      if (getPortal(req.user) === 'coach') {
        const batches = await quizBatches(req)
        return batches.length ? { batch: { in: batches.map((b) => b.id) } } : false
      }
      if (getPortal(req.user) !== 'student') return false
      const ids = await activeStudentBatchIds(req)
      if (!ids.length) return false
      return {
        batch: { in: ids },
        published: { equals: true },
      }
    },
  },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 120 },
    { name: 'batch', type: 'relationship', relationTo: 'batches', required: true, index: true },
    { name: 'published', type: 'checkbox', defaultValue: false, index: true },
    {
      name: 'questions',
      type: 'array',
      required: true,
      minRows: 1,
      maxRows: 25,
      fields: [
        { name: 'prompt', type: 'textarea', required: true, maxLength: 1000 },
        { name: 'optionA', type: 'text', required: true, maxLength: 240 },
        { name: 'optionB', type: 'text', required: true, maxLength: 240 },
        { name: 'optionC', type: 'text', required: true, maxLength: 240 },
        { name: 'optionD', type: 'text', required: true, maxLength: 240 },
        {
          name: 'answer',
          type: 'select',
          required: true,
          options: ['A', 'B', 'C', 'D'],
          access: {
            read: ({ req }) => Boolean(isAdmin({ req }) || req.context.gradeAcademyQuiz === true),
          },
        },
      ],
    },
  ],
}
