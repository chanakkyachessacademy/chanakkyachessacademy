import type { CollectionConfig } from 'payload'

export const AttendanceOperations: CollectionConfig = {
  slug: 'attendance-operations',
  admin: { hidden: true },
  access: { create: () => false, read: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'operationKey', type: 'text', required: true, unique: true },
    { name: 'fingerprint', type: 'text', required: true },
    { name: 'sessionId', type: 'text', required: true },
  ],
}
