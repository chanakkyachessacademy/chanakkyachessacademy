import { it, expect } from 'vitest'
import { choosePuzzles, weaknesses, type Player } from '@/lib/chess/puzzle-plan'
import type { Entry } from '@/lib/chess/lichess'
const student: Player = {
  name: 'Demo',
  rating: 1200,
  id: '1',
  source: '',
  groups: [],
  history: ['a'],
  stats: { fork: [1, 3], pin: [0, 2], mate: [3, 5] },
}
const entries = ['a', 'b', 'c', 'd'].map(
  (id, i): Entry => ({
    id,
    rating: i === 3 ? 1700 : 1200,
    themes: [i === 1 ? 'pin' : 'fork'],
    raw: [],
    popularity: 90,
    solution: '',
    fen: '',
  }),
)
const opts = { adaptive: true, count: 4, range: 200, target: 1200, themes: [], repeat: false }
it('requires three attempts and a success rate below sixty percent', () =>
  expect(weaknesses(student)).toEqual([['fork', [1, 3]]]))
it('prioritises weak themes within the allowed range', () =>
  expect(choosePuzzles(entries, [student], opts).map((p) => p.id)).toEqual(['c', 'b']))
it('allows revision while retaining theme and rating constraints', () =>
  expect(
    choosePuzzles(entries, [student], { ...opts, repeat: true, themes: ['fork'] })
      .map((p) => p.id)
      .sort(),
  ).toEqual(['a', 'c']))
it('excludes history across the whole common group', () =>
  expect(choosePuzzles(entries, [student, { ...student, id: '2', history: ['c'] }], opts)).toEqual([
    entries[1],
  ]))
