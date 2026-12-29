import { Chess } from 'chess.js'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
// CC0, https://github.com/lichess-org/chess-openings
const revision = '48a8c0e733facfdc9a3723fe882e51ec28014074'
const rows = []
const cache = new Map([['', new Chess().fen()]])
for (const volume of 'abcde') {
  const data = execFileSync(
    'curl',
    [
      '-fsSL',
      'https://raw.githubusercontent.com/lichess-org/chess-openings/' +
        revision +
        '/' +
        volume +
        '.tsv',
    ],
    { encoding: 'utf8' },
  )
  for (const row of data.trim().split(/\r?\n/).slice(1)) {
    const [eco, name, pgn] = row.split('\t')
    let line = '',
      fen = cache.get('')
    for (const san of pgn.replace(/\d+\./g, '').trim().split(/\s+/)) {
      line = (line + ' ' + san).trim()
      if (!cache.has(line)) {
        const game = new Chess(fen)
        game.move(san)
        cache.set(line, game.fen())
      }
      fen = cache.get(line)
    }
    rows.push([eco, name, line, fen.split(' ').slice(0, 4).join(' ')])
  }
}
console.log(rows.length, 'named lines')
writeFileSync('public/openings-v1.json', JSON.stringify(rows))
