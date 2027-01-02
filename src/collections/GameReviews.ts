import { studentOptions } from '@/access/studentOptions'
import { type CollectionConfig, type Access, type AccessResult, APIError } from 'payload'
import { isAdmin, isAdminField } from '@/access/user-access'
import { coachRoster } from '@/access/coach-roster'
import { getPortal } from '@/lib/portal'
import { Chess } from 'chess.js'

const reviewAccess: Access = async ({ req }): Promise<AccessResult> => {
  const { user } = req
  if (!user) return false
  const portal = getPortal(user)
  if (portal === 'admin') return true
  if (portal === 'student') return { student: { equals: user.id } }
  if (portal !== 'coach') return false
  return { or: [
    { assignedCoach: { equals: user.id } },
    { and: [{ assignedCoach: { exists: false } }, { student: { in: await coachRoster(req) } }] },
  ] }
}

export const GameReviews: CollectionConfig = {
  slug: 'game-reviews',
  admin: {
    group: 'Chess & Learning',
    defaultColumns: ['student', 'game', 'status', 'assignedCoach', 'createdAt'],
  },
  access: {
    read: reviewAccess,
    create: ({ req }) => ['student', 'admin'].some((portal) => portal === getPortal(req.user)),
    update: (args) => getPortal(args.req.user) === 'student' ? false : reviewAccess(args),
    delete: isAdmin,
  },
  hooks: {
    beforeValidate: [async ({ data, req, operation }) => {
      if (!data) return data
      const portal = getPortal(req.user)
      if (operation === 'create' && portal === 'student') {
        const { totalDocs } = await req.payload.count({
          collection: 'game-reviews', req, user: req.user, overrideAccess: false,
          where: { student: { equals: req.user!.id }, game: { equals: data.game }, status: { in: ['pending', 'in-review'] } },
        })
        if (totalDocs) throw new APIError('A review is already open for this game.', 409)
        return { student: req.user?.id, game: data.game, requestNote: data.requestNote, status: 'pending' }
      }
      if (data.annotatedPgn?.trim()) {
        const line = new Chess()
        try {
          line.loadPgn(data.annotatedPgn)
          if (!line.history().length) throw new Error()
        } catch {
          throw new APIError('Check the annotated PGN. Enter a legal move sequence.', 400)
        }
      }
      if (portal === 'coach' && data.assignedCoach !== undefined && data.assignedCoach !== req.user?.id) {
        throw new APIError('A coach can only claim a review for their own queue.', 403)
      }
      return data
    }],
    afterRead: [({ doc, req }) => {
      if (getPortal(req.user) === 'student' && doc.status !== 'completed') {
        for (const field of ['coachFeedback', 'annotatedPgn', 'keyMistakes', 'studyPlan']) delete doc[field]
      }
      return doc
    }],
  },
  fields: [
    { name: 'student', type: 'relationship', relationTo: 'users', filterOptions: studentOptions, required: true, index: true, access: { update: isAdminField } },
    { name: 'game', type: 'relationship', relationTo: 'games', required: true },
    { name: 'requestNote', type: 'textarea', label: 'What would you like reviewed?' },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending Review', value: 'pending' },
        { label: 'In Progress', value: 'in-review' },
        { label: 'Completed', value: 'completed' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'assignedCoach',
      type: 'relationship',
      relationTo: 'users',
      filterOptions: { roles: { equals: 'coach' } },
      label: 'Assigned Coach',
      admin: { position: 'sidebar' },
    },
    { name: 'coachFeedback', type: 'richText', label: 'Coach Detailed Feedback' },
    { name: 'annotatedPgn', type: 'textarea', label: 'Annotated PGN with Comments' },
    { name: 'keyMistakes', type: 'textarea', label: 'Key Mistakes Summary' },
    { name: 'studyPlan', type: 'textarea', label: 'Recommended Study Plan' },
    { name: 'completedAt', type: 'date' },
  ],
  timestamps: true,
}
