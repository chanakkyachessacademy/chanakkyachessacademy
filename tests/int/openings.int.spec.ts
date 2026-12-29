import { it, expect } from 'vitest'
import { curriculum } from '@/lib/openings/courses'
import {
  assess,
  validateBook,
  parseChapter,
  position,
  importPgn,
  exportPgn,
  day,
  schedule,
  streak,
  type Score,
} from '@/lib/openings/study'
import { analyse, matches } from '@/lib/openings/explore'
import { readFileSync } from 'node:fs'
import type { Line } from '@/lib/openings/study'
const rows = JSON.parse(readFileSync('public/openings-v1.json', 'utf8')) as Line[]
it('has five playable courses and a searchable CC0 library', () => {
  const books = curriculum()
  expect(books.flatMap((b) => b.chapters)).toHaveLength(33)
  for (const book of books) validateBook(book)
  expect(rows.length).toBeGreaterThan(3800)
  expect(
    rows.some((r) => matches(r, 'B90') && matches(r, 'Najdorf') && matches(r, '1. e4 c5')),
  ).toBe(true)
})
it('keeps multi-game annotations, arrows, starting positions and nested branches', () => {
  const ch = parseChapter('Italian', '1.e4 e5 (1...c5 2.Nf3 (2.Nc3) d6) 2.Nf3')
  ch.root.hint = 'Choose a centre pawn'
  ch.root.marks = 'Ge2e4,Rf7'
  const next = parseChapter('Custom', 'Nf3', position(ch, [0, 0]).game.fen())
  const saved = importPgn([ch, next].map(exportPgn).join('\n\n'))
  expect(position(saved[0], [0, 1, 1]).game.history()).toEqual(['e4', 'c5', 'Nc3'])
  expect(saved[0].root.hint).toEqual(ch.root.hint)
  expect(saved[0].root.marks).toBe('Ge2e4,Rf7')
  expect(saved[1].fen).toEqual(next.fen)
})
it('replays attempts, rejects incomplete and off-book replies, schedules reviews', () => {
  const ch = parseChapter('Test', 'e4 e5 (c5 Nf3) Nf3')
  expect(() => assess(ch, 'w', ['e4'])).toThrow()
  expect(() => assess(ch, 'w', ['e4', 'd5', 'Nf3'])).toThrow()
  const grade = assess(ch, 'w', ['e4', 'c5', 'Bc4', 'Nf3'])
  expect(grade.mistakes).toEqual(['e4 c5'])
  const first = schedule(undefined, grade)
  expect(first.due).toBe(day(Date.now() + 86400000))
  expect(schedule(first as Score, grade).days.length).toBe(1)
  expect(streak([day(), day(Date.now() - 86400000), day()])).toBe(2)
})
it('identifies repeated deviations for the account colour across both game archives', () => {
  const b = { title: 'Test', chapters: [parseChapter('Open', 'e4 e5 Nf3')] }
  const game = { pgn: '1. e4 e5 2. Bc4 Nc6 1-0', side: 'w', title: 'Demo', result: '1-0' }
  const report = analyse(
    [
      { ...game, provider: 'chess-com' },
      { ...game, provider: 'lichess' },
      { ...game, provider: 'lichess', side: 'b' },
    ],
    rows,
    [b],
  )
  expect(report.gaps[0]).toMatchObject({ played: 'Bc4', count: 2, choices: ['Nf3'] })
  expect(report.stats[0][1]).toMatchObject({ wins: 2, count: 3 })
})
