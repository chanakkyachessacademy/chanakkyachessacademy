import { studentOptions } from '@/access/studentOptions'
import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access/user-access'
import { feeReminderStages } from '@/lib/academy/whatsapp-fee-format'

export const WhatsAppFeeReminders: CollectionConfig = {
  slug: 'whatsapp-fee-reminders',
  admin: { hidden: true },
  access: { read: isAdmin, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'stage', type: 'select', required: true, options: [...feeReminderStages.map(({ id, label }) => ({ value: id, label })), 'test'] },
    { name: 'fee', type: 'relationship', relationTo: 'academy-fees' },
    { name: 'student', type: 'relationship', relationTo: 'users', filterOptions: studentOptions },
    { name: 'studentName', type: 'text', required: true },
    { name: 'feeTitle', type: 'text', required: true },
    { name: 'maskedNumber', type: 'text', required: true },
    { name: 'scheduledFor', type: 'text', required: true },
    { name: 'status', type: 'select', required: true, index: true,
      options: ['sending', 'accepted', 'sent', 'delivered', 'read', 'failed', 'uncertain', 'simulated', 'skipped'] },
    { name: 'mode', type: 'select', required: true, options: ['live', 'simulation'] },
    { name: 'attempts', type: 'number', required: true, defaultValue: 0 },
    { name: 'providerMessageId', type: 'text', index: true },
    { name: 'detail', type: 'text' },
    { name: 'configurationKey', type: 'text', index: true, access: { read: () => false } },
  ],
}
