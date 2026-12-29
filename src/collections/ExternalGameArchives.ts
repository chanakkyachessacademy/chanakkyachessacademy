import type { CollectionConfig } from 'payload'

export const ExternalGameArchives: CollectionConfig = {
  slug: 'external-game-archives',
  admin: { hidden: true },
  access: {
    read: ({ req }) => req.user ? { owner: { equals: req.user.id } } : false,
    create: () => false, update: () => false, delete: () => false,
  },
  indexes: [
    { fields: ['owner', 'provider'], unique: true },
    { fields: ['provider', 'activityDue'] },
  ],
  fields: [
    { name: 'owner', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'provider', type: 'select', required: true, options: ['chess-com', 'lichess'] },
    { name: 'username', type: 'text', required: true, maxLength: 30 },
    { name: 'games', type: 'json' },
    { name: 'activity', type: 'json' },
    { name: 'activityDue', type: 'date', index: true },
    { name: 'activityFailed', type: 'checkbox' },
    { name: 'syncedAt', type: 'date' },
    { name: 'nextSyncAt', type: 'date', index: true },
  ],
}
