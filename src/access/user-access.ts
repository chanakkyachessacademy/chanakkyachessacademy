import type { Access, FieldAccess } from 'payload'

import type { User } from '../payload-types'

export const isAdmin: Access<User> = ({ req: { user } }) => {
  return Boolean(user?.roles?.includes('admin'))
}

export const isSelf: Access<User> = ({ req: { user } }) => {
  return Boolean(user?.id)
}

export const isAdminOrSelf: Access<User> = ({ req: { user } }) => {
  if (user?.roles?.includes('admin')) {
    return true
  }

  if (!user) return false

  return {
    id: {
      equals: user.id,
    },
  }
}

export const isAdminField: FieldAccess<User> = ({ req: { user } }) => {
  if (user?.roles?.includes('admin')) {
    return true
  }

  return false
}

export const isAdminOrSelfField: FieldAccess<User> = ({ req: { user }, doc }) => {
  if (user?.roles?.includes('admin')) {
    return true
  }
  return Boolean(user && doc && user.id === doc.id)
}
