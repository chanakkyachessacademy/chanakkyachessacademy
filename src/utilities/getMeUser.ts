import config from '@payload-config'
import { cookies, headers } from 'next/headers'
import { getPayload } from 'payload'
import { redirect } from 'next/navigation'

import type { User } from '../payload-types'

export const getMeUser = async (args?: {
  nullUserRedirect?: string
  validUserRedirect?: string
}): Promise<{
  token: string
  user: User | null
}> => {
  const { nullUserRedirect, validUserRedirect } = args || {}
  const cookieStore = await cookies()
  const token = cookieStore.get('payload-token')?.value

  // Fast path: if there is no session token, immediately exit without slow HTTP network loopback
  if (!token) {
    if (nullUserRedirect) {
      redirect(nullUserRedirect)
    }
    return {
      token: '',
      user: null,
    }
  }

  const payload = await getPayload({ config })
  const { user: sessionUser } = await payload.auth({ headers: await headers() })
  const user = sessionUser && await payload.findByID({
    collection: 'users',
    id: sessionUser.id,
    user: sessionUser,
    overrideAccess: false,
    disableErrors: true,
    depth: 0,
  })

  if (validUserRedirect && user) {
    redirect(validUserRedirect)
  }

  if (nullUserRedirect && !user) {
    redirect(nullUserRedirect)
  }

  // Token will exist here because if it doesn't the user will be redirected
  return {
    token,
    user,
  }
}
