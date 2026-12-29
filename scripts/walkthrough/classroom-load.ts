// Exercise the real session store without creating accounts or calling external services.
import { randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'
import { DEFAULT_POSITION } from 'chess.js'
import type { RoomContext } from '../../src/lib/live-lesson'
import { mkdir, writeFile } from 'node:fs/promises'
if (
  !/^mongodb:\/\/(127\.0\.0\.1|localhost):\d+\/chess_qa_[a-z0-9_]+$/.test(
    process.env.DATABASE_URL || '',
  ) ||
  process.env.QA_DISPOSABLE_DATA !== '1' ||
  process.env.NODE_ENV !== 'development' ||
  process.env.S3_BUCKET
)
  throw Error('Requires disposable local walkthrough settings.')
const { getPayload } = await import('payload')
const { default: config } = await import('../../src/payload.config')
const { lessonState, lessonAction } = await import('../../src/lib/live-lesson')
const payload = await getPayload({ config })
const results = []
const id = () => randomBytes(12).toString('hex')
try {
  for (const count of [10, 30, 100]) {
    const room = { id: id(), coach: id(), active: true, liveSession: id() }
    const board = { fen: DEFAULT_POSITION, updatedAt: new Date().toISOString() }
    const coach = {
      payload,
      room,
      user: { roles: ['coach'], id: room.coach },
    } as unknown as RoomContext
    const students = Array.from(
      { length: count },
      (_, i) =>
        ({
          payload,
          room,
          user: { roles: ['user'], name: 'Test ' + i, id: id() },
        }) as unknown as RoomContext,
    )
    const act = (ctx: RoomContext, action: string, data = {}) =>
      lessonAction(ctx, { action, ...data }, board)
    await Promise.all(students.map(async (s) => assert.equal((await act(s, 'join')).status, 200)))
    assert.equal((await lessonState(coach)).count, count)
    assert.equal((await act(coach, 'pair')).status, 200)
    const pairs = (await lessonState(coach)).matches
    assert.equal(pairs.length, count / 2)
    const first = (await lessonState(students[0])).matches[0]
    const players = await Promise.all(students.map((s) => lessonState(s)))
    assert.ok(players.every((s) => s.matches.length === 1))
    const white =
      students[players.findIndex((s) => s.matches[0].id === first.id && s.matches[0].side === 'w')]
    const black =
      students[players.findIndex((s) => s.matches[0].id === first.id && s.matches[0].side === 'b')]
    const input = { match: first.id, ply: 0, move: 'e4' }
    assert.equal((await act(black, 'practice', input)).status, 409)
    assert.equal((await act(white, 'practice', input)).status, 200)
    assert.equal((await act(white, 'practice', input)).status, 409)
    assert.equal(
      (await act(black, 'practice', { match: first.id, ply: 1, move: 'e5' })).status,
      200,
    )
    await act(coach, 'pair', { stop: true })
    const start = await act(coach, 'start', {
      seconds: 120,
      move: 'e4 e5 | d4 d5',
      updatedAt: board.updatedAt,
    })
    assert.equal(start.status, 200)
    const round = (await lessonState(coach)).round!.id
    const before = performance.now()
    await Promise.all(
      students.map(async (s, i) =>
        assert.equal((await act(s, 'answer', { round, move: i % 2 ? 'e4 e5' : 'a3' })).status, 200),
      ),
    )
    const answerMs = Math.round(performance.now() - before)
    const timings = await Promise.all(
      students.map(async (s) => {
        const at = performance.now()
        const state = await lessonState(s)
        assert.equal(state.standings.length, 0)
        assert.equal(state.round?.solution, undefined)
        return performance.now() - at
      }),
    )
    assert.equal(
      (await lessonState(coach)).standings.filter((s) => s.points === 10).length,
      count / 2,
    )
    results.push({
      count,
      answerMs,
      readP95Ms: Math.round(timings.sort((a, b) => a - b)[Math.ceil(count * 0.95) - 1]),
    })
    console.log(results.at(-1))
  }
  await mkdir('test-results', { recursive: true })
  await writeFile('test-results/classroom-load.json', JSON.stringify(results, null, 2))
} finally {
  await payload.destroy()
}
process.exit(0)
