import { describe, expect, it } from 'vitest'
import { parseExternalGames } from '@/lib/chess/external-games'
import { scoreQuiz } from '@/lib/chess/quiz-scoring'
import { competitionStandings, nextCompetitionRound, type CompetitionRound } from '@/lib/chess/tournament-pairings'
import { blankSimulBoard, simulMove, simulPosition } from '@/lib/chess/simul'

function game(name: string, result: string, moves: string, extraHeaders = '') {
  return `[Event "Online"]
[White "${name}"]
[Black "Opponent"]
[Result "${result}"]
${extraHeaders}

${moves} ${result}`
}

describe('external game review', () => {
  it('orders dated Chess.com exports by UTC even when the provider already sorted them', () => {
    const newest = game('Latest', '1-0', '1. e4', '[UTCDate "2026.12.28"]\n[UTCTime "12:03:00"]')
    const older = game('Earlier', '1-0', '1. e4', '[UTCDate "2026.12.28"]\n[UTCTime "12:00:00"]')
    for (const order of [[newest, older], [older, newest]]) {
      expect(parseExternalGames(order.join('\n\n'), true)[0].white.name).toBe('Latest')
    }
  })

  it('returns completed legal games and reads the newest Chess.com games first', () => {
    const pgn = [
      game('Older', '1-0', '1. e4 e5'),
      game('Ongoing', '*', '1. e4'),
      game('Illegal', '1-0', '1. e5'),
      game('Variant', '1-0', '1. d4 d5', '[Variant "Chess960"]'),
      game('Newest', '0-1', '1. d4 d5 2. c4'),
    ].join('\n\n')

    expect(parseExternalGames(pgn, true)).toMatchObject([
      { title: 'Newest vs Opponent', result: '0-1', totalMoves: 2 },
      { title: 'Older vs Opponent', result: '1-0', totalMoves: 1 },
    ])
    expect(parseExternalGames(pgn)[0].white.name).toBe('Older')
  })

  it('caps large archives at 20 completed games', () => {
    const pgn = Array.from({ length: 25 }, (_, index) => game(`Player ${index}`, '1-0', '1. e4')).join('\n\n')
    expect(parseExternalGames(pgn, true)).toHaveLength(20)
    expect(parseExternalGames(pgn, true)[19].white.name).toBe('Player 5')
  })
})

describe('quiz scoring', () => {
  const questions = [{ id: 'opening', answer: 'C' }, { id: 'ending', answer: 'B' }] as const

  it('grades options against the current answer key', () => {
    const answers = new FormData()
    answers.set('answer-opening', 'C')
    answers.set('answer-ending', 'D')
    answers.set('correct', '2')
    expect(scoreQuiz([...questions], answers)).toEqual({ correct: 1, total: 2 })
  })

  it('rejects missing, duplicate, and invalid options', () => {
    const answers = new FormData()
    answers.set('answer-opening', 'C')
    expect(scoreQuiz([...questions], answers)).toBeNull()
    answers.set('answer-ending', 'E')
    expect(scoreQuiz([...questions], answers)).toBeNull()
    answers.set('answer-ending', 'B')
    answers.append('answer-ending', 'A')
    expect(scoreQuiz([...questions], answers)).toBeNull()
  })
})

