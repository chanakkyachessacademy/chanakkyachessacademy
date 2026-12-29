import { requirePortalUser } from '@/lib/auth/portal-access'

export function requireCoachUser() {
  return requirePortalUser('coach')
}
