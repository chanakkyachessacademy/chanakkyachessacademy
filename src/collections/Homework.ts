import { studentOptions } from '@/access/studentOptions'
import { Chess } from 'chess.js'
import type { Access, CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { isAdmin } from '@/access/attendance'
import { validateFen } from '@/lib/chess/fen-utils'
import { coachRoster } from '@/access/coach-roster'

const read: Access = async ({ req }) => {
  if (!req.user) return false
  if (isAdmin({ req })) return true
  const own = { student: { equals: req.user.id } }
  const students = await coachRoster(req)
  if (!students.length) return own
  return { or: [own, { coach: { equals: req.user.id }, student: { in: students } }] }
}

export function requiredHomeworkText(value: unknown, max: number) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw new APIError('Enter text within the allowed length.', 400, undefined, true)
  }
  return value.trim()
}

export function optionalHomeworkFen(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new APIError('Enter a valid chess FEN position.', 400, undefined, true)
  }
  const trimmed = value.trim()
  if (!trimmed) return undefined
  if (trimmed.length > 150 || !validateFen(trimmed)) {
    throw new APIError('Enter a valid chess FEN position.', 400, undefined, true)
  }
  return trimmed
}

const puzzleFields = [
  { name: 'lichessId', type: 'text' },
  { name: 'themes', type: 'text', hasMany: true },
  { name: 'fen', type: 'text', required: true },
  { name: 'solution', type: 'text' },
] satisfies import('payload').Field[]

// Private immutable content. Only authorized deliveries expose the public fields.
export const HomeworkContent: CollectionConfig = {
  slug: 'homework-content',
  admin: { hidden: true },
  access: { read: () => false, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'instructions', type: 'textarea', required: true },
    { name: 'fen', type: 'text' },
    { name: 'solution', type: 'text' },
    { name: 'puzzles', type: 'array', fields: puzzleFields },
  ],
}

export const Homework: CollectionConfig = {
  slug: 'homework',
  admin: { group: 'Academy & Students', useAsTitle: 'title' },
  access: {
    read,
    create: ({ req }) =>
      Boolean(req.user?.roles?.some((role) => role === 'admin' || role === 'coach')),
    update: isAdmin,
    delete: isAdmin,
  },
  hooks: {
    afterRead: [
      async ({ doc, req, overrideAccess }) => {
        if (!doc.contentId) return doc
        const cache: Map<string, Promise<import('@/payload-types').HomeworkContent>> = req.context
          .homeworkContent instanceof Map
          ? req.context.homeworkContent
          : new Map()
        req.context.homeworkContent = cache
        const id = String(doc.contentId)
        if (!cache.has(id))
          cache.set(
            id,
            req.payload.findByID({
              collection: 'homework-content',
              id,
              req,
              depth: 0,
              overrideAccess: true,
            }),
          )
        const content = await cache.get(id)
        if (!content) return doc
        doc.title = content.title
        doc.instructions = content.instructions
        doc.fen = content.fen
        const canSeeSolution =
          overrideAccess ||
          isAdmin({ req }) ||
          (req.user && (doc.coach?.id ?? doc.coach) === req.user.id)
        if (content.puzzles?.length)
          doc.puzzles = content.puzzles.map(({ fen, solution, lichessId, themes }) =>
            canSeeSolution ? { fen, solution, lichessId, themes } : { fen },
          )
        if (canSeeSolution) doc.solution = content.solution
        return doc
      },
    ],
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (!data) return data
        if (typeof data.fen === 'string') {
          data.fen = data.fen.trim() || undefined
        }
        if (data.solution) {
          try {
            const board = new Chess(data.fen)
            const moves = requiredHomeworkText(data.solution, 500).split(/\s+/)
            data.solution = moves.map((m) => board.move(m).san).join(' ')
          } catch {
            throw new APIError(
              'Check the solution moves against the position.',
              400,
              undefined,
              true,
            )
          }
        }
        if (isAdmin({ req })) return data
        if (!req.user) throw new APIError('Sign in required.', 401)
        if (operation !== 'create') {
          throw new APIError(
            'Use the homework workflow to update this assignment.',
            403,
            undefined,
            true,
          )
        }
        if (typeof data.student !== 'string' || !(await coachRoster(req)).includes(data.student)) {
          throw new APIError('Choose a student in your active roster.', 403, undefined, true)
        }
        if (typeof data.dueAt !== 'string' || !(Date.parse(data.dueAt) > Date.now())) {
          throw new APIError('Choose a future due date.', 400, undefined, true)
        }
        const fen = optionalHomeworkFen(data.fen)
        return {
          student: data.student,
          coach: req.user.id,
          title: requiredHomeworkText(data.title, 120),
          instructions: requiredHomeworkText(data.instructions, 5000),
          ...(fen ? { fen, solution: data.solution } : {}),
          dueAt: data.dueAt,
          status: 'assigned',
        }
      },
    ],
  },
  fields: [
    {
      name: 'puzzles',
      type: 'array',
      fields: puzzleFields,
      admin: { hidden: true },
      access: { create: () => false, update: () => false },
    },
    {
      name: 'assignmentId',
      type: 'text',
      admin: { hidden: true },
      access: { create: () => false, update: () => false },
    },
    {
      name: 'firstMisses',
      type: 'text',
      hasMany: true,
      admin: { hidden: true },
      access: { create: () => false, update: () => false },
    },
    {
      name: 'puzzleAnswers',
      type: 'array',
      admin: { readOnly: true },
      access: { create: () => false, update: () => false },
      fields: [
        { name: 'moves', type: 'text', required: true },
        { name: 'note', type: 'textarea' },
        { name: 'answeredAt', type: 'date', required: true },
      ],
    },
    {
      name: 'reviewMode',
      type: 'select',
      options: ['manual', 'stockfish', 'lichess'],
      admin: { readOnly: true },
      access: { create: () => false, update: () => false },
    },
    {
      name: 'contentId',
      type: 'text',
      admin: { hidden: true },
      access: { create: () => false, update: () => false },
    },
    { name: 'student', type: 'relationship', relationTo: 'users', filterOptions: studentOptions, required: true, index: true },
    { name: 'coach', type: 'relationship', relationTo: 'users', filterOptions: { roles: { in: ['coach', 'admin'] } }, required: true, index: true },
    { name: 'title', type: 'text', required: true, maxLength: 120 },
    { name: 'instructions', type: 'textarea', required: true, maxLength: 5000 },
    {
      name: 'fen',
      type: 'text',
      label: 'Puzzle Position (FEN)',
      maxLength: 150,
      validate: (val: unknown) => {
        if (val === undefined || val === null || val === '') return true
        if (typeof val !== 'string' || !validateFen(val.trim())) {
          return 'Enter a valid chess FEN position.'
        }
        return true
      },
    },
    {
      name: 'attempts',
      type: 'json',
      admin: { readOnly: true },
      access: { create: () => false, update: () => false },
    },
    {
      name: 'solution',
      type: 'text',
      maxLength: 500,
      access: {
        read: ({ req, doc }) =>
          Boolean(req.user && (isAdmin({ req }) || doc?.coach === req.user.id)),
      },
    },
    { name: 'dueAt', type: 'date', required: true, index: true },
    { name: 'submission', type: 'textarea', maxLength: 20000 },
    { name: 'feedback', type: 'textarea', maxLength: 5000 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'assigned',
      options: [
        { label: 'Assigned', value: 'assigned' },
        { label: 'Submitted', value: 'submitted' },
        { label: 'Needs revision', value: 'needs-revision' },
        { label: 'Reviewed', value: 'reviewed' },
      ],
    },
  ],
}
