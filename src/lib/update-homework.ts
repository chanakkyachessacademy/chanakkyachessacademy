import { APIError, createLocalReq, type Payload } from 'payload'
import { requiredHomeworkText } from '@/collections/Homework'
import type { User } from '@/payload-types'

export async function updateHomework(
  payload: Payload,
  user: User,
  id: string,
  action: 'submit' | 'reviewed' | 'needs-revision',
  text: string,
  expectedVersion?: string,
) {
  const req = await createLocalReq({ user }, payload)
  const item = await payload.findByID({
    collection: 'homework',
    id,
    depth: 0,
    req,
    user,
    overrideAccess: false,
    disableErrors: true,
  })
  if (!item) throw new APIError('Homework not found.', 404)

  if(action==='submit' && item.puzzles?.length) throw new APIError('Finish each puzzle in order.',409)
  const isAdmin = user.roles?.includes('admin')
  const canSubmit = action === 'submit' && item.student === user.id &&
    (item.status === 'assigned' || item.status === 'needs-revision')
  const canReview = action !== 'submit' && item.status === 'submitted' &&
    (isAdmin || (user.roles?.includes('coach') && item.coach === user.id))
  if (!canSubmit && !canReview) {
    throw new APIError('This homework action is unavailable.', 403)
  }

  if (expectedVersion && item.updatedAt !== expectedVersion) {
    throw new APIError('Homework changed. Refresh and review the latest version.', 409)
  }

  // Match the version we authorized so overlapping requests cannot overwrite a newer submission.
  const updated = await payload.db.updateOne({
    collection: 'homework',
    req,
    where: {
      id: { equals: item.id },
      status: { equals: item.status },
      updatedAt: { equals: item.updatedAt },
    },
    data: action === 'submit'
      ? { submission: requiredHomeworkText(text, 20000), status: 'submitted' }
      : { feedback: requiredHomeworkText(text, 5000), status: action },
  })
  if (!updated) throw new APIError('Homework changed. Refresh and try again.', 409)
}
