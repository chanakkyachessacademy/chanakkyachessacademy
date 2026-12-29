'use server'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { decodePuzzle, level } from '@/lib/chess/lichess'

export async function publishPuzzle(raw: string[], replace?: string) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || !user.roles.some((role) => role === 'coach' || role === 'admin'))
    throw Error('Staff only')
  const p = decodePuzzle(raw)
  const day = new Date().toISOString().slice(0, 10)
  const {
    docs: [current],
  } = await payload.find({
    collection: 'daily-puzzles',
    depth: 0,
    limit: 1,
    sort: '-createdAt',
    user,
    overrideAccess: false,
    where: {
      puzzleDate: {
        greater_than_equal: day + 'T00:00:00.000Z',
        less_than_equal: day + 'T23:59:59.999Z',
      },
    },
  })
  if (current && current.id !== replace) return { confirm: current.id, title: current.title }
  if (replace && !current) throw Error('Date changed')
  // New record keeps previous attempts attached to their original position.
  const themes = [
    'fork',
    'pin',
    'skewer',
    'endgame',
    'deflection',
    'decoy',
    'zwischenzug',
    'discovered-attack',
    'double-check',
    'back-rank-mate',
  ] as const
  const theme = themes.find((t) =>
    p.themes.some((tag) => tag.toLowerCase() === t.replaceAll('-', '')),
  )

  await payload.create({
    collection: 'daily-puzzles',
    user,
    overrideAccess: false,
    data: {
      puzzleDate: new Date().toISOString(),
      title: 'Lichess · ' + p.id,
      fen: p.fen,
      solutionPgn: p.solution,
      whoToMove: p.fen.split(' ')[1] === 'w' ? 'white' : 'black',
      rating: p.rating,
      difficulty: level(p.rating),
      theme: theme ?? (p.themes.includes('mate') ? 'mating-net' : 'other'),
    },
  })
  revalidatePath('/puzzles')
  revalidatePath('/')
  return { confirm: null, title: 'Published for ' + day + ' UTC.' }
}
