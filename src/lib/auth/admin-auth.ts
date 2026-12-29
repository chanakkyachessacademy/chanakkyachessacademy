import { APIError } from 'payload'

import { getPayload } from 'payload'
import configPromise from '@payload-config'
import type { User } from '@/payload-types'
import { getPortal } from '@/lib/portal'

/**
 * Validates that the requesting user is authenticated AND holds either the 'admin' or 'coach' role.
 * Throws an error with a 403 status code if validation fails.
 */
export async function assertAdminOrCoach(headers: Headers): Promise<User> {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers })
  if (!user) throw new APIError('Please sign in again.', 401)
  const portal = getPortal(user)
  if (portal !== 'admin' && portal !== 'coach') {
    throw new APIError('Administrator or coach access is required.', 403)
  }
  return user
}
/**
 * Records an immutable security audit event whenever an admin/coach executes an AI operation.
 */
export async function logAdminAiOperation(params: {
  userId: string
  toolName: string
  details?: Record<string, any>
  ip?: string
}): Promise<void> {
  try {
    const payload = await getPayload({ config: configPromise })
    await payload.create({
      collection: 'audit-logs',
      data: {
        action: 'admin_ai_operation' as any,
        severity: 'info',
        user: params.userId,
        performedBy: params.userId,
        ip: params.ip || 'internal',
        details: JSON.stringify({
          tool: params.toolName,
          timestamp: new Date().toISOString(),
          ...(params.details || {}),
        }),
      },
      overrideAccess: true, // internal system audit logging
    })
  } catch (err) {
    // Non-blocking log failure
    console.warn('[Audit Log Warning] Failed to record admin AI operation:', err)
  }
}
