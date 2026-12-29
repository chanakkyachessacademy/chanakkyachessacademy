import type { CollectionConfig } from 'payload'
// Only the roster-checked opening service can access these snapshots.
const internal = {
  admin: { hidden: true },
  access: { read: () => false, update: () => false, create: () => false, delete: () => false },
}
export const OpeningStudies: CollectionConfig = {
  ...internal,
  slug: 'opening-studies',
  fields: [
    { name: 'coach', type: 'text', required: true, index: true },
    { name: 'students', type: 'text', hasMany: true, required: true, index: true },
    { name: 'book', type: 'json', required: true },
    { name: 'due', type: 'text', required: true },
  ],
}
export const OpeningScores: CollectionConfig = {
  ...internal,
  slug: 'opening-scores',
  fields: [
    { name: 'attemptKey', type: 'text', required: true, unique: true },
    { name: 'study', type: 'text', index: true, required: true },
    { name: 'student', type: 'text', index: true, required: true },
    { name: 'summary', type: 'json', required: true },
  ],
}
