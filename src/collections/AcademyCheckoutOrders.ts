import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access/attendance'

export const AcademyCheckoutOrders: CollectionConfig = {
  slug: 'academy-checkout-orders',
  admin: { group: 'Academy Admin', useAsTitle: 'title' },
  access: { read: isAdmin, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'buyer', type: 'relationship', relationTo: 'users', required: true },
    { name: 'target', type: 'text', required: true },
    { name: 'kind', type: 'select', required: true, options: ['fee', 'tournament'] },
    { name: 'amountMinor', type: 'number', required: true },
    { name: 'currency', type: 'select', required: true, options: ['inr', 'usd'] },
    { name: 'state', type: 'select', required: true, options: ['pending', 'paid', 'expired'] },
    { name: 'activeKey', type: 'text', unique: true },
    { name: 'sessionId', type: 'text', index: true },
    { name: 'participantName', type: 'text' },
  ],
}