describe('academy tournament pairings', () => {
  const entrants = ['A', 'B', 'C', 'D', 'E'].map((id, index) => ({ id, name: id, rating: 1500 - index * 100 }))

  it('balances colours and covers every pairing for 2 to 64 entrants', () => {
    for (let size = 2; size <= 64; size++) {
      const players = Array.from({ length: size }, (_, i) => ({
        id: String(i), name: String(i), rating: 1500,
      }))
      const rounds: CompetitionRound[] = []
      const colours = players.map(() => 0)
      const games = new Set<string>()
      for (let i = 0; i < size - 1 + size % 2; i++) {
        const matches = nextCompetitionRound('round-robin', players, rounds)
        const active = new Set<string>()
        for (const game of matches) {
          active.add(game.white)
          active.add(game.black!)
          colours[Number(game.white)]++
          colours[Number(game.black)]--
          games.add([game.white, game.black].sort().join(':'))
          game.result = '1/2-1/2'
        }
        expect(active.size).toBe(2 * Math.floor(size / 2))
        rounds.push({ matches })
      }
      expect(games.size).toBe(size * (size - 1) / 2)
      expect(colours.every((value) => Math.abs(value) === 1 - size % 2)).toBe(true)
    }
  })

  it('pairs each round-robin opponent once with an odd roster', () => {
    const rounds: CompetitionRound[] = []
    const opponents = new Set<string>()
    for (let index = 0; index < entrants.length; index++) {
      const matches = nextCompetitionRound('round-robin', entrants, rounds)
      expect(matches).toHaveLength(2)
      for (const match of matches) {
        const key = [match.white, match.black].sort().join('')
        expect(opponents.has(key)).toBe(false)
        opponents.add(key)
        match.result = '1/2-1/2'
      }
      rounds.push({ matches })
    }
    expect(opponents.size).toBe(10)
    expect(nextCompetitionRound('round-robin', entrants, rounds)).toEqual([])
    expect(competitionStandings(entrants, rounds).map(({ score }) => score)).toEqual([2, 2, 2, 2, 2])
  })

  it('seeds knockout byes and advances only winners after results are recorded', () => {
    const matches = nextCompetitionRound('knockout', entrants, [])
    expect(matches.filter(({ black }) => !black).map(({ white }) => white).sort()).toEqual(['A', 'B', 'C'])
    expect(nextCompetitionRound('knockout', entrants, [{ matches }])).toEqual([])
    const match = matches.find(({ black }) => black)!
    match.result = '0-1'
    const next = nextCompetitionRound('knockout', entrants, [{ matches }])
    expect(next.flatMap(({ white, black }) => [white, black]).sort()).toEqual(['A', 'B', 'C', match.black].sort())
  })

  it('assigns different Swiss byes and avoids repeating completed opponents when possible', () => {
    const matches = nextCompetitionRound('swiss', entrants, [])
    for (const match of matches) match.result = '1-0'
    const next = nextCompetitionRound('swiss', entrants, [{ matches }])
    expect(next.find(({ black }) => !black)?.white).not.toBe(matches.find(({ black }) => !black)?.white)
    for (const { white, black } of next.filter(({ black }) => black)) {
      expect(matches.some((first) => first.white === white && first.black === black || first.white === black && first.black === white)).toBe(false)
    }
  })
})

describe('simultaneous exhibition boards', () => {
  it('rejects play on open seats, wrong turns and illegal moves', () => {
    const empty = blankSimulBoard('board', 10)
    const board = { ...empty, opponentId: 'student', startedAt: 1000 }
    expect(simulMove(empty, 'white', { from: 'e2', to: 'e4' }, 10, 2000)).toBeNull()
    expect(simulMove(board, 'black', { from: 'e7', to: 'e5' }, 10, 2000)).toBeNull()
    expect(simulMove(board, 'white', { from: 'e2', to: 'e5' }, 10, 2000)).toBeNull()
  })

  it('tracks a board’s independent time and rejects a move after flag fall', () => {
    const first = { ...blankSimulBoard('first', 10), opponentId: 'student', startedAt: 1000 }
    const other = { ...blankSimulBoard('other', 10), opponentId: 'other', startedAt: 20_000 }
    const reply = simulMove(first, 'white', { from: 'e2', to: 'e4' }, 10, 6000)!
    expect(reply).toMatchObject({ turn: 'black', whiteMs: 595_000, blackMs: 600_000 })
    expect(simulPosition(other, 10, 606_001).result).toBeUndefined()
    expect(simulMove(reply, 'black', { from: 'e7', to: 'e5' }, 10, 606_001)).toMatchObject({
      result: '1-0', fen: reply.fen,
    })
  })
})
