import { cache } from 'react'
import { getMeUser } from '@/utilities/getMeUser'

export const getCurrentUser = cache(async () => {
  try {
    const { user } = await getMeUser()
    return user || null
  } catch (error) {
    return null
  }
})
