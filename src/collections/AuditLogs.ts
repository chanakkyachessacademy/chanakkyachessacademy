import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access/user-access'

/**
 * Immutable security audit trail for FM Maheswaran Chess Academy.
 * Records all privilege updates, role changes, admin logins, and sensitive operations.
 */
export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  admin: {
    group: 'Communications & Logs',
    useAsTitle: 'action',
    defaultColumns: ['action', 'severity', 'user', 'ip', 'createdAt'],
    description: 'Immutable record of sensitive administrative, authentication, and payment events.',
  },
  access: {
    // Only administrators can read audit logs
    read: isAdmin,
    // Only internal server hooks or admins can create logs
    create: isAdmin,
    // Immutable: logs cannot be modified once written
    update: () => false,
    // Deletion restricted to administrators
    delete: isAdmin,
  },
  fields: [
    {
      name: 'action',
      type: 'select',
      required: true,
      options: [
        { label: 'Role Change', value: 'role_change' },
        { label: 'Admin Login', value: 'admin_login' },
        { label: 'Password Changed', value: 'password_changed' },
        { label: 'Payment Verified', value: 'payment_verified' },
        { label: 'Privilege Escalation Blocked', value: 'escalation_blocked' },
        { label: 'Account Locked', value: 'account_locked' },
        { label: 'Inquiry Reviewed', value: 'contact_reviewed' },
        { label: '🤖 Admin AI Operation', value: 'admin_ai_operation' },
      ],
      admin: {
        description: 'The security event type.',
      },
    },
    {
      name: 'severity',
      type: 'select',
      required: true,
      defaultValue: 'info',
      options: [
        { label: 'ℹ️ Info', value: 'info' },
        { label: '⚠️ Warning', value: 'warning' },
        { label: '🚨 Critical', value: 'critical' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      admin: {
        description: 'The user involved or targeted by this action.',
      },
    },
    {
      name: 'performedBy',
      type: 'relationship',
      relationTo: 'users',
      admin: {
        description: 'The administrator or user who initiated the action (if authenticated).',
      },
    },
    {
      name: 'inquiry',
      type: 'relationship',
      relationTo: 'contact',
      index: true,
      admin: { condition: (data) => data?.action === 'contact_reviewed' },
    },
    {
      name: 'ip',
      type: 'text',
      label: 'IP Address',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'details',
      type: 'textarea',
      label: 'Event Details / Metadata',
      admin: {
        description: 'Contextual metadata (e.g. previous roles, requested roles, user agent).',
      },
    },
  ],
  timestamps: true,
}
