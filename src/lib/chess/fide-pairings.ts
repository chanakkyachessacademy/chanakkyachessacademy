import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { promisify } from 'node:util'
import { competitionStandings, type Entrant, type CompetitionRound, type Pairing } from './tournament-pairings'

const run = promisify(execFile)

function ranked(entrants: Entrant[]) {
  return [...entrants].sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
}

export function makeDutchTrf(entrants: Entrant[], rounds: CompetitionRound[], length: number, color: 'white' | 'black') {
  const seeds = ranked(entrants)
  const seed = new Map(seeds.map(({ id }, index) => [id, index + 1]))
  const points = new Map(competitionStandings(entrants, rounds).map(({ id, score }) => [id, score]))
  const lines = [`XXR ${length}`, `XXC ${color}1`]
  for (const entrant of seeds) {
    const index = seed.get(entrant.id)!
    const name = entrant.name.replace(/[^\x20-\x7e]/g, '?').slice(0, 33).padEnd(33)
    const rating = String(Math.max(0, Math.min(9999, Math.trunc(entrant.rating)))).padStart(4)
    const score = (points.get(entrant.id) ?? 0).toFixed(1).padStart(4)
    const base = `001 ${String(index).padStart(4)}      ${name} ${rating}`.padEnd(80) + score + ' ' + String(index).padStart(4)
    const results = rounds.map(({ matches }) => {
      const match = matches.find(({ white, black }) => white === entrant.id || black === entrant.id)
      if (!match?.result) throw new Error('TRF requires a complete result for each player')
      if (!match.black) return '  0000 - U'
      const white = match.white === entrant.id
      const opponent = String(seed.get(white ? match.black : match.white)).padStart(4)
      const value = match.result === '1/2-1/2' ? '=' : (match.result === '1-0') === white ? '1' : '0'
      return `  ${opponent} ${white ? 'w' : 'b'} ${value}`
    })
    lines.push(base + results.join(''))
  }
  return lines.join('\n') + '\n'
}

export function readDutchPairs(output: string, entrants: Entrant[]): Pairing[] {
  const seeds = ranked(entrants)
  const [count, ...lines] = output.trim().split(/\r?\n/)
  if (!/^\d+$/.test(count) || Number(count) !== lines.length) throw new Error('Invalid pairing count')
  const seen = new Set<number>()
  const pairs = lines.map((line): Pairing => {
    const match = /^\s*(\d+)\s+(\d+)\s*$/.exec(line)
    if (!match) throw new Error('Invalid pairing line')
    const white = Number(match[1]), black = Number(match[2])
    if (!seeds[white - 1] || black && !seeds[black - 1] || white === black || seen.has(white) || seen.has(black)) {
      throw new Error('Unexpected tournament entrant')
    }
    seen.add(white)
    seen.add(black)
    return { white: seeds[white - 1].id, black: black ? seeds[black - 1].id : null, result: black ? null : '1-0' }
  })
  if (pairs.reduce((sum, pair) => sum + (pair.black ? 2 : 1), 0) !== seeds.length) throw new Error('Incomplete FIDE pairing')
  return pairs
}

export async function nextDutchRound(entrants: Entrant[], rounds: CompetitionRound[], length: number, color: 'white' | 'black') {
  if (entrants.length < 2 || entrants.length > 64 || rounds.length >= length ||
      rounds.at(-1)?.matches.some(({ result }) => !result)) return []
  const binary = process.env.FIDE_PAIRINGS_BINARY
  if (!binary || !isAbsolute(binary)) throw new Error('FIDE pairing engine is unavailable')
  const scratch = await mkdtemp(join(tmpdir(), 'academy-dutch-'))
  try {
    const input = join(scratch, 'event.trf')
    const output = join(scratch, 'round.txt')
    await writeFile(input, makeDutchTrf(entrants, rounds, length, color), 'utf8')
    await run(binary, ['--dutch', input, '-p', output], { timeout: 10_000, maxBuffer: 64 * 1024, windowsHide: true })
    return readDutchPairs(await readFile(output, 'utf8'), entrants)
  } finally {
    await rm(scratch, { recursive: true, force: true })
  }
}
