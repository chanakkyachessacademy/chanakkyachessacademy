'use server'
import { headers } from 'next/headers'
import { getPayload, createLocalReq } from 'payload'
import config from '@payload-config'
import { coachRoster } from '@/access/coach-roster'
import { decodePuzzle } from '@/lib/chess/lichess'
import type { Player } from '@/lib/chess/puzzle-plan'
async function staff() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || !user.roles.some((r) => r === 'admin' || r === 'coach')) throw Error('Staff only')
  return { payload, user }
}
export async function shareRows(data: string[][]) {
  const { payload, user } = await staff()
  if (!Array.isArray(data) || !data.length || data.length > 50)
    throw Error('Select up to 50 puzzles')
  const rows = data.map(decodePuzzle)
  const now = new Date()
  // Only staff may insert, with immutable validated content. Never overwrite another coach's row.
  const saved = await payload.db.collections['shared-puzzles'].bulkWrite(
    rows.map(({ id, raw }) => ({
      updateOne: {
        filter: { puzzleId: id },
        update: {
          $setOnInsert: { puzzleId: id, raw, sharedBy: user.id, createdAt: now, updatedAt: now },
        },
        upsert: true,
        timestamps: false,
      },
    })),
  )
  return saved.upsertedCount
}
export async function sharedPage(page: number) {
  const { payload, user } = await staff()
  const r = await payload.find({
    collection: 'shared-puzzles',
    user,
    overrideAccess: false,
    depth: 0,
    sort: '-createdAt',
    limit: 250,
    page,
    select: { raw: true },
  })
  return { rows: r.docs.map((d) => decodePuzzle(d.raw as string[])), next: r.nextPage }
}
export async function players(): Promise<Player[]> {
  const { payload, user } = await staff()
  const req = await createLocalReq({ user }, payload)
  const ids = await coachRoster(req)
  if (!ids.length) return []
  // Private profile fields are limited to confirmed roster members. Never return dates of birth.
  const people = await payload.find({
    collection: 'users',
    req,
    overrideAccess: true,
    where: { id: { in: ids } },
    select: { name: true, chessProfile: true, trainingGroup: true },
    pagination: false,
    depth: 0,
    sort: 'name',
  })
  const map = new Map<string, Player>()
  for (const p of people.docs)
    map.set(p.id, {
      id: p.id,
      name: p.name || 'Student',
      rating: p.chessProfile?.rating || 0,
      source: p.chessProfile?.source || '',
      groups: [p.trainingGroup ?? []].flat(),
      history: [],
      stats: Object.create(null),
    })
  const history = await payload.find({
    collection: 'homework',
    req,
    user,
    overrideAccess: false,
    where: { coach: { equals: user.id }, student: { in: ids }, contentId: { exists: true } },
    pagination: false,
    depth: 0,
    select: {
      puzzles: true,
      coach: true,
      student: true,
      contentId: true,
      puzzleAnswers: true,
      firstMisses: true,
      reviewMode: true,
    },
  })
  for (const h of history.docs) {
    const p = map.get(String(h.student))
    if (!p) continue
    h.puzzles?.forEach((q, i) => {
      if (!q.lichessId) return
      p.history.push(q.lichessId)
      const wrong = h.firstMisses?.includes(String(i))
      if (h.reviewMode === 'manual' || (!wrong && !h.puzzleAnswers?.[i])) return
      for (const theme of new Set(q.themes || [])) {
        if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(theme) || theme in Object.prototype) continue
        const pair = (p.stats[theme] ??= [0, 0])
        pair[1]++
        if (!wrong) pair[0]++
      }
    })
  }
  return [...map.values()].map((p) => ({ ...p, stats: { ...p.stats } }))
}
