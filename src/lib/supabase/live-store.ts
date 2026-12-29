import type { Classroom, OnlineGame } from '@/payload-types'
import type { SimulBoard } from '@/lib/chess/simul'
import {
  getSupabaseServerClient,
  isMissingRealtimeTableError,
  type LiveClassroomRow,
  type LiveOnlineGameAuthRow,
  type LiveOnlineGameRow,
  type LiveSimulBoardRow,
} from './server'

export type ClassroomBoardSnapshot = {
  fen: string
  arrows: Array<{ from: string; to: string }>
  updatedAt: string
  active: boolean
}

function toIso(ts: string): string {
  const parsed = Date.parse(ts)
  return Number.isNaN(parsed) ? ts : new Date(parsed).toISOString()
}

export async function getLiveClassroomFromPostgres(
  classroomId: string,
): Promise<(ClassroomBoardSnapshot & { coachId: string }) | null> {
  const supabase = getSupabaseServerClient()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('live_classrooms')
    .select('classroom_id, coach_id, fen, arrows, active, updated_at')
    .eq('classroom_id', classroomId)
    .maybeSingle<LiveClassroomRow>()

  if (error) {
    if (!isMissingRealtimeTableError(error)) {
      console.warn('[Supabase Postgres] getLiveClassroom error:', error.message)
    }
    return null
  }
  if (!data) return null

  return {
    coachId: data.coach_id,
    fen: data.fen,
    arrows: Array.isArray(data.arrows) ? data.arrows : [],
    updatedAt: toIso(data.updated_at),
    active: Boolean(data.active),
  }
}

export async function upsertLiveClassroomInPostgres(
  room: Pick<Classroom, 'id' | 'coach' | 'fen' | 'arrows' | 'active' | 'updatedAt'>,
): Promise<boolean> {
  const supabase = getSupabaseServerClient()
  if (!supabase) return false

  const coachId = typeof room.coach === 'string' ? room.coach : room.coach?.id || ''
  const { error } = await supabase.from('live_classrooms').upsert(
    {
      classroom_id: room.id,
      coach_id: coachId,
      fen: room.fen,
      arrows: (room.arrows ?? []).map(({ from, to }) => ({ from, to })),
      active: Boolean(room.active),
      updated_at: toIso(room.updatedAt),
    },
    { onConflict: 'classroom_id' },
  )

  if (error) {
    if (!isMissingRealtimeTableError(error)) {
      console.warn('[Supabase Postgres] upsertLiveClassroom error:', error.message)
    }
    return false
  }
  return true
}

export async function updateLiveClassroomInPostgres(params: {
  classroomId: string
  coachId?: string
  expectedUpdatedAt: string
  fen: string
  arrows: Array<{ from: string; to: string }>
  nextUpdatedAt: string
}): Promise<{ updated: boolean; conflict?: ClassroomBoardSnapshot }> {
  const supabase = getSupabaseServerClient()
  if (!supabase) return { updated: false }

  let query = supabase
    .from('live_classrooms')
    .update({
      fen: params.fen,
      arrows: params.arrows,
      updated_at: toIso(params.nextUpdatedAt),
    })
    .eq('classroom_id', params.classroomId)
    .eq('updated_at', toIso(params.expectedUpdatedAt))

  if (params.coachId) {
    query = query.eq('coach_id', params.coachId)
  }

  const { data, error } = await query.select('classroom_id').maybeSingle()
  if (error) {
    if (!isMissingRealtimeTableError(error)) {
      console.warn('[Supabase Postgres] updateLiveClassroom error:', error.message)
    }
    return { updated: false }
  }
  if (data) return { updated: true }

  const latest = await getLiveClassroomFromPostgres(params.classroomId)
  if (!latest) return { updated: false }
  return {
    updated: false,
    conflict: {
      fen: latest.fen,
      arrows: latest.arrows,
      updatedAt: latest.updatedAt,
      active: latest.active,
    },
  }
}

export type LiveGameState = {
  roomId: string
  hostColor: 'white' | 'black'
  timeControl: string
  initialTimeSeconds: number
  incrementSeconds: number
  whitePlayer: string | null
  blackPlayer: string | null
  whiteName: string
  blackName: string
  fen: string
  pgn: string
  turn: 'white' | 'black'
  status: string
  winner: string | null
  whiteTimeRemaining: number
  blackTimeRemaining: number
  sinceMs: number | null
  drawOffer: string | null
  hostId: string | null
  challengerId: string | null
  hostSDP: string | null
  challengerSDP: string | null
  hostTarget: string | null
  challengerTarget: string | null
  auth: {
    hostKey: string | null
    challengerKey: string | null
    hostGuest: string | null
    challengerGuest: string | null
    hostGraceUsed: boolean
    challengerGraceUsed: boolean
    eventId: string | null
  }
}

