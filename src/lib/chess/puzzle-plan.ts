import type { Entry } from './lichess'
export type Player = {
  id: string
  name: string
  rating: number
  source: string
  groups: string[]
  history: string[]
  stats: Record<string, [number, number]>
}
export type PlanOptions = {
  count: number
  range: number
  target: number
  themes: string[]
  repeat: boolean
  adaptive: boolean
}
export function weaknesses(player: Player) {
  return Object.entries(player.stats)
    .filter(([, [hits, n]]) => n >= 3 && hits / n < 0.6)
    .sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])
}
export function choosePuzzles(pool: Entry[], players: Player[], opts: PlanOptions) {
  const avoid = new Set(players.flatMap((p) => p.history))
  const focus = new Set(players.flatMap((p) => weaknesses(p).map(([theme]) => theme)))
  const chosen: Entry[] = []
  const fallback: Entry[] = []
  for (const p of pool) {
    if (!opts.repeat && avoid.has(p.id)) continue
    if (Math.abs(p.rating - opts.target) > opts.range) continue
    if (opts.themes.length && !opts.themes.some((t) => p.themes.includes(t))) continue
    if (opts.adaptive && p.themes.some((t) => focus.has(t))) chosen.push(p)
    else fallback.push(p)
  }
  for (const list of [chosen, fallback]) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
  }
  return chosen.concat(fallback).slice(0, opts.count)
}
