// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Chess } from 'chess.js'
import { humanStyleMove } from '@/lib/chess/human-style'
import { mergeExternalGames } from '@/lib/chess/external-game-archive'
import { parseExternalGames } from '@/lib/chess/external-games'
import { classroomVideoUrl } from '@/lib/classroom-video'
import { makeDutchTrf, nextDutchRound, readDutchPairs } from '@/lib/chess/fide-pairings'
import { previousAcademyMonth } from '@/lib/academy/maintenance'
import { overlaps } from '@/lib/academy/schedule'
import { bookingDay, privateSlotStarts, type PrivateAvailability } from '@/lib/academy/private-slots'
import { maiaMove, maiaPaths } from '@/lib/chess/maia'

afterEach(() => vi.unstubAllEnvs())

it('chooses legal human-style moves without changing the board', () => {
  const game = new Chess()
  game.move('e4')
  const fen = game.fen()
  const move = humanStyleMove(game, 12, () => 0.7)!
  expect(game.fen()).toBe(fen)
  expect(game.history()).toEqual(['e4'])
  expect(game.moves()).toContain(move.san)

  const mate = new Chess()
  for (const san of ['f3', 'e5', 'g4']) mate.move(san)
  expect(humanStyleMove(mate, 5, () => 0.3)?.san).toBe('Qh4#')
})

it.runIf(Boolean(maiaPaths()))('gets a legal move from the installed human-trained Maia network', async () => {
  const game = new Chess()
  game.move('e4')
  const legal = game.moves({ verbose: true }).map(({ lan }) => lan)
  expect(legal).toContain(await maiaMove(game))
}, 15000)

it('merges the same provider game without duplicating changing PGN annotations', () => {
  const pgn = '[Event "QA"]\n[Site "https://lichess.org/AbcD1234"]\n[White "Ada"]\n[Black "Kiran"]\n[Result "1-0"]\n\n1. e4 e5 1-0'
  const newer = pgn.replace('AbcD1234"', 'AbcD1234?view=1"').replace('e4', 'e4 {comment}')
  const previous = mergeExternalGames(parseExternalGames(pgn), [])
  const updated = mergeExternalGames(parseExternalGames(newer), previous)
  expect(updated).toHaveLength(1)
  expect(updated[0].id).toBe(previous[0].id)
  expect(updated[0].pgn).toContain('{comment}')
})

it('scopes video links to a configured HTTPS origin and a single room', () => {
  vi.stubEnv('CLASSROOM_VIDEO_ORIGIN', 'https://classroom.example.invalid')
  vi.stubEnv('CLASSROOM_VIDEO_APP_ID', 'qa')
  vi.stubEnv('CLASSROOM_VIDEO_SECRET', 'synthetic-video-secret')
  const url = new URL(classroomVideoUrl('sample', { id: 'student' }, false, 1000)!)
  const payload = JSON.parse(Buffer.from(url.searchParams.get('jwt')!.split('.')[1], 'base64url').toString())
  expect(url.pathname).toBe('/academy-sample')
  expect(payload).toMatchObject({ room: 'academy-sample', exp: 601, context: { user: { moderator: false } } })
  vi.stubEnv('CLASSROOM_VIDEO_ORIGIN', 'http://classroom.example.invalid')
  expect(classroomVideoUrl('sample', { id: 'student' }, false)).toBeNull()
})

it('uses the closed month in India and permits adjacent timetable slots', () => {
  expect(previousAcademyMonth(new Date('2026-01-31T18:31:00Z'))).toEqual({
    month: '2026-01', from: '2025-12-31T18:30:00.000Z', to: '2026-01-31T18:30:00.000Z',
  })
  expect(overlaps(60, 120, 120, 240)).toBe(false)
  expect(overlaps(60, 120, 119, 240)).toBe(true)
})

it('uses India dates and fits bookings inside the selected coach’s availability', () => {
  const day = bookingDay(new Date('2026-12-11T19:00:00Z'))
  const availability: PrivateAvailability[] = [
    { coach: 'first', scheduleDays: ['saturday'], startTime: '08:00', endTime: '10:00', slotDurationMins: 30, bufferMins: 15 },
    { coach: 'second', scheduleDays: ['saturday'], startTime: '15:00', endTime: '16:30', slotDurationMins: 60, bufferMins: 0 },
  ]
  expect(day).toBe('2026-12-12')
  expect(privateSlotStarts(availability, 'first', day, 60)).toEqual(['08:00', '08:45'])
  expect(privateSlotStarts(availability, 'second', day, 60)).toEqual(['15:00'])
  expect(privateSlotStarts(availability, 'second', '2026-12-13', 60)).toEqual([])
})

describe('FIDE Dutch exchange', () => {
  const players = ['A', 'B', 'C', 'D', 'E'].map((id, i) => ({ id, name: 'Player ' + id, rating: 1700 - i * 100 }))

  it('rejects missing and repeated players from the pairing program', () => {
    expect(() => readDutchPairs('2\n1 2\n1 3', players)).toThrow()
    expect(() => readDutchPairs('1\n1 2', players)).toThrow('Incomplete')
    expect(makeDutchTrf(players, [], 3, 'black')).toContain('XXC black1')
  })

  it.runIf(Boolean(process.env.FIDE_PAIRINGS_BINARY))('pairs successive rounds using the installed engine', async () => {
    const first = await nextDutchRound(players, [], 3, 'white')
    expect(first).toHaveLength(3)
    expect(first.filter((match) => match.black === null)).toHaveLength(1)
    const next = await nextDutchRound(players, [{ matches: first.map((match) => ({ ...match, result: '1-0' })) }], 3, 'white')
    expect(next.find((match) => match.black === null)?.white).not.toBe(first.find((match) => match.black === null)?.white)
  })
})
