import type { GlobalConfig } from 'payload'
import { isAdmin } from '@/access/user-access'
import { feeReminderStages } from '@/lib/academy/whatsapp-fee-format'

export const WhatsAppFeeSettings: GlobalConfig = {
  slug: 'whatsapp-fee-settings',
  admin: { hidden: true },
  access: { read: isAdmin, update: (args) => Boolean(args.req.context.whatsappFeeSettings && isAdmin(args)) },
  fields: [
    { name: 'enabled', type: 'checkbox', defaultValue: false },
    { name: 'templateName', type: 'text', required: true, defaultValue: 'academy_fee_reminder' },
    { name: 'templateLanguage', type: 'text', required: true, defaultValue: 'en' },
    ...feeReminderStages.map(({ id, label }) => ({ name: id, label, type: 'checkbox' as const, defaultValue: true })),
  ],
}
