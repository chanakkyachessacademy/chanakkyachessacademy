export const pairingFormats = ['swiss', 'round-robin', 'knockout', 'arena'] as const
export type PairingFormat = (typeof pairingFormats)[number]
export const matchResults = ['1-0', '0-1', '1/2-1/2'] as const
export type MatchResult = (typeof matchResults)[number]

export type Entrant = { id: string; name: string; rating: number }
export type Pairing = {
  room?: string
  replays?: number
  white: string
  black: string | null
  result: MatchResult | null
}
export type CompetitionRound = { started?: number; matches: Pairing[] }

export function competitionStandings(
  entrants: Entrant[],
  rounds: CompetitionRound[],
  points = { win: 1, draw: 0.5 },
) {
  const table = new Map(
    entrants.map((entrant) => [
      entrant.id,
      { ...entrant, score: 0, buchholz: 0, opponents: [] as string[] },
    ]),
  )

  for (const { matches } of rounds) {
    for (const { white, black, result } of matches) {
      const first = table.get(white)
      if (!first || !result) continue
      if (!black) {
        first.score += points.win
        continue
      }
      const second = table.get(black)
      if (!second) continue
      first.score += result === '1-0' ? points.win : result === '1/2-1/2' ? points.draw : 0
      second.score += result === '0-1' ? points.win : result === '1/2-1/2' ? points.draw : 0
      first.opponents.push(black)
      second.opponents.push(white)
    }
  }
  for (const row of table.values()) {
    row.buchholz = row.opponents.reduce((sum, id) => sum + (table.get(id)?.score ?? 0), 0)
  }
  return [...table.values()].sort(
    (a, b) =>
      b.score - a.score ||
      b.buchholz - a.buchholz ||
      b.rating - a.rating ||
      a.id.localeCompare(b.id),
  )
}

function pair(first: string, second: string | null): Pairing {
  return { white: first, black: second, result: second ? null : '1-0' }
}

function roundRobin(seeds: string[], roundNumber: number) {
  const slots: (string | null)[] = [...seeds]
  if (slots.length % 2) slots.push(null)
  if (roundNumber >= slots.length - 1) return []
  for (let round = 0; round < roundNumber; round++) slots.splice(1, 0, slots.pop() ?? null)
  const matches: Pairing[] = []
  for (let index = 0; index < slots.length / 2; index++) {
    const first = slots[index]
    const second = slots[slots.length - 1 - index]
    if (!first || !second) continue
    // Orient each game around an odd cycle. For even rosters, omit one
    // virtual player so every entrant has a colour difference of one.
    const cycle = seeds.length % 2 ? seeds.length : seeds.length + 1
    const distance = (seeds.indexOf(second) - seeds.indexOf(first) + cycle) % cycle
    matches.push(distance <= Math.floor(cycle / 2) ? pair(first, second) : pair(second, first))
  }
  return matches
}

function knockout(seeds: string[], previous?: CompetitionRound) {
  if (previous) {
    const winners = previous.matches.map((match) =>
      match.result === '0-1' && match.black ? match.black : match.white,
    )
    if (winners.length < 2) return []
    const matches: Pairing[] = []
    for (let index = 0; index < winners.length; index += 2)
      matches.push(pair(winners[index], winners[index + 1]))
    return matches
  }
  const size = 2 ** Math.ceil(Math.log2(seeds.length))
  let order = [1, 2]
  for (let bracket = 4; bracket <= size; bracket *= 2) {
    order = order.flatMap((seed) => [seed, bracket + 1 - seed])
  }
  const matches: Pairing[] = []
  for (let index = 0; index < order.length; index += 2) {
    matches.push(pair(seeds[order[index] - 1], seeds[order[index + 1] - 1] ?? null))
  }
  return matches
}

function swiss(entrants: Entrant[], rounds: CompetitionRound[], points = { win: 1, draw: 0.5 }) {
  const standings = competitionStandings(entrants, rounds, points)
  const byeRecipients = new Set(
    rounds.flatMap(({ matches }) =>
      matches.filter(({ black }) => !black).map(({ white }) => white),
    ),
  )
  const colorBalance = new Map(entrants.map(({ id }) => [id, 0]))
  for (const { matches } of rounds) {
    for (const { white, black } of matches) {
      if (!black) continue
      colorBalance.set(white, (colorBalance.get(white) ?? 0) + 1)
      colorBalance.set(black, (colorBalance.get(black) ?? 0) - 1)
    }
  }
  let bye: Pairing | undefined
  if (standings.length % 2) {
    let nextBye = standings.length - 1
    while (nextBye > 0 && byeRecipients.has(standings[nextBye].id)) nextBye--
    const [player] = standings.splice(nextBye, 1)
    bye = pair(player.id, null)
  }

  function colored(first: string, second: string) {
    const whiteFirst = (colorBalance.get(first) ?? 0) <= (colorBalance.get(second) ?? 0)
    return whiteFirst ? pair(first, second) : pair(second, first)
  }
  let searches = 0
  function withoutRematches(remaining: typeof standings): Pairing[] | null {
    if (searches++ >= 4_000) return null
    const [first, ...rest] = remaining
    if (!first) return []
    for (const [index, opponent] of rest.entries()) {
      if (first.opponents.includes(opponent.id)) continue
      const otherBoards = withoutRematches(rest.filter((_, candidate) => candidate !== index))
      if (otherBoards) return [colored(first.id, opponent.id), ...otherBoards]
    }
    return null
  }
  const matches =
    withoutRematches(standings) ??
    standings.flatMap(({ id }, index) => (index % 2 ? [] : [colored(id, standings[index + 1].id)]))
  return bye ? [...matches, bye] : matches
}

export function nextCompetitionRound(
  format: PairingFormat,
  entrants: Entrant[],
  rounds: CompetitionRound[],
  points = { win: 1, draw: 0.5 },
) {
  const previous = rounds.at(-1)
  if (
    entrants.length < 2 ||
    entrants.length > 64 ||
    previous?.matches.some(({ result }) => !result)
  )
    return []
  const seeds = [...entrants]
    .sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id))
    .map(({ id }) => id)
  if (format === 'round-robin') return roundRobin(seeds, rounds.length)
  if (format === 'knockout') return knockout(seeds, previous)
  if (rounds.length >= seeds.length - (seeds.length % 2 === 0 ? 1 : 0)) return []
  return swiss(entrants, rounds, points)
}
