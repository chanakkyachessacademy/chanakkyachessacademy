'use client'

import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'

let browserClient: SupabaseClient | null = null

/**
 * Returns whether public Supabase Realtime credentials are configured.
 */
export function isSupabaseRealtimeConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
  )
}

/**
 * Returns a singleton browser-only Supabase client configured solely for
 * Realtime Broadcast & Presence (no Postgres queries or auth session storage).
 */
export function getSupabaseRealtimeClient(): SupabaseClient | null {
  if (typeof window === 'undefined') return null
  if (browserClient) return browserClient

  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  if (!rawUrl || !anonKey) return null

  let url = rawUrl
  try {
    url = new URL(rawUrl).origin
  } catch {
    return null
  }

  browserClient = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    realtime: {
      params: {
        eventsPerSecond: 15,
      },
    },
  })

  return browserClient
}

/**
 * Flattens Supabase Realtime presence state into a flat list of tracked payloads.
 */
export function flattenPresenceState<T extends Record<string, unknown>>(
  channel: RealtimeChannel,
): T[] {
  const state = channel.presenceState<T>()
  const entries: T[] = []
  for (const group of Object.values(state)) {
    for (const item of group) {
      entries.push(item)
    }
  }
  return entries
}
