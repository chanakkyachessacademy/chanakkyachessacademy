import { expect, it, vi, afterEach } from 'vitest'
import { lessonPositions } from '@/lib/chess/classroom-lesson'
import { dailyRoom, isMeetLink, jitsiReady, meetingReady } from '@/lib/classroom-video'

it('requires a configured meeting and rejects retired board rooms', () => {
  vi.stubEnv('CLASSROOM_VIDEO_SECRET', '')
  expect(meetingReady({})).toBe(false)
  expect(meetingReady({videoProvider:'board'})).toBe(false)
  expect(meetingReady({videoProvider:'meet',videoUrl:'https://example.org/room'})).toBe(false)
  expect(meetingReady({videoProvider:'meet',videoUrl:'https://meet.google.com/abc-defg-hij'})).toBe(true)
  expect(meetingReady({videoProvider:'link',videoUrl:'http://example.org/room'})).toBe(false)
  expect(meetingReady({videoProvider:'link',videoUrl:'https://example.org/room'})).toBe(true)
  expect(meetingReady({videoProvider:'jitsi'})).toBe(false)
})
import { EMPTY_FEN, updateFenBoard, validateClassroomFen } from '@/lib/chess/fen-utils'

it('accepts only Google Meet room links and complete HTTPS Jitsi configuration', () => {
  expect(isMeetLink('https://meet.google.com/abc-defg-hij?authuser=0')).toBe(true)
  for (const link of ['https://meet.google.com.example.org/abc-defg-hij', 'http://meet.google.com/abc-defg-hij', 'https://meet.google.com/', 'invalid'])
    expect(isMeetLink(link)).toBe(false)
  vi.stubEnv('CLASSROOM_VIDEO_ORIGIN', 'https://video.example.org')
  vi.stubEnv('CLASSROOM_VIDEO_APP_ID', 'academy')
  vi.stubEnv('CLASSROOM_VIDEO_SECRET', '')
  expect(jitsiReady()).toBe(false)
  vi.stubEnv('CLASSROOM_VIDEO_SECRET', 'test')
  expect(jitsiReady()).toBe(true)
})

afterEach(() => vi.unstubAllEnvs())

it('replays moves from the start and rejects corrupt games', () => {
  const line = lessonPositions({ title: 'Demo', pgn: '1. e4 e5 2. Nf3 *' })
  expect(line.map(step => step.label)).toEqual(['Start', '1. e4', '1… e5', '2. Nf3'])
  expect(line[1].fen).toContain(' b ')
  expect(() => lessonPositions({ title: 'Bad', pgn: '1. e5' })).toThrow()
})

it('supports a separate black-to-move starting position', () => {
  const fen = '7k/8/8/8/8/8/8/K7 b - - 0 12'
  expect(lessonPositions({ title: 'Study', fen, pgn: '12... Kg7 *' })[1].label).toBe('12… Kg7')
})

it('allows free placement and removal without kings', () => {
  const placed = updateFenBoard(EMPTY_FEN, 'spare', 'a8', 'wQ')
  expect(placed.startsWith('Q7/')).toBe(true)
  expect(validateClassroomFen(placed)).toBe(true)
  expect(updateFenBoard(placed, 'a8', 'offboard')).toBe(EMPTY_FEN)
})

it('only embeds rooms on the configured Daily domain', () => {
  vi.stubEnv('CLASSROOM_DAILY_ORIGIN', 'https://academy.daily.co')
  const link = 'https://academy.daily.co/lesson-1'
  expect(dailyRoom(link)).toBe(link)
  for (const url of [link + '?t=secret', 'https://meet.google.com/abc', 'https://academy.daily.co.example.org/x', 'https://other.daily.co/x']) {
    expect(dailyRoom(url)).toBeUndefined()
  }
})
