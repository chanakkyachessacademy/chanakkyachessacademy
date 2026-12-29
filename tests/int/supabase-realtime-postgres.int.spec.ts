import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isMissingRealtimeTableError, normalizeSupabaseUrl } from '@/lib/supabase/server'
import {
  getLiveClassroomFromPostgres,
  getLiveGameFromPostgres,
  getLiveSimulBoardFromPostgres,
  updateLiveClassroomInPostgres,
  updateLiveGameInPostgres,
  updateLiveSimulBoardInPostgres,
} from '@/lib/supabase/live-store'

describe('Supabase Postgres Realtime Store', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    process.env = { ...originalEnv }
    vi.restoreAllMocks()
  })

  it('normalizes Supabase URLs even when /rest/v1/ suffix is pasted', () => {
    expect(normalizeSupabaseUrl('https://nrbxhdfwoowvolfiaczg.supabase.co/rest/v1/')).toBe(
      'https://nrbxhdfwoowvolfiaczg.supabase.co',
    )
    expect(normalizeSupabaseUrl('  https://szrrodzwdfdhbwomhmxh.supabase.co  ')).toBe(
      'https://szrrodzwdfdhbwomhmxh.supabase.co',
    )
    expect(normalizeSupabaseUrl('not-a-url')).toBeNull()
    expect(normalizeSupabaseUrl('')).toBeNull()
  })

  it('detects missing table errors cleanly for safe fallback to MongoDB', () => {
    expect(isMissingRealtimeTableError({ code: '42P01', message: 'relation does not exist' })).toBe(true)
    expect(isMissingRealtimeTableError({ code: 'PGRST205', message: 'Could not find the table in schema cache' })).toBe(true)
    expect(isMissingRealtimeTableError({ code: '23505', message: 'duplicate key value' })).toBe(false)
    expect(isMissingRealtimeTableError(null)).toBe(false)
  })

  it('returns null/false gracefully when SUPABASE_SERVICE_ROLE_KEY is unset', async () => {
    delete process.env.SUPABASE_SERVICE_ROLE_KEY
    delete process.env.SUPABASE_SECRET_KEY

    expect(await getLiveClassroomFromPostgres('64f000000000000000000001')).toBeNull()
    expect(await getLiveGameFromPostgres('spar-test123456')).toBeNull()
    expect(await getLiveSimulBoardFromPostgres('64f000000000000000000001', '64f000000000000000000002')).toBeNull()

    const classroomRes = await updateLiveClassroomInPostgres({
      classroomId: '64f000000000000000000001',
      expectedUpdatedAt: '2026-12-24T00:00:00.000Z',
      fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
      arrows: [],
      nextUpdatedAt: '2026-12-24T00:00:05.000Z',
    })
    expect(classroomRes).toEqual({ updated: false })

    const gameRes = await updateLiveGameInPostgres({
      roomId: 'spar-test123456',
      gameWhere: { status: 'active' },
      authWhere: {},
      gamePatch: { turn: 'black' },
      authPatch: {},
    })
    expect(gameRes).toBe(false)

    const simulRes = await updateLiveSimulBoardInPostgres({
      simulId: '64f000000000000000000001',
      boardKey: '64f000000000000000000002',
      expectedFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      next: {
        key: '64f000000000000000000002',
        fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
        pgn: '1. e4',
        turn: 'black',
        whiteMs: 300000,
        blackMs: 300000,
      },
    })
    expect(simulRes).toBe(false)
  })

  it('performs atomic classroom update and conflict detection against mocked Supabase client', async () => {
    const maybeSingleMock = vi
      .fn()
      // 1st call: update succeeds
      .mockResolvedValueOnce({ data: { classroom_id: 'c1' }, error: null })
      // 2nd call: update detects version conflict (no row matched)
      .mockResolvedValueOnce({ data: null, error: null })
      // 3rd call: fetch latest row for conflict payload
      .mockResolvedValueOnce({
        data: {
          classroom_id: 'c1',
          coach_id: 'coach1',
          fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
          arrows: [{ from: 'e2', to: 'e4' }],
          active: true,
          updated_at: '2026-12-24T00:00:05.000+00:00',
        },
        error: null,
      })

    const eqChain: Record<string, unknown> = {
      eq: vi.fn(() => eqChain),
      select: vi.fn(() => ({ maybeSingle: maybeSingleMock })),
      maybeSingle: maybeSingleMock,
    }
    const fakeClient = {
      from: vi.fn(() => ({
        update: vi.fn(() => eqChain),
        select: vi.fn(() => eqChain),
      })),
    }

    vi.doMock('@/lib/supabase/server', async (orig) => {
      const actual = await orig<typeof import('@/lib/supabase/server')>()
      return {
        ...actual,
        getSupabaseServerClient: () => fakeClient as never,
      }
    })

    const { updateLiveClassroomInPostgres: updateMocked } = await import('@/lib/supabase/live-store')

    const first = await updateMocked({
      classroomId: 'c1',
      coachId: 'coach1',
      expectedUpdatedAt: '2026-12-24T00:00:00.000Z',
      fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
      arrows: [{ from: 'e2', to: 'e4' }],
      nextUpdatedAt: '2026-12-24T00:00:05.000Z',
    })
    expect(first).toEqual({ updated: true })

    const stale = await updateMocked({
      classroomId: 'c1',
      coachId: 'coach1',
      expectedUpdatedAt: '2026-12-24T00:00:00.000Z',
      fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1',
      arrows: [],
      nextUpdatedAt: '2026-12-24T00:00:06.000Z',
    })
    expect(stale.updated).toBe(false)
    expect(stale.conflict).toEqual({
      fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
      arrows: [{ from: 'e2', to: 'e4' }],
      updatedAt: '2026-12-24T00:00:05.000Z',
      active: true,
    })
  })
})
