import { Chess } from 'chess.js'
import { key, type Book, type Line, type Move } from './study'
import type { recentGames } from './actions'
let loading: Promise<Line[]> | undefined
export function catalog() {
  return (loading ??= (async () => {
    const path = '/openings-v1.json'
    const cache = await globalThis.caches?.open('academy-openings-v1').catch(() => undefined)
    const stored = await cache?.match(path)
    const response = stored ?? (await fetch(path))
    if (!response.ok) throw Error('Opening catalogue unavailable')
    if (!stored) await cache?.put(path, response.clone()).catch(() => undefined)
    return (await response.json()) as Line[]
  })().catch((error) => {
    loading = undefined
    throw error
  }))
}
export const matches = (row: Line, q: string) =>
  !q ||
  row
    .slice(0, 3)
    .join(' ')
    .toLowerCase()
    .includes(q.toLowerCase().replace(/\d+\./g, '').replace(/\s+/g, ' ').trim())
export function analyse(
  games: Awaited<ReturnType<typeof recentGames>>,
  rows: Line[],
  books: Book[],
) {
  const names = new Map(rows.map((r) => [r[3], r[1]]))
  const replies = new Map<string, Set<string>>()
  function visit(node: Move, g: Chess) {
    const k = key(g.fen())
    const choices = replies.get(k) ?? new Set<string>()
    for (const child of node.next) {
      choices.add(child.san)
      g.move(child.san)
      visit(child, g)
      g.undo()
    }
    if (choices.size) replies.set(k, choices)
  }
  for (const book of books) for (const ch of book.chapters) visit(ch.root, new Chess(ch.fen))
  const stats = new Map<string, { count: number; wins: number; compared: number; match: number }>()
  const gaps = new Map<
    string,
    { count: number; fen: string; played: string; choices: string[]; name: string }
  >()
  for (const game of games) {
    try {
      const g = new Chess()
      g.loadPgn(game.pgn)
      let name = 'Other opening',
        compared = 0,
        match = 0
      let gap: ReturnType<typeof gaps.get>
      for (const move of g.history({ verbose: true }).slice(0, 30)) {
        name = names.get(key(move.after)) || name
        const choices = replies.get(key(move.before))
        if (move.color !== game.side || !choices || gap) continue
        compared++
        if (choices.has(move.san)) match++
        else gap = { count: 1, fen: move.before, played: move.san, choices: [...choices], name }
      }
      const s = stats.get(name) ?? { count: 0, wins: 0, compared: 0, match: 0 }
      s.count++
      s.wins += Number(game.result === (game.side === 'w' ? '1-0' : '0-1'))
      s.compared += compared
      s.match += match
      stats.set(name, s)
      if (gap) {
        const k = key(gap.fen) + gap.played
        const prev = gaps.get(k)
        if (prev) prev.count++
        else gaps.set(k, gap)
      }
    } catch {
      continue
    }
  }
  return {
    stats: [...stats].sort((a, b) => b[1].count - a[1].count),
    gaps: [...gaps.values()].sort((a, b) => b.count - a.count),
  }
}
