import { expect, it } from 'vitest'
import { lessonState, legalMove, type RoomContext } from '@/lib/live-lesson'
import { DEFAULT_POSITION } from 'chess.js'

function context(coach: boolean) {
  const findOne = async () => ({
    control: 'a',
    seats: {
      a: { name: 'A', points: 10, joined: 1 },
      b: { name: 'B', points: 10, joined: 2 },
      c: { name: 'C', points: 0, joined: 3 },
    },
    round: { id: 'one', end: Date.now() + 30000, fen: DEFAULT_POSITION,
      solution: 'e4', answers: { b: { move: 'e4', correct: true } } },
  })
  return {
    room: { id: 'one', coach: 'teacher' },
    user: { id: coach ? 'teacher' : 'a', roles: [coach ? 'coach' : 'user'] },
    payload: { db: { collections: { classrooms: { db: { db: { collection: () => ({ findOne }) } } } } } },
  } as unknown as RoomContext
}

it('gives ties equal rank and only sends named standings to the coach', async () => {
  const coach = await lessonState(context(true))
  expect(coach.standings.map(s => s.rank)).toEqual([1,1,3])
  expect(coach.round?.solution).toBe('e4')
  const student = await lessonState(context(false))
  expect(student.rank).toBe(1)
  expect(student.canMove).toBe(true)
  expect(student.standings).toEqual([])
  expect(student.round?.solution).toBeUndefined()
  expect(student.round?.answer).toBeUndefined()
  expect(student.control).toBeUndefined()
})

it('normalizes legal moves and rejects illegal moves and null moves', () => {
  expect(legalMove(DEFAULT_POSITION, 'e2e4')?.san).toBe('e4')
  expect(legalMove(DEFAULT_POSITION, 'e5')).toBeUndefined()
  expect(legalMove(DEFAULT_POSITION, '--')).toBeUndefined()
})
