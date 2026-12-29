'use server'

import { getPayload } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'
import { revalidatePath } from 'next/cache'

export async function reviewQuiz(_: string, form: FormData) {
  const user = await getCurrentUser()
  const id = String(form.get('id'))
  if (!user || !['admin', 'coach'].includes(getPortal(user) || '') || !/^[a-f0-9]{24}$/.test(id))
    return 'Sign in with a staff account.'
  const db = await getPayload({ config })
  const access = { user, overrideAccess: false, depth: 0 } as const
  const assign = form.get('operation') === 'assign'
  if (!assign && form.get('operation') !== 'feedback') return 'Choose an available action.'
  const stale = 'This record changed. Refresh before continuing.'
  try {
    if (assign) {
      const quiz = await db.findByID({ ...access, collection: 'quizzes', id })
      if (quiz.published || quiz.updatedAt !== form.get('version')) return stale
      const batch = await db.findByID({
        ...access,
        collection: 'batches',
        id: typeof quiz.batch === 'string' ? quiz.batch : quiz.batch.id,
      })
      if (!batch.isActive) return 'Activate the batch before assigning this quiz.'
      await db.update({
        ...access,
        collection: 'quizzes',
        id,
        context: { assignQuiz: true },
        data: { published: true },
      })
    } else {
      const feedback = String(form.get('feedback') || '').trim()
      if (!feedback || feedback.length > 600) return 'Write feedback in 1 to 600 characters.'
      const attempt = await db.findByID({ ...access, collection: 'quiz-attempts', id })
      if (attempt.updatedAt !== form.get('version')) return stale
      await db.update({
        ...access,
        collection: 'quiz-attempts',
        id,
        context: { reviewQuiz: true },
        data: { feedback },
      })
    }
  } catch {
    return 'Unable to save. Refresh and check your batch assignment.'
  }
  revalidatePath('/dashboard/quizzes', 'layout')
  revalidatePath('/coach/quizzes')
  revalidatePath('/management/quizzes')
  return assign ? 'Quiz assigned.' : 'Feedback saved.'
}
