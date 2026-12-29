import { Chess } from 'chess.js'
import { createHash, randomUUID } from 'node:crypto'
import type { Payload } from 'payload'
import type { Classroom, User } from '@/payload-types'
import { coachRosterSummaries, rosterId } from './coach-roster'
import { getPortal } from './portal'

import { answers, variation } from './chess/class-questions'
import { DEFAULT_POSITION } from 'chess.js'
type Match = { id: string; white: string; black: string; fen: string; ply: number; result: string }
type Seat = {
  signal?: string
  signalAt?: number
  attempts?: number
  name: string
  joined: number
  points: number
}
type Answer = { move: string; correct: boolean }
type Round = {
  id: string
  fen: string
  solution: string
  end: number
  started?: number
  prompt?: string
  choices?: string[]
  answers: Record<string, Answer>
  assigned?: number
}
type Session = {
  _id: string
  seats?: Record<string, Seat>
  control?: string
  round?: Round
  mode?: string
  mask?: string
  matches?: Match[]
  questions?: number
  recap?: string
  replay?: string[]
  history?: { fen: string; solution: string; prompt?: string; wrong: string[]; skipped: string[] }[]
}
export type RoomContext = { payload: Payload; room: Classroom; user: User }

export function teaching({ user, room }: RoomContext) {
  return user.roles.includes('admin') || (user.roles.includes('coach') && room.coach === user.id)
}

// Private Mongo documents never enter the public classroom REST or GraphQL responses.
// Use the existing adapter connection and Mongo's unique _id index for all session reads.
function sessions({ payload }: RoomContext) {
  return payload.db.collections.classrooms.db.db!.collection<Session>('live_lesson_sessions')
}
function key({ room }: RoomContext) {
  return room.id + ':' + (room.liveSession || 'initial')
}

export async function lessonState(ctx: RoomContext) {
  const session = await sessions(ctx).findOne(
    { _id: key(ctx) },
    { projection: { history: 0, replay: 0 } },
  )
  const coach = teaching(ctx)
  const me = ctx.user.id
  const round = session?.round
  const now = Date.now()
  const seats = session?.seats ?? {}
  const entries = Object.entries(seats).sort(
    (a, b) => b[1].points - a[1].points || a[1].joined - b[1].joined,
  )
  let rank = 1
  const standings = entries.map(([id, seat], i) => {
    if (i && seat.points !== entries[i - 1][1].points) rank = i + 1
    return { ...seat, id, rank, answer: round?.answers[id] }
  })
  const own = standings.find((s) => s.id === me)
  return {
    now,
    mode: session?.mode || 'both',
    mask: session?.mask || 'normal',
    recap: session?.recap,
    signal: own?.signal,
    questions: session?.questions || 0,
    matches: (session?.matches || [])
      .filter((m) => coach || m.white === me || m.black === me)
      .map((m) => ({
        id: m.id,
        fen: m.fen,
        ply: m.ply,
        result: m.result,
        white: coach ? seats[m.white]?.name : 'White',
        black: coach ? seats[m.black]?.name : 'Black',
        side: me === m.white ? 'w' : me === m.black ? 'b' : '',
      })),
    control: coach ? session?.control : undefined,
    canMove: !coach && session?.control === me,
    attended: Boolean(own),
    points: own?.points ?? 0,
    rank: own?.rank,
    count: entries.length,
    standings: coach ? standings : [],
    round: round && {
      started: round.started,
      prompt: round.prompt,
      choices: round.choices,
      review: round.end <= now ? counts(round.answers) : undefined,
      id: round.id,
      fen: round.fen,
      end: round.end,
      assigned: round.assigned,
      answer: round.answers[me],
      solution: coach || round.end <= now ? round.solution : undefined,
    },
  }
}
function counts(items: Round['answers']) {
  const totals = new Map<string, number>()
  for (const { move } of Object.values(items)) totals.set(move, (totals.get(move) || 0) + 1)
  return Array.from(totals, ([move, count]) => ({ move, count })).sort((a, b) => b.count - a.count)
}

export async function recordBoard(ctx: RoomContext, previous: string, fen: string) {
  if (!ctx.room.active || fen === previous) return
  await sessions(ctx).updateOne(
    { _id: key(ctx) },
    [
      {
        $set: {
          replay: {
            $slice: [{ $concatArrays: [{ $ifNull: ['$replay', [previous]] }, [fen]] }, -200],
          },
        },
      },
    ],
    { upsert: true },
  )
}
export async function claimTurn(ctx: RoomContext, fen: string) {
  const db = sessions(ctx)
  const control = ctx.user.id
  const _id = key(ctx)
  const side = fen.split(' ')[1]
  const once = await db.updateOne({ _id, control, mode: 'once' }, { $unset: { control: '' } })
  return (
    once.matchedCount ||
    Boolean(
      await db.findOne(
        { _id, control, $or: [{ mode: { $in: ['both', side] } }, { mode: { $exists: false } }] },
        { projection: { _id: 1 } },
      ),
    )
  )
}

