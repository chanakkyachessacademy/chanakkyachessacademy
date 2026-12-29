import type { CollectionConfig } from 'payload'

export const WhatsAppFeeOptOuts: CollectionConfig = {
  slug: 'whatsapp-fee-opt-outs',
  admin: { hidden: true },
  access: { read: () => false, create: () => false, update: () => false, delete: () => false },
  fields: [{ name: 'stoppedAt', type: 'date', required: true }],
}
