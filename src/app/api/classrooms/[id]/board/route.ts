import { meetingReady } from '@/lib/classroom-video'
import {
  claimTurn,
  recordBoard,
  teaching,
  lessonState,
  lessonAction,
  legalMove,
} from '@/lib/live-lesson'
import { getPortal } from '@/lib/portal'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { validateClassroomFen } from '@/lib/chess/fen-utils'
import {
  getLiveClassroomFromPostgres,
  updateLiveClassroomInPostgres,
  upsertLiveClassroomInPostgres,
} from '@/lib/supabase/live-store'
import { isSupabasePostgresConfigured } from '@/lib/supabase/server'
import type { Classroom } from '@/payload-types'

function state(room: Classroom) {
  return {
    fen: room.fen,
    arrows: room.arrows ?? [],
    updatedAt: room.updatedAt,
    active: Boolean(room.active),
  }
}

async function load(id: string) {
  const user = await getCurrentUser()
  if (!user || !/^[a-f0-9]{24}$/i.test(id)) return null
  const payload = await getPayload({ config })
  const room = await payload.findByID({
    collection: 'classrooms',
    id,
    user,
    overrideAccess: false,
    depth: 0,
    disableErrors: true,
  })
  return room && (!room.active || meetingReady(room)) ? { room, payload, user } : null
}

type Context = { params: Promise<{ id: string }> }

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params
  const result = await load(id)
  if (!result) return Response.json({ error: 'Classroom unavailable.' }, { status: 404 })

  const [board, lesson] = await Promise.all([currentBoard(result.room), lessonState(result)])
  return Response.json({ ...board, lesson }, { headers: { 'Cache-Control': 'private, no-store' } })
}

async function currentBoard(room: Classroom) {
  if (isSupabasePostgresConfigured()) {
    const pg = await getLiveClassroomFromPostgres(room.id)
    if (pg && Date.parse(pg.updatedAt) >= Date.parse(room.updatedAt)) {
      return {
        fen: pg.fen,
        arrows: pg.arrows,
        updatedAt: pg.updatedAt,
        active: Boolean(room.active),
      }
    }
    void upsertLiveClassroomInPostgres(room)
  }
  return state(room)
}

export async function POST(request: Request, { params }: Context) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json')
    return Response.json({}, { status: 415 })
  const result = await load((await params).id)
  const body = await request.json().catch(() => null)
  if (
    !result ||
    (!result.room.active && !(teaching(result) && ['recap', 'replay'].includes(body?.action)))
  )
    return Response.json({ error: 'Class is closed.' }, { status: 404 })
  if (!body || typeof body.action !== 'string') return Response.json({}, { status: 400 })
  return lessonAction(
    result,
    body,
    body.action === 'start' ? await currentBoard(result.room) : result.room,
  )
}