function mapGameRow(row: LiveOnlineGameRow, auth: LiveOnlineGameAuthRow | null): LiveGameState {
  return {
    roomId: row.room_id,
    hostColor: row.host_color,
    timeControl: row.time_control,
    initialTimeSeconds: row.initial_time_seconds,
    incrementSeconds: row.increment_seconds,
    whitePlayer: row.white_player,
    blackPlayer: row.black_player,
    whiteName: row.white_name,
    blackName: row.black_name,
    fen: row.fen,
    pgn: row.pgn,
    turn: row.turn,
    status: row.status,
    winner: row.winner,
    whiteTimeRemaining: row.white_time_remaining,
    blackTimeRemaining: row.black_time_remaining,
    sinceMs: row.since_ms,
    drawOffer: row.draw_offer,
    hostId: row.host_id,
    challengerId: row.challenger_id,
    hostSDP: row.host_sdp,
    challengerSDP: row.challenger_sdp,
    hostTarget: row.host_target,
    challengerTarget: row.challenger_target,
    auth: {
      hostKey: auth?.host_key ?? null,
      challengerKey: auth?.challenger_key ?? null,
      hostGuest: auth?.host_guest ?? null,
      challengerGuest: auth?.challenger_guest ?? null,
      hostGraceUsed: Boolean(auth?.host_grace_used),
      challengerGraceUsed: Boolean(auth?.challenger_grace_used),
      eventId: auth?.event_id ?? null,
    },
  }
}

export async function seedLiveGameInPostgres(game: OnlineGame): Promise<boolean> {
  const supabase = getSupabaseServerClient()
  if (!supabase) return false

  const sig = (game.signaling || {}) as Record<string, unknown>
  const whiteId = typeof game.whitePlayer === 'string' ? game.whitePlayer : game.whitePlayer?.id ?? null
  const blackId = typeof game.blackPlayer === 'string' ? game.blackPlayer : game.blackPlayer?.id ?? null

  const { error: gameErr } = await supabase.from('live_online_games').upsert(
    {
      room_id: game.roomId,
      host_color: game.hostColor === 'black' ? 'black' : 'white',
      time_control: game.timeControl,
      initial_time_seconds: game.initialTimeSeconds ?? 600,
      increment_seconds: game.incrementSeconds ?? 0,
      white_player: whiteId,
      black_player: blackId,
      white_name: game.whiteName || 'White Player',
      black_name: game.blackName || 'Waiting for opponent...',
      fen: game.fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      pgn: game.pgn || '',
      turn: game.turn === 'black' ? 'black' : 'white',
      status: game.status || 'waiting',
      winner: game.winner ?? null,
      white_time_remaining: game.whiteTimeRemaining ?? game.initialTimeSeconds ?? 600,
      black_time_remaining: game.blackTimeRemaining ?? game.initialTimeSeconds ?? 600,
      since_ms: typeof sig.since === 'number' ? sig.since : sig.since ? Number(sig.since) : null,
      draw_offer: typeof sig.draw === 'string' ? sig.draw : null,
      host_id: typeof sig.hostId === 'string' ? sig.hostId : null,
      challenger_id: typeof sig.challengerId === 'string' ? sig.challengerId : null,
      host_sdp: typeof sig.hostSDP === 'string' ? sig.hostSDP : null,
      challenger_sdp: typeof sig.challengerSDP === 'string' ? sig.challengerSDP : null,
      host_target: typeof sig.hostTarget === 'string' ? sig.hostTarget : null,
      challenger_target: typeof sig.challengerTarget === 'string' ? sig.challengerTarget : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'room_id' },
  )

  if (gameErr) {
    if (!isMissingRealtimeTableError(gameErr)) {
      console.warn('[Supabase Postgres] seedLiveGame error:', gameErr.message)
    }
    return false
  }

  const { error: authErr } = await supabase.from('live_online_game_auth').upsert(
    {
      room_id: game.roomId,
      host_key: typeof sig.host === 'string' ? sig.host : null,
      challenger_key: typeof sig.challenger === 'string' ? sig.challenger : null,
      host_guest: typeof sig.hostGuest === 'string' ? sig.hostGuest : null,
      challenger_guest: typeof sig.challengerGuest === 'string' ? sig.challengerGuest : null,
      host_grace_used: Boolean(sig.hostGraceUsed),
      challenger_grace_used: Boolean(sig.challengerGraceUsed),
      event_id: typeof sig.event === 'string' ? sig.event : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'room_id' },
  )

  if (authErr) {
    if (!isMissingRealtimeTableError(authErr)) {
      console.warn('[Supabase Postgres] seedLiveGameAuth error:', authErr.message)
    }
    return false
  }
  return true
}

export async function getLiveGameFromPostgres(roomId: string): Promise<LiveGameState | null> {
  const supabase = getSupabaseServerClient()
  if (!supabase) return null

  const [{ data: gameRow, error: gameErr }, { data: authRow, error: authErr }] = await Promise.all([
    supabase
      .from('live_online_games')
      .select('*')
      .eq('room_id', roomId)
      .maybeSingle<LiveOnlineGameRow>(),
    supabase
      .from('live_online_game_auth')
      .select('*')
      .eq('room_id', roomId)
      .maybeSingle<LiveOnlineGameAuthRow>(),
  ])

  if (gameErr || authErr) {
    const err = gameErr || authErr
    if (err && !isMissingRealtimeTableError(err)) {
      console.warn('[Supabase Postgres] getLiveGame error:', err.message)
    }
    return null
  }
  if (!gameRow) return null
  return mapGameRow(gameRow, authRow ?? null)
}

