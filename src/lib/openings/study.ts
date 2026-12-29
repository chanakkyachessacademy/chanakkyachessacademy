import { Chess, DEFAULT_POSITION } from 'chess.js'
import { splitMultiGamePgn } from '@/utilities/pgnParser'

export type Line = [string, string, string, string]
export type Move = { san: string; next: Move[]; note?: string; hint?: string; marks?: string }
export type Chapter = { title: string; fen: string; root: Move; video?: string }
export type Book = { title: string; chapters: Chapter[] }
export type Assignment = { id: string; book: Book; students: string[]; due: string }
export type Score = {
  study: string
  student: string
  chapter: number
  correct: number
  attempts: number
  days: string[]
  level: number
  due: string
  mistakes: string[]
  mode: string
}
export type Roster = { id: string; name: string; students: string[] }
export type Library = {
  assignments: Assignment[]
  scores: Score[]
  batches: Roster[]
  people: { id: string; name: string }[]
}
export const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ')
export const day = (stamp = Date.now()) => new Date(stamp + 19800000).toISOString().slice(0, 10)
export function streak(days: string[]) {
  const seen = new Set(days)
  let count = 0
  const start = seen.has(day()) ? 0 : 1
  while (seen.has(day(Date.now() - (start + count) * 86400000))) count++
  return count
}
export function position(ch: Chapter, path: number[]) {
  const game = new Chess(ch.fen)
  let node = ch.root
  for (const index of path) {
    node = node.next[index]
    game.move(node.san)
  }
  return { game, node }
}
export const blank = (san = ''): Move => ({ san, next: [] })
export function parseChapter(title: string, raw: string, fen = DEFAULT_POSITION): Chapter {
  const root = blank()
  let parent = root,
    current = root
  let game = new Chess(fen),
    before = fen
  const stack: { parent: Move; current: Move; fen: string; before: string }[] = []
  const text = raw.replace(/^\s*\[\w+\s+"(?:[^"\\]|\\.)*"\s*\]\s*$/gm, '').replace(/;[^\n]*/g, '')
  for (const [token] of text.matchAll(/\{[^}]*\}|[()]|\$\d+|\d+\.+|[^\s(){}$]+/g)) {
    if (token === '(') {
      if (current === root) throw Error('Variation without preceding move')
      stack.push({ parent, current, fen: game.fen(), before })
      game = new Chess(before)
      current = parent
    } else if (token === ')') {
      const state = stack.pop()
      if (!state) throw Error('Unexpected closing variation')
      game = new Chess(state.fen)
      parent = state.parent
      current = state.current
      before = state.before
    } else if (token.startsWith('{')) {
      const comment = token.slice(1, -1)
      const marks = Array.from(comment.matchAll(/\[%c(?:al|sl) ([^\]]+)\]/g), (m) => m[1])
      if (marks.length) current.marks = marks.join(',')
      const hint = comment.match(/\[%hint ([^\]]+)\]/)
      if (hint) current.hint = hint[1]
      current.note = [current.note, comment.replace(/\[%[^\]]+\]/g, '').trim()]
        .filter(Boolean)
        .join(' ')
    } else if (!/^(\d+\.+|\.+|\$.*|1-0|0-1|1\/2-1\/2|\*)$/.test(token)) {
      before = game.fen()
      const san = game.move(token).san
      parent = current
      current = parent.next.find((n) => n.san === san) ?? blank(san)
      if (!parent.next.includes(current)) parent.next.push(current)
      const glyph = token.match(/[!?]+$/)
      if (glyph) current.note = glyph[0]
    }
  }
  if (stack.length) throw Error('Unfinished variation')
  return { title, root, fen }
}
export function importPgn(raw: string) {
  return splitMultiGamePgn(raw).map((pgn, i) =>
    parseChapter(
      pgn.match(/\[Event "([^"]+)"/)?.[1] || 'Game ' + (i + 1),
      pgn,
      pgn.match(/\[FEN "([^"]+)"/)?.[1],
    ),
  )
}
export function exportPgn(ch: Chapter) {
  const clean = (s: string) => s.replace(/[{}\[\]]/g, ' ')
  function comment(n: Move) {
    const tags = [n.note && clean(n.note), n.hint && '[%hint ' + clean(n.hint) + ']']
    for (const [type, len] of [
      ['cal', 5],
      ['csl', 3],
    ] as const) {
      const marks = n.marks?.split(',').filter((x) => x.length === len)
      if (marks?.length) tags.push('[%' + type + ' ' + marks.join(',') + ']')
    }
    return tags.some(Boolean) ? ' {' + tags.filter(Boolean).join(' ') + '}' : ''
  }
  function emit(nodes: Move[], ply: number): string {
    if (!nodes.length) return ''
    const [first, ...others] = nodes
    return (
      Math.floor(1 + ply / 2) +
      (ply % 2 ? '... ' : '. ') +
      first.san +
      comment(first) +
      ' ' +
      others.map((n) => '(' + emit([n], ply) + ') ').join('') +
      emit(first.next, ply + 1)
    )
  }
  const fields = ch.fen.split(' ')
  return (
    '[Event "' +
    ch.title.replace(/["\r\n\\]/g, ' ') +
    '"]\n' +
    (ch.fen === DEFAULT_POSITION ? '' : '[SetUp "1"]\n[FEN "' + ch.fen + '"]\n') +
    '\n' +
    comment(ch.root) +
    ' ' +
    emit(ch.root.next, (Number(fields[5]) - 1) * 2 + Number(fields[1] === 'b')) +
    '*'
  )
}
export function validateBook(book: Book) {
  const check = (v: string, max: number) => {
    if (typeof v !== 'string' || !v.trim() || v.length > max) throw Error('Check lesson text')
  }
  check(book.title, 120)
  if (!Array.isArray(book.chapters) || !book.chapters.length || book.chapters.length > 60)
    throw Error('Use 1–60 chapters per study')
  let count = 0
  for (const ch of book.chapters) {
    check(ch.title, 160)
    if (
      ch.video &&
      !/^https:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+/.test(ch.video)
    )
      throw Error('Use a YouTube video link')
    if (!ch.root.next.length) throw Error('Add a move to every chapter')
    function visit(node: Move, game: Chess, depth: number) {
      if (++count > 1500 || depth > 200 || !Array.isArray(node.next))
        throw Error('Split large studies into smaller books')
      if (node.note) check(node.note, 2000)
      if (node.hint) check(node.hint, 250)
      if (node.marks && !/^([GRYB][a-h][1-8]([a-h][1-8])?,?){1,30}$/.test(node.marks))
        throw Error('Check board markings')
      for (const child of node.next) {
        if (
          typeof child.san !== 'string' ||
          child.san.length > 10 ||
          game.move(child.san).san !== child.san
        )
          throw Error('Invalid move')
        visit(child, game, depth + 1)
        game.undo()
      }
    }
    visit(ch.root, new Chess(ch.fen), 0)
  }
}
export function assess(ch: Chapter, side: string, moves: string[]) {
  if (!['w', 'b', 'both'].includes(side) || !Array.isArray(moves) || moves.length > 400)
    throw Error('Invalid attempt')
  let node = ch.root,
    correct = 0,
    attempts = 0
  const game = new Chess(ch.fen),
    mistakes = new Set<string>()
  for (const san of moves) {
    if (!node.next.length || typeof san !== 'string' || san.length > 10)
      throw Error('Invalid continuation')
    const next = node.next.find((n) => n.san === san)
    const player = side === 'both' || side === game.turn()
    if (!next) {
      if (!player) throw Error('Invalid reply')
      mistakes.add(game.history().join(' '))
      attempts++
      continue
    }
    if (player) {
      attempts++
      correct++
    }
    game.move(san)
    node = next
  }
  if (node.next.length || !attempts) throw Error('Finish the line')
  return { correct, attempts, mistakes: [...mistakes] }
}
export function schedule(old: Score | undefined, result: ReturnType<typeof assess>) {
  const today = day()
  const level = result.mistakes.length
    ? 0
    : Math.min(5, (old?.level || 0) + Number(!old?.days.includes(today)))
  return {
    ...result,
    level,
    days: [...new Set([...(old?.days || []), today])].slice(-366),
    due: day(Date.now() + [1, 2, 4, 7, 14, 30][level] * 86400000),
  }
}
