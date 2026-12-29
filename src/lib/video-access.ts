import type { User, VideoClass } from '@/payload-types'
import { DIFFICULTY_LEVELS, PLAN_LEVELS } from './constants'

export function getVideoAccess(
  video: Pick<VideoClass, 'isPremium' | 'difficulty'>,
  user?: User | null,
) {
  if (!video.isPremium || user?.roles?.includes('admin')) return null
  if (!user) return 'auth_required'
  if (user.subscriptionExpiresAt && Date.parse(user.subscriptionExpiresAt) <= Date.now()) {
    return 'subscription_expired'
  }

  const planLevel = PLAN_LEVELS[user.plan ?? 'none'] ?? 0
  const difficultyLevel = DIFFICULTY_LEVELS[video.difficulty] ?? 1
  return planLevel >= difficultyLevel ? null : 'upgrade_required'
}
