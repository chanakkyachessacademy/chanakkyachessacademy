import { Chess } from 'chess.js'

export const columns =
  'PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags,DailyDate'
export type Entry = {
  id: string
  rating: number
  popularity: number
  themes: string[]
  raw: string[]
  fen: string
  solution: string
}
export function decodePuzzle(raw: string[]): Entry {
  if (
    !Array.isArray(raw) ||
    raw.length !== 11 ||
    raw.some((v) => typeof v !== 'string' || v.length > 1024)
  )
    throw Error('Invalid fields')
  const [id, start, moves, rating, deviation, popularity, plays, tags, url, , date] = raw
  if (
    !/^[a-zA-Z0-9]{1,16}$/.test(id) ||
    ![rating, deviation, plays].every((n) => /^\d{1,10}$/.test(n)) ||
    +rating < 1 ||
    +rating > 10000 ||
    !/^-?\d+$/.test(popularity) ||
    Math.abs(+popularity) > 100 ||
    !/^https:\/\/lichess\.org\//.test(url) ||
    (date && !/^\d{1,13}$/.test(date)) ||
    !/^[a-zA-Z0-9 ]+$/.test(tags)
  )
    throw Error('Invalid metadata')
  const line = moves.trim().split(/\s+/)
  if (
    line.length < 2 ||
    line.length > 64 ||
    line.length % 2 ||
    line.some((m) => !/^([a-h][1-8]){2}[qrbn]?$/.test(m))
  )
    throw Error('Invalid line')
  const board = new Chess(start)
  function play(m: string) {
    const move = board.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
    if (move.lan !== m) throw Error('Invalid UCI')
    return move.san
  }
  play(line[0])
  const fen = board.fen()
  if (board.isGameOver()) throw Error('Finished position')
  const solution = line.slice(1).map(play).join(' ')
  return {
    id,
    rating: +rating,
    popularity: +popularity,
    themes: tags.trim().split(/\s+/),
    raw,
    fen,
    solution,
  }
}
export function level(r: number) {
  return r < 1000 ? 'beginner' : r < 1600 ? 'intermediate' : r < 2200 ? 'advanced' : 'grandmaster'
}
export function mateAlternative(fen: string, expected: string[], actual: string[]) {
  if (
    expected.length !== 1 ||
    actual.length !== 1 ||
    !expected[0].endsWith('#') ||
    typeof actual[0] !== 'string' ||
    actual[0].length > 12
  )
    return false
  try {
    const b = new Chess(fen)
    b.move(actual[0], { strict: true })
    return b.isCheckmate()
  } catch {
    return false
  }
}
