import { localTestPersonas } from '../../src/lib/qa-personas'
import { curriculum } from '../../src/lib/openings/courses'
import { day } from '../../src/lib/openings/study'
import { parseExternalGames } from '../../src/lib/chess/external-games'
if (
  !/^mongodb:\/\/127\.0\.0\.1:\d+\/chess_qa_open\d+$/.test(process.env.DATABASE_URL || '') ||
  process.env.QA_MAIL_CAPTURE !== '1' ||
  process.env.NODE_ENV !== 'development'
)
  throw Error('Use an isolated local demo database')
const { getPayload } = await import('payload')
const { default: config } = await import('@payload-config')
const db = await getPayload({ config })
if ((await db.count({ collection: 'opening-studies' })).totalDocs)
  throw Error('Demo requires a fresh walkthrough seed')
const batch = (
  await db.find({
    collection: 'batches',
    where: { name: { equals: 'Walkthrough practice cohort' } },
    depth: 0,
  })
).docs[0]
const coach = String(batch.coaches![0]),
  student = String(batch.students![0])
const account = await db.findByID({ collection: 'users', id: student, depth: 0 })
if (account.email !== localTestPersonas.find((p) => p.role === 'student')!.email)
  throw Error('Unexpected demo student')
await db.update({
  collection: 'batches',
  id: batch.id,
  data: { name: 'Saturday Knights · Intermediate' },
})
const date = (days: number) => day(Date.now() + 86400000 * days)
const books = curriculum()
for (const [i, title, completed, due] of [
  [0, 'Opening principles · King safety', 6, -2],
  [1, 'Italian Game · Build a strong centre', 3, 3],
  [2, 'Weekend challenge · Playing Black', 0, 7],
] as const) {
  const book = { title, chapters: books[i].chapters }
  const study = (
    await db.create({
      collection: 'opening-studies',
      data: { coach, students: [student], book, due: date(due) },
    })
  ).id
  for (let chapter = 0; chapter < completed; chapter++) {
    const attempts = [4, 5, 4, 4, 2, 5, 5, 6, 6][i * 6 + chapter]
    const correct = attempts - Number(chapter === 1)
    const summary = {
      student,
      study,
      chapter,
      correct,
      attempts,
      days: [date(i === 0 ? chapter - 9 : chapter - 3)],
      mode: chapter % 2 ? 'Test' : 'Practice',
      level: correct === attempts ? 2 : 0,
      due: date(chapter + 1),
      mistakes: [],
    }
    await db.create({
      collection: 'opening-scores',
      data: { student, study, attemptKey: [study, student, chapter].join(':'), summary },
    })
  }
}
const examples = [
  '1. e4 e5 2. Bc4 Nc6 3. Nf3 Nf6 4. d3 Bc5 5. O-O d6',
  '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+',
  '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O',
  '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6',
]
for (const provider of ['lichess', 'chess-com'] as const) {
  const username = provider === 'lichess' ? 'aarav_knight' : 'aarav64'
  const games = examples.flatMap((line, i) => {
    const result = ['0-1', '1-0', '1/2-1/2', '1-0'][i]
    const opponent = ['RookRider', 'QueenSide27', 'KnightPath', 'BishopPair'][i]
    return parseExternalGames(
      '[Event "Weekend rapid"]\n[White "' +
        username +
        '"]\n[Black "' +
        opponent +
        '"]\n[Result "' +
        result +
        '"]\n\n' +
        line +
        ' ' +
        result,
    ).map((g) => ({ ...g, id: String(i + 1) }))
  })
  await db.create({
    collection: 'external-game-archives',
    data: { owner: student, provider, username, games: JSON.parse(JSON.stringify(games)) },
  })
}
console.log('Demo studies and games ready')
await db.destroy()
process.exit(0)