export async function PATCH(request: Request, { params }: Context) {
  // A JSON request is required so a cross-site HTML form cannot mutate a classroom.
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return Response.json({ error: 'Expected JSON.' }, { status: 415 })
  }
  const { id } = await params
  const result = await load(id)
  if (!result) return Response.json({ error: 'Classroom unavailable.' }, { status: 404 })
  const { room, payload, user } = result
  const body = await request.json().catch(() => null)
  if (!teaching(result)) {
    if (!room.active || getPortal(user) !== 'student' || !(await lessonState(result)).canMove) {
      return Response.json({ error: 'Ask your coach for board control.' }, { status: 403 })
    }
    const current = await currentBoard(room)
    const move = legalMove(current.fen, body?.move)
    if (!move || body.updatedAt !== current.updatedAt)
      return Response.json({ error: 'Choose a legal move on the latest board.' }, { status: 409 })
    if (!(await claimTurn(result, current.fen)))
      return Response.json({ error: 'Board control expired or wrong side.' }, { status: 403 })
    body.fen = move.fen
    body.arrows = []
  }
  if (
    !body ||
    typeof body.fen !== 'string' ||
    !validateClassroomFen(body.fen) ||
    !Array.isArray(body.arrows) ||
    body.arrows.length > 20 ||
    !body.arrows.every(
      (arrow: unknown) =>
        arrow &&
        typeof arrow === 'object' &&
        'from' in arrow &&
        'to' in arrow &&
        typeof arrow.from === 'string' &&
        /^[a-h][1-8]$/.test(arrow.from) &&
        typeof arrow.to === 'string' &&
        /^[a-h][1-8]$/.test(arrow.to),
    )
  ) {
    return Response.json({ error: 'Choose a valid position and arrows.' }, { status: 400 })
  }

  const arrows = body.arrows.map(({ from, to }: { from: string; to: string }) => ({ from, to }))
  const pgConfigured = isSupabasePostgresConfigured()
  let pgRoom = pgConfigured ? await getLiveClassroomFromPostgres(id) : null
  if (pgConfigured && !pgRoom) {
    const seeded = await upsertLiveClassroomInPostgres(room)
    if (seeded) pgRoom = await getLiveClassroomFromPostgres(id)
  }

  const authoritativeUpdatedAt =
    pgRoom && Date.parse(pgRoom.updatedAt) >= Date.parse(room.updatedAt)
      ? pgRoom.updatedAt
      : room.updatedAt

  if (body.updatedAt !== authoritativeUpdatedAt) {
    const board =
      pgRoom && Date.parse(pgRoom.updatedAt) >= Date.parse(room.updatedAt)
        ? {
            fen: pgRoom.fen,
            arrows: pgRoom.arrows,
            updatedAt: pgRoom.updatedAt,
            active: Boolean(room.active),
          }
        : state(room)
    return Response.json(
      { error: 'The board changed. Reload the board and try again.', board },
      { status: 409 },
    )
  }

  const next = {
    fen: body.fen as string,
    arrows,
    updatedAt: new Date(Math.max(Date.now(), Date.parse(authoritativeUpdatedAt) + 1)).toISOString(),
  }

  async function success(previous: string) {
    await recordBoard(result!, previous, next.fen).catch(() =>
      payload.logger.warn('Class replay unavailable'),
    )
    return Response.json({ ...next, active: Boolean(room.active) })
  }
  if (pgConfigured && pgRoom) {
    const pgUpdate = await updateLiveClassroomInPostgres({
      classroomId: id,
      coachId: user.roles.includes('admin') ? undefined : String(room.coach),
      expectedUpdatedAt: authoritativeUpdatedAt,
      fen: next.fen,
      arrows: next.arrows,
      nextUpdatedAt: next.updatedAt,
    })
    if (pgUpdate.conflict) {
      return Response.json(
        {
          error: 'The board changed. Reload the board and try again.',
          board: { ...pgUpdate.conflict, active: Boolean(room.active) },
        },
        { status: 409 },
      )
    }
    if (pgUpdate.updated) {
      // Persist snapshot to MongoDB less frequently (every 15s) so live coaching edits don't hammer Atlas M0.
      if (Date.now() - Date.parse(room.updatedAt) >= 15_000) {
        void payload.db.updateOne({
          collection: 'classrooms',
          where: { id: { equals: id } },
          data: next,
        })
      }
      return success(pgRoom.fen)
    }
  }

  // Fallback: atomic version check against MongoDB when Postgres is not configured.
  const saved = await payload.db.updateOne({
    collection: 'classrooms',
    where: {
      id: { equals: id },
      updatedAt: { equals: room.updatedAt },
      ...(user.roles.includes('admin') ? {} : { coach: { equals: room.coach } }),
    },
    data: next,
  })
  if (!saved) {
    const current = await load(id)
    return Response.json(
      {
        error: 'The board changed. Reload the board and try again.',
        board: current ? state(current.room) : undefined,
      },
      { status: 409 },
    )
  }
  return success(room.fen)
}
