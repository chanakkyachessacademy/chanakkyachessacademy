'use server'

import { getPayload } from 'payload'
import config from '@payload-config'
import { getPortal } from '@/lib/portal'
import { getCurrentUser } from '@/lib/auth'
import { revalidatePath } from 'next/cache'

export async function publishCourse(_: string, form: FormData) {
  const user = await getCurrentUser()
  if (!user || !['admin', 'coach'].includes(getPortal(user) || ''))
    return 'Sign in as a coach or admin.'
  const title = String(form.get('title') || '').trim()
  const moduleTitle = String(form.get('module') || '').trim()
  const ids = form.getAll('lesson').map(String).filter(Boolean)
  if (!title || !moduleTitle || title.length > 100 || moduleTitle.length > 100)
    return 'Enter a course title and module title of up to 100 characters each.'
  if (
    !ids.length ||
    ids.length > 2 ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !/^[a-f0-9]{24}$/.test(id))
  )
    return 'Select a first lesson and leave the second blank or choose a different one.'
  const db = await getPayload({ config })
  const access = { user, overrideAccess: false, depth: 0 } as const
  const { docs } = await db.find({
    ...access,
    collection: 'video-classes',
    where: { id: { in: ids }, isPublished: { equals: true } },
    select: { difficulty: true, isPremium: true, thumbnail: true },
  })
  if (docs.length !== ids.length) return 'A lesson is unavailable. Refresh and choose again.'
  const level = docs.some((l) => l.difficulty === 'advanced')
    ? 'advanced'
    : docs.some((l) => l.difficulty === 'intermediate')
      ? 'intermediate'
      : 'beginner'
  const slug = title
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  if (!slug) return 'Include an English word or number in the title for the course link.'
  const cover = docs.find(lesson => lesson.id === ids[0])?.thumbnail
  try {
    await db.create({
      ...access,
      collection: 'courses',
      data: {
        title,
        slug,
        thumbnail: typeof cover === 'string' ? cover : cover?.id,
        level,
        isPublished: true,
        isPremium: docs.some((l) => l.isPremium),
        modules: [{ moduleTitle, lessons: ids }],
      },
    })
  } catch {
    return 'Could not publish. Check whether the course title is already in use.'
  }
  revalidatePath('/courses')
  revalidatePath('/coach/courses')
  revalidatePath('/management/courses')
  return 'Published ' + title
}
