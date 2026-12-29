import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let serverClient: SupabaseClient | null = null

export function normalizeSupabaseUrl(rawUrl?: string): string | null {
  const trimmed = rawUrl?.trim()
  if (!trimmed) return null
  try {
    return new URL(trimmed).origin
  } catch {
    return null
  }
}

/**
 * Returns whether server-side Supabase Postgres writes are configured.
 * Requires both the Supabase project URL and a server key (`SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY`).
 */
export function isSupabasePostgresConfigured(): boolean {
  const url = normalizeSupabaseUrl(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)?.trim()
  return Boolean(url && key)
}

/**
 * Server-only Supabase client authenticated with `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SECRET_KEY`.
 * Never import this module into client components.
 */
export function getSupabaseServerClient(): SupabaseClient | null {
  if (serverClient) return serverClient
  const url = normalizeSupabaseUrl(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)?.trim()
  if (!url || !key) return null

  serverClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
  return serverClient
}

export type LiveClassroomRow = {
  classroom_id: string
  coach_id: string
  fen: string
  arrows: Array<{ from: string; to: string }>
  active: boolean
  updated_at: string
}

export type LiveOnlineGameRow = {
  room_id: string
  host_color: 'white' | 'black'
  time_control: string
  initial_time_seconds: number
  increment_seconds: number
  white_player: string | null
  black_player: string | null
  white_name: string
  black_name: string
  fen: string
  pgn: string
  turn: 'white' | 'black'
  status: string
  winner: string | null
  white_time_remaining: number
  black_time_remaining: number
  since_ms: number | null
  draw_offer: string | null
  host_id: string | null
  challenger_id: string | null
  host_sdp: string | null
  challenger_sdp: string | null
  host_target: string | null
  challenger_target: string | null
  updated_at: string
}

export type LiveOnlineGameAuthRow = {
  room_id: string
  host_key: string | null
  challenger_key: string | null
  host_guest: string | null
  challenger_guest: string | null
  host_grace_used: boolean
  challenger_grace_used: boolean
  event_id: string | null
  updated_at: string
}

export type LiveSimulBoardRow = {
  simul_id: string
  board_key: string
  host_id: string
  host_name: string
  minutes: number
  opponent_id: string | null
  opponent_name: string | null
  fen: string
  pgn: string
  turn: 'white' | 'black'
  started_at: number | null
  white_ms: number
  black_ms: number
  result: '1-0' | '0-1' | '1/2-1/2' | null
  updated_at: string
}

/**
 * Checks whether a Supabase PostgREST error indicates the realtime schema has not been applied yet.
 */
export function isMissingRealtimeTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    Boolean(error.message && /does not exist|schema cache/i.test(error.message))
  )
}
