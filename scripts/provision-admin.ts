import { getPayload } from 'payload'
import config from '../src/payload.config'

const email = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase()
const password = process.env.ADMIN_BOOTSTRAP_PASSWORD
if (!email || !password || password.length < 16) {
  throw new Error('Set ADMIN_BOOTSTRAP_EMAIL and an ADMIN_BOOTSTRAP_PASSWORD of at least 16 characters.')
}

const payload = await getPayload({ config })

try {
  const existingAdmins = await payload.count({
    collection: 'users',
    where: { roles: { contains: 'admin' } },
  })
  if (existingAdmins.totalDocs) {
    throw new Error('An administrator already exists. Manage additional administrators in Payload.')
  }

  await payload.create({
    collection: 'users',
    data: { email, password, roles: ['admin'] },
    context: { skipPrivilegeCheck: true },
  })
  payload.logger.info('Administrator account provisioned.')
} finally {
  await payload.destroy()
}
