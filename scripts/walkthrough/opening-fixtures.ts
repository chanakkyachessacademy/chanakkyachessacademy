import { localTestPersonas } from '../../src/lib/qa-personas'
import { parseExternalGames } from '../../src/lib/chess/external-games'
if (
  !/^mongodb:\/\/127\.0\.0\.1:\d+\/chess_qa_open\d+$/.test(process.env.DATABASE_URL || '') ||
  process.env.QA_MAIL_CAPTURE !== '1'
)
  throw Error('Local QA only')
const { getPayload } = await import('payload')
const { default: config } = await import('@payload-config')
const db = await getPayload({ config })
const owner = (
  await db.find({
    collection: 'users',
    where: { email: { equals: localTestPersonas.find((p) => p.role === 'student')!.email } },
    limit: 1,
  })
).docs[0].id
for (const provider of ['lichess', 'chess-com'] as const) {
  const games = parseExternalGames(
    '[Event "Opening test"]\n[White "DemoWhite"]\n[Black "DemoBlack"]\n[Result "1-0"]\n\n1. e4 e5 2. Bc4 Nc6 1-0',
  )
  if (!games.length) throw Error('Empty game')
  const existing = await db.find({
    collection: 'external-game-archives',
    where: { owner: { equals: owner }, provider: { equals: provider } },
  })
  if (!existing.docs.length)
    await db.create({
      collection: 'external-game-archives',
      data: { owner, provider, username: 'demowhite', games: JSON.parse(JSON.stringify(games)) },
    })
}
console.log('Two provider fixtures ready')
await db.destroy()
process.exit(0)
