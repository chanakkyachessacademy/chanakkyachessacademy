import { getCurrentUser } from '@/lib/auth'
import { simulMove, simulPosition, type Side, type SimulBoard, type SimulBoardView } from '@/lib/chess/simul'
import { findInvitedSimulBoard } from '@/lib/chess/simul-board-access'
import {
  getLiveSimulBoardFromPostgres,
  updateLiveSimulBoardInPostgres,
  upsertLiveSimulBoardInPostgres,
} from '@/lib/supabase/live-store'
import { isSupabasePostgresConfigured } from '@/lib/supabase/server'

type Context = { params: Promise<{ id: string; board: string }> }

function view(board: SimulBoard, hostName: string, minutes: number, side: Side | null): SimulBoardView {
  const now = Date.now()
  const { opponentId, ...position } = simulPosition(board, minutes, now)
  return { ...position, hostName, minutes, side, canJoin: !side && !opponentId, serverNow: now }
}

export async function GET(_request: Request, { params }: Context) {
  const user = await getCurrentUser()
  const { id, board } = await params
  const access = user && await findInvitedSimulBoard(id, board, user)
  if (!user || !access) return Response.json({ error: 'Board unavailable.' }, { status: 404 })
  const { event, match } = access

  if (isSupabasePostgresConfigured()) {
    const pgBoard = await getLiveSimulBoardFromPostgres(id, board)
    if (pgBoard) {
      const side = event.host === user.id ? 'white' : pgBoard.opponentId === user.id ? 'black' : null
      return Response.json(view(pgBoard, event.hostName, event.minutes, side), {
        headers: { 'Cache-Control': 'private, no-store' },
      })
    }
    const hostId = typeof event.host === 'string' ? event.host : event.host.id
    void upsertLiveSimulBoardInPostgres({
      simulId: id,
      hostId,
      hostName: event.hostName,
      minutes: event.minutes,
      board: match,
    })
  }

  const side = event.host === user.id ? 'white' : match.opponentId === user.id ? 'black' : null
  return Response.json(view(match, event.hostName, event.minutes, side), { headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request: Request, { params }: Context) {
  const user = await getCurrentUser()
  const { id, board } = await params
  if (!user || !/^[a-f0-9]{24}$/i.test(id) || !/^[a-f0-9]{24}$/i.test(board)) {
    return Response.json({ error: 'Board unavailable.' }, { status: 404 })
  }
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return Response.json({ error: 'Expected JSON.' }, { status: 415 })
  }
  const body = await request.json().catch(() => null)
  if (!body || !['join', 'move'].includes(body.action)) return Response.json({ error: 'Choose a board action.' }, { status: 400 })

  const pgConfigured = isSupabasePostgresConfigured()
  for (let retry = 0; retry < 4; retry++) {
    const access = await findInvitedSimulBoard(id, board, user)
    if (!access) return Response.json({ error: 'Board unavailable.' }, { status: 404 })
    const { boards, event, match, payload } = access

    let current = match
    let usingPostgres = false
    if (pgConfigured) {
      let pgBoard = await getLiveSimulBoardFromPostgres(id, board)
      if (!pgBoard) {
        const hostId = typeof event.host === 'string' ? event.host : event.host.id
        const seeded = await upsertLiveSimulBoardInPostgres({
          simulId: id,
          hostId,
          hostName: event.hostName,
          minutes: event.minutes,
          board: match,
        })
        if (seeded) pgBoard = await getLiveSimulBoardFromPostgres(id, board)
      }
      if (pgBoard) {
        current = pgBoard
        usingPostgres = true
      }
    }

    const side = event.host === user.id ? 'white' : current.opponentId === user.id ? 'black' : null
    const now = Date.now()
    let next: SimulBoard | null
    if (body.action === 'join') {
      if (side) return Response.json(view(current, event.hostName, event.minutes, side))
      if (current.opponentId) return Response.json({ error: 'This board already has an opponent.' }, { status: 409 })
      next = { ...current, opponentId: user.id, opponentName: user.name?.slice(0, 120) || 'Challenger', startedAt: now }
    } else {
      if (!side) return Response.json({ error: 'Join the board before moving.' }, { status: 403 })
      const { from, to, promotion, position } = body
      if (typeof from !== 'string' || !/^[a-h][1-8]$/.test(from) || typeof to !== 'string' || !/^[a-h][1-8]$/.test(to) ||
          (promotion != null && (typeof promotion !== 'string' || !/^[qrbn]$/.test(promotion)))) {
        return Response.json({ error: 'Enter a valid move.' }, { status: 400 })
      }
      if (position !== current.fen) return Response.json({ error: 'The board changed. Wait for the current position.' }, { status: 409 })
      next = simulMove(current, side, { from, to, promotion }, event.minutes, now)
      if (!next) return Response.json({ error: 'That move is unavailable.' }, { status: 400 })
    }

    if (usingPostgres) {
      const pgUpdated = await updateLiveSimulBoardInPostgres({
        simulId: id,
        boardKey: board,
        expectedFen: current.fen,
        expectedOpponentId: body.action === 'join' ? null : undefined,
        next,
      })
      if (pgUpdated) {
        // Persist snapshot to MongoDB on join, game completion, or every 15s during play.
        if (body.action === 'join' || next.result || now - Date.parse(event.updatedAt) >= 15_000) {
          void payload.db.updateOne({
            collection: 'simuls',
            where: { id: { equals: id } },
            data: {
              boards: boards.map((item) => (item.key === board ? next : item)),
              updatedAt: new Date(Math.max(now, Date.parse(event.updatedAt) + 1)).toISOString(),
            },
          })
        }
        return Response.json(view(next, event.hostName, event.minutes, side ?? 'black'))
      }
      continue
    }

    const saved = await payload.db.updateOne({
      collection: 'simuls',
      where: { id: { equals: id }, updatedAt: { equals: event.updatedAt } },
      data: {
        boards: boards.map((item) => item.key === board ? next : item),
        updatedAt: new Date(Math.max(now, Date.parse(event.updatedAt) + 1)).toISOString(),
      },
    })
    if (saved) return Response.json(view(next, event.hostName, event.minutes, side ?? 'black'))
  }
  return Response.json({ error: 'The exhibition is busy. Try again.' }, { status: 409 })
}
