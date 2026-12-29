import type { CollectionConfig } from 'payload'
// Only the staff actions can insert validated Lichess rows. Never expose keys to learners.
export const SharedPuzzles: CollectionConfig = {
  slug: 'shared-puzzles',
  admin: { hidden: true },
  access: {
    read: ({ req }) => !!req.user?.roles.some((r) => r === 'admin' || r === 'coach'),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'puzzleId', type: 'text', required: true, unique: true },
    { name: 'raw', type: 'json', required: true },
    { name: 'sharedBy', type: 'relationship', relationTo: 'users', required: true },
  ],
}
