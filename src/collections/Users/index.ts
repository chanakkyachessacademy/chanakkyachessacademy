import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { isAdmin, isAdminOrSelf, isAdminField, isAdminOrSelfField } from '@/access/user-access'
import { publicChessUsername } from '@/lib/chess/external-games'
import { saveWhatsAppBillingConsent, whatsappBilling } from './whatsapp-billing'

export const Users: CollectionConfig = {
  slug: 'users',
  hooks: {
    beforeOperation: [({operation,args,req})=>{
      if(req.user?.roles?.includes('admin')) return
      // Password recovery also writes credentials outside normal field access.
      if(operation==='forgotPassword'||operation==='resetPassword'||
         (operation==='update' && 'data' in args && args.data && typeof args.data==='object' &&
          ['password','salt','hash','resetPasswordToken','resetPasswordExpiration'].some(field=>Object.hasOwn(args.data,field)))){
        throw new APIError('Contact an administrator to change a password.',403,undefined,true)
      }
    }],
    beforeChange: [saveWhatsAppBillingConsent],
    beforeValidate: [
      async ({ data, req, operation }) => {
        if (operation === 'create' && data?.email) {
          const email = String(data.email).toLowerCase().trim()
          data.email = email

          // Check if an account with this email already exists
          const existing = await req.payload.count({
            collection: 'users',
            where: { email: { equals: email } },
            req,
          })

          if (existing.totalDocs > 0) {
            throw new APIError('This email address is already registered. Please sign in or use another email.', 409)
          }
        }
        return data
      },
    ],
  },
  access: {
    admin: ({ req: { user } }) => Boolean(user?.roles?.includes('admin')),
    create: () => true,
    delete: isAdmin,
    read: isAdminOrSelf,
    update: isAdminOrSelf,
  },
  admin: {
    group: 'Academy & Students',
    defaultColumns: ['name', 'email'],
    useAsTitle: 'name',
  },
  auth: {
    // 30 days (2,592,000 seconds) - Industry standard for chess & learning platforms
    // Allows students to retain streaks, solve daily puzzles, and access weekly coaching without frequent logouts
    tokenExpiration: 60 * 60 * 24 * 30,
    maxLoginAttempts: 5,   // Lock account after 5 failed attempts
    lockTime: 1000 * 60 * 15, // 15 minute lockout
    cookies: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
    },
  },
  fields: [
    {
      name: 'worksheetApproved',
      label: 'Approve access to assigned PDFs',
      type: 'checkbox',
      defaultValue: false,
      access: { create: isAdminField, update: isAdminField, read: isAdminOrSelfField },
      admin: {
        position: 'sidebar',
        description: 'Only assigned PDF materials can be opened. Clear to revoke access.',
      },
    },
    {
      name: 'trainingGroup',
      label: 'Training groups',
      hasMany: true,
      type: 'text',
      maxLength: 60,
      index: true,
      access: { read: isAdminField, create: isAdminField, update: isAdminField },
    },
    {
      name: 'chessProfile',
      type: 'group',
      access: { read: isAdminField, create: isAdminField, update: isAdminField },
      fields: [
        { name: 'birthDate', type: 'date' },
        { name: 'ageGroup', type: 'text', maxLength: 30 },
        { name: 'rating', type: 'number', min: 0, max: 9999 },
        { name: 'source', type: 'text', maxLength: 60 },
      ],
    },
    {
      name: 'name',
      type: 'text',
    },
    whatsappBilling,
    {
      name: 'guardians',
      type: 'relationship',
      relationTo: 'users',
      hasMany: true,
      index: true,
      maxDepth: 0,
      access: { read: isAdminField, create: isAdminField, update: isAdminField },
      admin: { description: 'Accounts authorized to view this student’s summary in the guardian portal.' },
    },
    {
      name: 'guardianReportNote',
      type: 'textarea',
      maxLength: 3000,
      access: { read: isAdminField, create: isAdminField, update: isAdminField },
      admin: { description: 'Progress note shown to the linked guardian accounts.' },
    },
    {
      name: 'chessProfiles',
      type: 'group',
      access: { read: isAdminOrSelfField, create: isAdminField, update: isAdminOrSelfField },
      fields: ['chessCom', 'lichess'].map((name) => ({
        name,
        type: 'text',
        maxLength: 30,
        validate: (value: unknown) => !value || typeof value === 'string' && Boolean(publicChessUsername(value)) || 'Enter a public chess username.',
      })),
    },
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      defaultValue: ['user'],
      required: true,
      saveToJWT: true,
      options: [
        {
          label: 'admin',
          value: 'admin',
        },
        {
          label: 'coach',
          value: 'coach',
        },
        {
          label: 'user',
          value: 'user',
        },
      ],
      hooks: {
        beforeChange: [
          async ({ req, value, originalDoc, operation }) => {
            const hasPrivilegedRole = (roles: any[]) =>
              Array.isArray(roles) && (roles.includes('admin') || roles.includes('coach'))

            // 0. Allow trusted system/seed scripts via context
            if (req.context?.skipPrivilegeCheck || req.context?.isSeeding) {
              return value
            }

            // 1. Prevent privilege escalation: only existing authenticated admins can assign admin or coach roles
            if (hasPrivilegedRole(value)) {
              if (!req.user?.roles?.includes('admin')) {
                // Untrusted attempt to claim admin or coach: reject escalation and record security audit log
                try {
                  const clientIp = String(req.headers?.get?.('x-forwarded-for') || req.headers?.get?.('x-real-ip') || 'unknown')
                  await req.payload.create({
                    collection: 'audit-logs',
                    data: {
                      action: 'escalation_blocked',
                      severity: 'critical',
                      details: `Blocked unauthorized privilege escalation attempt to roles [${Array.isArray(value) ? value.join(', ') : value}]`,
                      ip: clientIp,
                    },
                    req,
                  }).catch(() => {})
                } catch (e) {
                  // ignore logging failure to not block sanitization
                }
                return operation === 'update' ? (originalDoc?.roles || ['user']) : ['user']
              } else if (operation === 'update' && JSON.stringify(originalDoc?.roles) !== JSON.stringify(value)) {
                // Authorized admin role modification: audit log the change
                try {
                  const clientIp = String(req.headers?.get?.('x-forwarded-for') || '')
                  await req.payload.create({
                    collection: 'audit-logs',
                    data: {
                      action: 'role_change',
                      severity: 'info',
                      user: originalDoc?.id,
                      performedBy: req.user?.id,
                      details: `Admin changed user roles from [${(originalDoc?.roles || []).join(', ')}] to [${(value || []).join(', ')}]`,
                      ip: clientIp,
                    },
                    req,
                  }).catch(() => {})
                } catch (e) {
                  // ignore
                }
              }
            }

            // 2. On profile updates where 'roles' is omitted from payload, preserve existing roles
            if (value === undefined && operation === 'update') {
              return originalDoc?.roles || ['user']
            }

            // 3. Default fallback for standard new registrations
            return value || ['user']
          },
        ],
      },
      access: {
          read: ({ req: { user }, doc }) => {
              if (user?.roles?.includes('admin') || user?.roles?.includes('coach')) {
                  return true
              }
              return user?.id === doc?.id
          },
          create: ({ req: { user } }) => Boolean(user?.roles?.includes('admin')),
          update: ({ req: { user } }) => Boolean(user?.roles?.includes('admin')),
      }
    },
    {
      name: 'academyEnrollmentStatus',
      type: 'select',
      label: 'Academy Enrollment Status',
      defaultValue: 'current',
      options: [
        { label: 'Current', value: 'current' },
        { label: 'Discontinued', value: 'discontinued' },
      ],
      access: { read: isAdminField, create: isAdminField, update: isAdminField },
      admin: {
        position: 'sidebar',
        description: 'Used for student reporting. Manage plan access and batch assignments separately.',
        condition: (data) => Array.isArray(data.roles) && data.roles.includes('user') &&
          !data.roles.some((role: string) => role === 'admin' || role === 'coach'),
      },
    },
    {
      name: 'isPremium',
      type: 'checkbox',
      defaultValue: false,
      access: {
        read: isAdminOrSelfField,
        create: isAdminField,
        update: isAdminField,
      },
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'plan',
      type: 'select',
      defaultValue: 'none',
      access: {
        read: isAdminOrSelfField,
        create: isAdminField,
        update: isAdminField,
      },
      options: [
        {
          label: 'None',
          value: 'none',
        },
        {
          label: 'Beginner (Pawn to King)',
          value: 'beginner',
        },
        {
          label: 'Intermediate (Tactical Mastery)',
          value: 'intermediate',
        },
        {
          label: 'Advanced (Grandmaster Path)',
          value: 'advanced',
        },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'subscriptionExpiresAt',
      type: 'date',
      label: 'Subscription Expiration Date',
      access: {
        read: isAdminOrSelfField,
        create: isAdminField,
        update: isAdminField,
      },
      admin: {
        position: 'sidebar',
        description: 'Date until which the premium plan remains active.',
      },
    },
    {
      name: 'billingCycle',
      type: 'select',
      defaultValue: 'yearly',
      options: [
        { label: 'Monthly', value: 'monthly' },
        { label: 'Yearly', value: 'yearly' },
      ],
      access: {
        read: isAdminOrSelfField,
        create: isAdminField,
        update: isAdminField,
      },
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'lastRazorpayGrant',
      type: 'text',
      hidden: true,
      access: { create: () => false, update: () => false, read: () => false },
    },
    {
      name: 'razorpayPaymentId',
      type: 'text',
      label: 'Last Payment ID',
      access: {
        read: isAdminOrSelfField,
        create: isAdminField,
        update: isAdminField,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'personalMeetLink',
      type: 'text',
      label: 'Personal Google Meet Link',
      admin: {
        description: 'Permanent Google Meet URL used for conducting 1-on-1 coaching sessions.',
        placeholder: 'https://meet.google.com/xxx-yyyy-zzz',
      },
    },
  ],
  timestamps: true,
}
