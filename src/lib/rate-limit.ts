/**
 * Lightweight in-memory sliding window rate limiter for Next.js App Router API routes.
 * Tracks client IP requests with automatic garbage collection of expired timestamps.
 */

interface RateLimitRecord {
  timestamps: number[]
}

const rateLimitStore = new Map<string, RateLimitRecord>()

// Periodically clean up records older than 10 minutes to prevent memory leaks
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now()
    for (const [key, record] of rateLimitStore.entries()) {
      record.timestamps = record.timestamps.filter((t) => now - t < 600000)
      if (record.timestamps.length === 0) {
        rateLimitStore.delete(key)
      }
    }
  }, 300000) // Every 5 minutes
}

export interface RateLimitOptions {
  /** Maximum number of allowed requests in the time window */
  maxRequests: number
  /** Window size in milliseconds (e.g. 60000 for 1 minute) */
  windowMs: number
}

export interface RateLimitResult {
  success: boolean
  remaining: number
  resetMs: number
}

export function checkRateLimit(
  identifier: string,
  options: RateLimitOptions = { maxRequests: 10, windowMs: 60000 }
): RateLimitResult {
  const now = Date.now()
  const { maxRequests, windowMs } = options

  let record = rateLimitStore.get(identifier)
  if (!record) {
    record = { timestamps: [] }
    rateLimitStore.set(identifier, record)
  }

  // Filter timestamps within the current sliding window
  record.timestamps = record.timestamps.filter((time) => now - time < windowMs)

  if (record.timestamps.length >= maxRequests) {
    const oldest = record.timestamps[0]
    const resetMs = Math.max(0, windowMs - (now - oldest))
    return {
      success: false,
      remaining: 0,
      resetMs,
    }
  }

  record.timestamps.push(now)
  return {
    success: true,
    remaining: maxRequests - record.timestamps.length,
    resetMs: windowMs,
  }
}

/**
 * Extracts client IP safely from request headers
 */
export function getClientIp(req: Request): string {
  const forwardedFor = req.headers.get('x-forwarded-for')
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim()
  }
  const realIp = req.headers.get('x-real-ip')
  if (realIp) {
    return realIp.trim()
  }
  return '127.0.0.1'
}