export type LessonState = Awaited<ReturnType<typeof lessonState>>

const error = (message: string, status = 400) => Response.json({ error: message }, { status })
export function legalMove(fen: string, input: unknown) {
  if (typeof input !== 'string' || !input.trim() || input.length > 16) return
  try {
    const game = new Chess(fen)
    const move = game.move(input.trim())
    if (!move.from || move.san === '--') return
    return { san: move.san, fen: game.fen() }
  } catch {
    return
  }
}

export type ClassReport = {
  _id: string
  title: string
  note: string
  joined: number
  points: number
  attempts: number
  questions: number
  review: { fen: string; solution: string; prompt?: string }[]
}
function summary(round: Round, seats: Record<string, Seat>) {
  return {
    fen: round.fen,
    solution: round.solution,
    prompt: round.prompt,
    wrong: Object.keys(round.answers).filter((id) => !round.answers[id].correct),
    skipped: Object.keys(seats).filter((id) => !round.answers[id] && seats[id].joined <= round.end),
  }
}

export async function lessonAction(
  ctx: RoomContext,
  body: Record<string, unknown>,
  board: { fen: string; updatedAt: string },
) {
  const { room, user, payload } = ctx
  const db = sessions(ctx)
  const _id = key(ctx)
  const me = user.id
  const action = body.action
  const done = async () =>
    Response.json(await lessonState(ctx), { headers: { 'Cache-Control': 'private, no-store' } })
  if (getPortal(user) === 'student') {
    if (action === 'join') {
      // Set first attendance exactly once, including across reloads and concurrent tabs.
      await db.updateOne(
        { _id },
        [
          {
            $set: {
              ['seats.' + me]: {
                $ifNull: [
                  '$seats.' + me,
                  {
                    $literal: {
                      name: user.name || 'Student',
                      joined: Date.now(),
                      points: 0,
                    },
                  },
                ],
              },
            },
          },
        ],
        { upsert: true },
      )
      return done()
    }
    if (action === 'signal') {
      if (
        typeof body.value !== 'string' ||
        !['Raise hand', 'Repeat', 'Slower', 'Understood', ''].includes(body.value)
      )
        return error('Unknown signal.')
      const field = 'seats.' + me
      const saved = await db.updateOne(
        {
          _id,
          [field]: { $exists: true },
          $or: [
            { [field + '.signalAt']: { $exists: false } },
            { [field + '.signalAt']: { $lt: Date.now() - 1500 } },
          ],
        },
        { $set: { [field + '.signal']: body.value, [field + '.signalAt']: Date.now() } },
      )
      if (!saved.matchedCount) return error('Wait a moment before signalling again.', 429)
      return done()
    }
    if (action === 'practice') {
      const match = (await db.findOne({ _id }, { projection: { matches: 1 } }))?.matches?.find(
        (m) => m.id === body.match,
      )
      if (
        !match ||
        match.result ||
        match.ply !== body.ply ||
        me !== (match.fen.split(' ')[1] === 'w' ? match.white : match.black)
      )
        return error('Wait for your turn.', 409)
      const played = legalMove(match.fen, body.move)
      if (!played) return error('Choose a legal practice move.')
      const game = new Chess(played.fen)
      const result = game.isCheckmate()
        ? game.turn() === 'w'
          ? 'Black wins'
          : 'White wins'
        : game.isDraw()
          ? 'Draw'
          : ''
      const updated = await db.updateOne(
        { _id, matches: { $elemMatch: { id: match.id, ply: match.ply } } },
        {
          $set: { 'matches.$.fen': played.fen, 'matches.$.result': result },
          $inc: { 'matches.$.ply': 1 },
        },
      )
      if (!updated.matchedCount) return error('Practice board changed.', 409)
      return done()
    }
    if (action !== 'answer') return error('Coach access required.', 403)
    const round = (await db.findOne({ _id }, { projection: { round: 1 } }))?.round
    if (!round || round.id !== body.round || round.end <= Date.now())
      return error('Puzzle closed.', 409)
    const move = round.choices
      ? typeof body.move === 'string' && round.choices.includes(body.move)
        ? body.move
        : undefined
      : variation(round.fen, body.move)
    if (!move) return error('Choose a valid answer.')
    const correct = round.choices
      ? move === round.solution
      : round.solution.split(' | ').includes(move)
    const saved = await db.updateOne(
      {
        _id,
        'round.id': round.id,
        'round.end': { $gt: Date.now() },
        ['seats.' + me]: { $exists: true },
        ['round.answers.' + me]: { $exists: false },
      },
      {
        $set: { ['round.answers.' + me]: { move, correct } },
        $inc: { ['seats.' + me + '.attempts']: 1, ['seats.' + me + '.points']: correct ? 10 : 0 },
      },
    )
    if (!saved.matchedCount) return error('Already answered or time is up.', 409)
    return done()
  }
  if (!teaching(ctx)) return error('Coach access required.', 403)
  if (action === 'archive') {
    const id = body.student
    if (typeof id !== 'string' || !/^[a-f0-9]{24}$/.test(id) || room.coach !== me)
      return error('Choose a current student.', 403)
    const roster = await coachRosterSummaries(
      payload,
      user,
      room.batch && !room.student
        ? { batch: rosterId(room.batch) }
        : { ids: room.student ? [rosterId(room.student)] : (room.students ?? []).map(rosterId) },
    )
    if (!roster.some((s) => s.id === id)) return error('Student unavailable.', 403)
    // Resolve only the active roster member's current public profiles. No private archive export.
    const student = await payload.findByID({
      collection: 'users',
      id,
      overrideAccess: true,
      depth: 0,
      select: { chessProfiles: true },
    })
    const profiles = student.chessProfiles
    const sources = [
      { provider: 'lichess', username: profiles?.lichess },
      { provider: 'chess-com', username: profiles?.chessCom },
    ].filter((p) => p.username)
    if (!sources.length) return Response.json({ games: [] })
    const saved = await payload.db.collections['external-game-archives']
      .find({ owner: id, $or: sources }, { games: { $slice: 8 }, provider: 1 })
      .lean<{ provider: string; games?: { pgn?: string }[] }[]>()
    const games = saved.flatMap((row) =>
      (row.games || []).flatMap((g, i) =>
        typeof g.pgn === 'string' && g.pgn.length < 60000
          ? [
              {
                title:
                  (row.provider === 'lichess' ? 'Lichess' : 'Chess.com') + ' · Game ' + (i + 1),
                pgn: g.pgn,
              },
            ]
          : [],
      ),
    )
    return Response.json({ games }, { headers: { 'Cache-Control': 'private, no-store' } })
  }
  if (action === 'dismiss') {
    const id = String(body.student)
    if (!/^[a-f0-9]{24}$/.test(id)) return error('Invalid student')
    await db.updateOne(
      { _id, ['seats.' + id]: { $exists: true } },
      { $unset: { ['seats.' + id + '.signal']: '' } },
    )
    return done()
  }
  if (action === 'mask') {
    if (typeof body.mask !== 'string' || !['normal', 'pawns', 'blind'].includes(body.mask))
      return error('Invalid display')
    await db.updateOne({ _id }, { $set: { mask: body.mask } }, { upsert: true })
    return done()
  }
  if (action === 'pair') {
    const session = await db.findOne({ _id })
    const ids = Object.keys(session?.seats || {}).sort(
      (a, b) => session!.seats![a].joined - session!.seats![b].joined,
    )
    if (body.stop !== true && ids.length < 2) return error('Two attendees are required.')
    const matches: Match[] = []
    if (body.stop !== true) {
      for (let i = 0; i + 1 < ids.length; i += 2)
        matches.push({
          id: randomUUID(),
          white: ids[i],
          black: ids[i + 1],
          fen: DEFAULT_POSITION,
          ply: 0,
          result: '',
        })
    }
    const saved = await db.updateOne(
      { _id, ...(body.stop === true ? {} : { 'matches.0': { $exists: false } }) },
      { $set: { matches } },
    )
    if (!saved.matchedCount) return error('Refresh practice games.', 409)
    return done()
  }
  if (action === 'replay') {
    const session = await db.findOne({ _id }, { projection: { replay: 1 } })
    return Response.json(
      { frames: session?.replay || [] },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
  if (action === 'recap') {
    const session = await db.findOne({ _id })
    if (!session?.seats || !Object.keys(session.seats).length) return error('No attendees yet.')
    if (session.round && session.round.end > Date.now()) return error('End the puzzle first.')
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 1200) : ''
    const history = [
      ...(session.history || []),
      ...(session.round ? [summary(session.round, session.seats)] : []),
    ]
    const reports =
      payload.db.collections.classrooms.db.db!.collection<ClassReport>('class_reports')
    await reports.bulkWrite(
      Object.entries(session.seats).map(([student, seat]) => ({
        updateOne: {
          filter: { _id: student + ':' + _id },
          upsert: true,
          update: {
            $set: {
              title: room.title,
              note,
              joined: seat.joined,
              points: seat.points,
              attempts: seat.attempts || 0,
              questions: session.questions || 0,
              review: history
                .filter((item) => item.wrong.includes(student) || item.skipped.includes(student))
                .map(({ fen, solution, prompt }) => ({ fen, solution, prompt })),
            },
          },
        },
      })),
    )
    await db.updateOne({ _id }, { $set: { recap: note } })
    return done()
  }
  if (action === 'start') {
    const seconds = Number(body.seconds)
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 180) : ''
    const choices = Array.isArray(body.choices)
      ? body.choices.filter(
          (x): x is string => typeof x === 'string' && x.trim() !== '' && x.length <= 80,
        )
      : undefined
    if (
      choices &&
      (!prompt ||
        choices.length < 2 ||
        choices.length > 5 ||
        new Set(choices).size !== choices.length)
    )
      return error('Provide a question and 2–5 distinct choices.')
    if (choices && choices.some((x) => x.includes('|'))) return error('Avoid | in options.')
    const move = choices
      ? typeof body.move === 'string' && choices.includes(body.move)
        ? body.move
        : undefined
      : answers(board.fen, body.move)
    if (board.updatedAt !== body.updatedAt)
      return error('Board changed. Refresh before starting.', 409)
    if (!move || ![15, 30, 60, 120, 300].includes(seconds))
      return error('Choose a legal solution and time.')
    const round: Round = {
      id: randomUUID(),
      fen: board.fen,
      solution: move,
      started: Date.now(),
      choices,
      prompt,
      end: Date.now() + seconds * 1000,
      answers: {},
    }
    await db.updateOne({ _id }, { $setOnInsert: { seats: {} } }, { upsert: true })
    const previous = await db.findOne({ _id }, { projection: { seats: 1, round: 1 } })
    const history = previous?.round ? summary(previous.round, previous.seats || {}) : null
    const started = await db.updateOne(
      {
        _id,
        ...(previous?.round ? { 'round.id': previous.round.id } : { round: { $exists: false } }),
        $or: [{ round: { $exists: false } }, { 'round.end': { $lte: Date.now() } }],
      },
      {
        ...(history ? { $push: { history: { $each: [history], $slice: -80 } } } : {}),
        $inc: { questions: 1 },
        $set: { round },
        $unset: { control: '' },
      },
    )
    if (!started.matchedCount) return error('A puzzle is already running.', 409)
    return done()
  }
  if (action === 'control') {
    if (!body.student) {
      await db.updateOne({ _id }, { $unset: { control: '' } })
    } else {
      const id = body.student
      if (typeof id !== 'string' || !/^[a-f0-9]{24}$/.test(id)) return error('Select a student.')
      const saved = await db.updateOne(
        {
          _id,
          ['seats.' + id]: { $exists: true },
          $or: [{ round: { $exists: false } }, { 'round.end': { $lte: Date.now() } }],
        },
        {
          $set: {
            control: id,
            mode:
              typeof body.mode === 'string' && ['w', 'b', 'once'].includes(body.mode)
                ? body.mode
                : 'both',
          },
        },
      )
      if (!saved.matchedCount) return error('Select an attendee after the puzzle ends.')
    }
    return done()
  }
  const round = (await db.findOne({ _id }, { projection: { round: 1 } }))?.round
  if (!round || body.round !== round.id) return error('Refresh the current puzzle.', 409)
  if (action === 'finish') {
    await db.updateOne({ _id, 'round.id': round.id }, { $min: { 'round.end': Date.now() } })
    return done()
  }
  if (action !== 'homework' || round.end > Date.now() || room.coach !== user.id)
    return error('End the puzzle first.', 403)
  if (round.choices) return error('Use the class recap for multiple choice review.')
  if (round.assigned !== undefined) return done()
  const roster = await coachRosterSummaries(
    payload,
    user,
    room.batch && !room.student
      ? { batch: rosterId(room.batch) }
      : { ids: room.student ? [rosterId(room.student)] : (room.students ?? []).map(rosterId) },
  )
  const pending = roster.filter((s) => !round.answers[s.id]?.correct)
  const now = new Date()
  // Deterministic delivery IDs make retries safe without overwriting student work.
  if (pending.length)
    await payload.db.collections.homework.bulkWrite(
      pending.map(({ id }) => ({
        updateOne: {
          filter: {
            _id: createHash('sha256')
              .update(round.id + ':' + id)
              .digest('hex')
              .slice(0, 24),
          },
          update: {
            $setOnInsert: {
              title: ('Class puzzle · ' + room.title).slice(0, 120),
              instructions: 'Find the best move and explain your choice.',
              student: id,
              coach: user.id,
              fen: round.fen,
              solution: round.solution,
              status: 'assigned',
              dueAt: new Date(now.getTime() + 7 * 86400000),
              createdAt: now,
              updatedAt: now,
            },
          },
          upsert: true,
          timestamps: false,
        },
      })),
    )
  await db.updateOne({ _id, 'round.id': round.id }, { $set: { 'round.assigned': pending.length } })
  return done()
}