export async function updateLiveGameInPostgres(params: {
  roomId: string
  gameWhere: Record<string, unknown>
  authWhere: Record<string, unknown>
  gamePatch: Record<string, unknown>
  authPatch: Record<string, unknown>
}): Promise<boolean> {
  const supabase = getSupabaseServerClient()
  if (!supabase) return false

  if (Object.keys(params.authPatch).length > 0 || Object.keys(params.authWhere).length > 0) {
    let authQuery = supabase
      .from('live_online_game_auth')
      .update({ ...params.authPatch, updated_at: new Date().toISOString() })
      .eq('room_id', params.roomId)

    for (const [col, val] of Object.entries(params.authWhere)) {
      authQuery = val === null ? authQuery.is(col, null) : authQuery.eq(col, val)
    }
    const { data: authUpdated, error: authErr } = await authQuery.select('room_id')
    if (authErr || !authUpdated?.length) return false
  }

  if (Object.keys(params.gamePatch).length > 0) {
    let gameQuery = supabase
      .from('live_online_games')
      .update({ ...params.gamePatch, updated_at: new Date().toISOString() })
      .eq('room_id', params.roomId)

    for (const [col, val] of Object.entries(params.gameWhere)) {
      gameQuery = val === null ? gameQuery.is(col, null) : gameQuery.eq(col, val)
    }
    const { data: gameUpdated, error: gameErr } = await gameQuery.select('room_id')
    if (gameErr || !gameUpdated?.length) return false
  }

  return true
}

export async function getLiveSimulBoardFromPostgres(
  simulId: string,
  boardKey: string,
): Promise<SimulBoard | null> {
  const supabase = getSupabaseServerClient()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('live_simul_boards')
    .select('*')
    .eq('simul_id', simulId)
    .eq('board_key', boardKey)
    .maybeSingle<LiveSimulBoardRow>()

  if (error) {
    if (!isMissingRealtimeTableError(error)) {
      console.warn('[Supabase Postgres] getLiveSimulBoard error:', error.message)
    }
    return null
  }
  if (!data) return null

  return {
    key: data.board_key,
    opponentId: data.opponent_id ?? undefined,
    opponentName: data.opponent_name ?? undefined,
    fen: data.fen,
    pgn: data.pgn,
    turn: data.turn,
    startedAt: data.started_at ?? undefined,
    whiteMs: data.white_ms,
    blackMs: data.black_ms,
    result: data.result ?? undefined,
  }
}

export async function upsertLiveSimulBoardInPostgres(params: {
  simulId: string
  hostId: string
  hostName: string
  minutes: number
  board: SimulBoard
}): Promise<boolean> {
  const supabase = getSupabaseServerClient()
  if (!supabase) return false

  const { error } = await supabase.from('live_simul_boards').upsert(
    {
      simul_id: params.simulId,
      board_key: params.board.key,
      host_id: params.hostId,
      host_name: params.hostName,
      minutes: params.minutes,
      opponent_id: params.board.opponentId ?? null,
      opponent_name: params.board.opponentName ?? null,
      fen: params.board.fen,
      pgn: params.board.pgn,
      turn: params.board.turn,
      started_at: params.board.startedAt ?? null,
      white_ms: params.board.whiteMs,
      black_ms: params.board.blackMs,
      result: params.board.result ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'simul_id,board_key' },
  )

  if (error) {
    if (!isMissingRealtimeTableError(error)) {
      console.warn('[Supabase Postgres] upsertLiveSimulBoard error:', error.message)
    }
    return false
  }
  return true
}

export async function updateLiveSimulBoardInPostgres(params: {
  simulId: string
  boardKey: string
  expectedFen: string
  expectedOpponentId?: string | null
  next: SimulBoard
}): Promise<boolean> {
  const supabase = getSupabaseServerClient()
  if (!supabase) return false

  let query = supabase
    .from('live_simul_boards')
    .update({
      opponent_id: params.next.opponentId ?? null,
      opponent_name: params.next.opponentName ?? null,
      fen: params.next.fen,
      pgn: params.next.pgn,
      turn: params.next.turn,
      started_at: params.next.startedAt ?? null,
      white_ms: params.next.whiteMs,
      black_ms: params.next.blackMs,
      result: params.next.result ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('simul_id', params.simulId)
    .eq('board_key', params.boardKey)
    .eq('fen', params.expectedFen)

  if (params.expectedOpponentId !== undefined) {
    query =
      params.expectedOpponentId === null
        ? query.is('opponent_id', null)
        : query.eq('opponent_id', params.expectedOpponentId)
  }

  const { data, error } = await query.select('board_key')
  if (error) {
    if (!isMissingRealtimeTableError(error)) {
      console.warn('[Supabase Postgres] updateLiveSimulBoard error:', error.message)
    }
    return false
  }
  return Boolean(data?.length)
}
