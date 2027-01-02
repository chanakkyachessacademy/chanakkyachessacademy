import { studentOptions } from '@/access/studentOptions'
import type { CollectionConfig, Access, AccessResult } from 'payload'
import { isCoachOrAdmin, isAdmin } from '@/access/attendance'
import { sanitizePGN, sanitizeText } from '@/utilities/sanitizeChessInput'
import { getPortal } from '@/lib/portal'

// Students and coaches can read sessions they participate in.
const readSessionAccess: Access = ({ req: { user } }): AccessResult => {
  if (!user) return false
  if (user.roles?.includes('admin')) return true
  if (user.roles?.includes('coach')) return { coach: { equals: user.id } }
  return getPortal(user) === 'student' ? { student: { equals: user.id } } : false
}

// Only coaches/admins can update session status, notes, pgn
const updateSessionAccess: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.roles?.includes('admin')) return true
  if (user.roles?.includes('coach')) return { coach: { equals: user.id } }
  // Students can cancel their own pending_payment sessions (handled via custom endpoint)
  return false
}

export const OneOnOneSessions: CollectionConfig = {
  slug: 'one-on-one-sessions',
  admin: {
    group: 'Academy & Students',
    useAsTitle: 'sessionType',
    defaultColumns: ['student', 'coach', 'scheduledAt', 'durationMins', 'status', 'amount'],
    description: '1-on-1 private coaching sessions booked by students.',
  },
  access: {
    create: isCoachOrAdmin,
    read: readSessionAccess,
    update: updateSessionAccess,
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [
      ({ data }) => {
        // Sanitize free-form student text inputs against stored XSS
        if (data?.studentGoals) {
          data.studentGoals = sanitizeText(data.studentGoals)
        }
        if (data?.pgnForReview) {
          data.pgnForReview = sanitizePGN(data.pgnForReview)
        }
        if (data?.coachNotes) {
          data.coachNotes = sanitizeText(data.coachNotes)
        }
        if (data?.postSessionPgn) {
          data.postSessionPgn = sanitizePGN(data.postSessionPgn)
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'student',
      type: 'relationship',
      relationTo: 'users',
      filterOptions: studentOptions,
      required: true,
      admin: {
        description: 'The student who booked this session.',
      },
    },
    {
      name: 'coach',
      type: 'relationship',
      relationTo: 'users',
      filterOptions: { roles: { equals: 'coach' } },
      required: true,
      admin: {
        description: 'The coach who will conduct this session.',
      },
    },
    {
      name: 'scheduledAt',
      type: 'date',
      required: true,
      label: 'Session Date & Time',
      admin: {
        date: {
          pickerAppearance: 'dayAndTime',
          displayFormat: 'dd MMM yyyy, hh:mm a',
        },
      },
    },
    {
      name: 'durationMins',
      type: 'number',
      required: true,
      defaultValue: 60,
      label: 'Duration (minutes)',
      admin: {
        description: 'Session length in minutes (30, 45, 60, 90, or 240 for packs).',
      },
    },
    {
      name: 'sessionType',
      type: 'select',
      required: true,
      label: 'Session Type / Topic',
      options: [
        { label: 'Personalized 1-on-1 Coaching (Any Topic)', value: 'personalized_coaching' },
        { label: 'Opening Repertoire & Preparation', value: 'opening_prep' },
        { label: 'Middlegame Strategy & Planning', value: 'middlegame_strategy' },
        { label: 'Tactics & Calculation Practice', value: 'tactics_review' },
        { label: 'Endgame Technique & Mastery', value: 'endgame_technique' },
        { label: 'Tournament & Match Preparation', value: 'tournament_prep' },
        { label: 'Game Analysis & Blunder Check', value: 'game_analysis' },
        { label: 'Deep-Dive Masterclass (90 min)', value: 'deep_dive' },
        { label: 'Monthly 4-Session Pack', value: 'bundle_4' },
        { label: 'General Coaching & Consultation', value: 'general' },
      ],
    },
    {
      name: 'studentGoals',
      type: 'textarea',
      label: 'Student Goals / Notes',
      admin: {
        description: 'What the student wants to focus on during this session.',
        placeholder: 'e.g. I want to improve my Sicilian Defense and endgame conversion…',
      },
    },
    {
      name: 'pgnForReview',
      type: 'textarea',
      label: 'Game PGN to Review (optional)',
      admin: {
        description: 'If the student wants a specific game reviewed, they can paste the PGN here.',
        placeholder: '[Event "Tournament"] 1.e4 e5 …',
      },
    },
    {
      name: 'meetLink',
      type: 'text',
      label: 'Google Meet Link',
      admin: {
        description: 'The Google Meet link for this session. Auto-filled from coach profile.',
        position: 'sidebar',
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending_payment',
      label: 'Status',
      options: [
        { label: '⏳ Pending Payment', value: 'pending_payment' },
        { label: '✅ Confirmed', value: 'confirmed' },
        { label: '✔ Completed', value: 'completed' },
        { label: '❌ Cancelled', value: 'cancelled' },
        { label: '🔄 Rescheduled', value: 'rescheduled' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'amount',
      type: 'number',
      label: 'Amount Paid',
      admin: {
        position: 'sidebar',
        description: 'Amount paid by the student in the selected currency.',
      },
    },
    {
      name: 'paymentCurrency',
      type: 'select',
      defaultValue: 'INR',
      options: ['INR', 'USD'],
      admin: { position: 'sidebar' },
    },
    {
      name: 'razorpayOrderId',
      type: 'text',
      label: 'Razorpay Order ID',
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'razorpayPaymentId',
      type: 'text',
      label: 'Razorpay Payment ID',
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'coachNotes',
      type: 'textarea',
      label: 'Coach Notes (Post-Session)',
      access: {
        read: ({ req: { user } }) => {
          if (!user) return false
          return true // students can read their own coach notes
        },
        update: ({ req: { user } }) => {
          return Boolean(user?.roles?.includes('admin') || user?.roles?.includes('coach'))
        },
      },
      admin: {
        description: 'Private notes added by the coach after the session.',
        placeholder: 'Key takeaways, improvement areas, homework…',
      },
    },
    {
      name: 'postSessionPgn',
      type: 'textarea',
      label: 'Analyzed Game PGN (Post-Session)',
      access: {
        update: ({ req: { user } }) => {
          return Boolean(user?.roles?.includes('admin') || user?.roles?.includes('coach'))
        },
      },
      admin: {
        description: 'PGN annotated by coach during the session for student reference.',
      },
    },
  ],
  timestamps: true,
}
