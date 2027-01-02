import type { Where } from 'payload'

// Staff roles take precedence over the default user role in the student portal.
export const studentOptions: Where = {
  and: [
    { roles: { equals: 'user' } },
    { roles: { not_in: ['admin', 'coach'] } },
  ],
}
