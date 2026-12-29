import { createHash } from 'node:crypto'
import type { Payload } from 'payload'
import { ProviderError, recentGames } from './external-game-provider'
import type { ExternalGame, GameProvider } from './external-games'
import { publicChessUsername } from './external-games'
import type { User } from '@/payload-types'

export const profileKey = { 'chess-com': 'chessCom', lichess: 'lichess' } as const

export async function queueExternalArchive(payload: Payload, owner: string, provider: GameProvider, username: string | null, dueAt = new Date()) {
  const model = payload.db.collections['external-game-archives']
  if (!username) {
    await model.deleteOne({ owner, provider })
    return
  }
  try {
    await model.updateOne({ owner, provider }, { $setOnInsert: { owner, provider, username, nextSyncAt: dueAt } }, { upsert: true })
  } catch (error) {
    if (!(error && typeof error === 'object' && 'code' in error && error.code === 11000)) throw error
  }
  await model.updateOne({ owner, provider, username: { $ne: username } }, {
    $set: { username, games: [], nextSyncAt: dueAt },
    $unset: { syncedAt: '', activity: '', activityDue: '', activityFailed: '' },
  })
}

function gameKey(game: ExternalGame) {
  const id = game.pgn.match(/^\[(?:Site|Link) "(https:\/\/(?:www\.chess\.com\/(?:game\/)?(?:live|daily)\/[a-fA-F0-9-]+|lichess\.org\/(?:game\/)?[a-zA-Z0-9]{8}))(?:[/?#][^"]*)?"\]/m)?.[1]
  return createHash('sha256').update(id ?? game.pgn).digest('hex').slice(0, 24)
}

export function mergeExternalGames(recent: ExternalGame[], previous: ExternalGame[]) {
  const games = new Map<string, ExternalGame>()
  for (const game of [...recent, ...previous]) {
    const id = gameKey(game)
    if (!games.has(id)) games.set(id, { ...game, id })
    if (games.size === 100) break
  }
  return [...games.values()]
}

export async function getExternalArchive(payload: Payload, user: User, provider: GameProvider) {
  const { docs: [doc] } = await payload.find({
    collection: 'external-game-archives', user, overrideAccess: false, depth: 0, limit: 1,
    where: { owner: { equals: user.id }, provider: { equals: provider }, username: { equals: user.chessProfiles?.[profileKey[provider]] ?? '' } },
  })
  return doc ? { games: (doc.games ?? []) as unknown as ExternalGame[], syncedAt: doc.syncedAt } : null
}

export async function archiveExternalGames(payload: Payload, owner: string, provider: GameProvider, username: string, games: ExternalGame[]) {
  const model = payload.db.collections['external-game-archives']
  for (let attempt = 0; attempt < 3; attempt++) {
    const currentOwner = await payload.findByID({ collection: 'users', id: owner, depth: 0, select: { chessProfiles: true }, disableErrors: true })
    if (currentOwner?.chessProfiles?.[profileKey[provider]] !== username) return
    const previous = await model.findOne({ owner, provider }).lean<{
      _id: unknown; username: string; updatedAt: Date; games?: ExternalGame[]
    }>()
    const now = new Date()
    const data = {
      ...(previous && previous.username !== username ? { activity: null, activityDue: null, activityFailed: false } : {}),
      username, games: mergeExternalGames(games,
        previous?.username === username ? previous.games ?? [] : []),
      syncedAt: now, nextSyncAt: new Date(now.getTime() + 6 * 3600_000), updatedAt: now,
    }
    try {
      if (previous) {
        const updated = await model.updateOne({ _id: previous._id, updatedAt: previous.updatedAt }, { $set: data })
        if (updated.matchedCount) return
      } else {
        await model.create({ owner, provider, ...data })
        return
      }
    } catch (error) {
      if (!(error && typeof error === 'object' && 'code' in error && error.code === 11000)) throw error
    }
  }
  throw new Error('Could not persist concurrent archive updates')
}

export async function reconcileExternalProfiles(payload: Payload, now: Date) {
  // Accounts that linked profiles before archives existed enter the same queue.
  const { docs: users } = await payload.find({
    collection: 'users', depth: 0, pagination: false, select: { chessProfiles: true },
    where: { or: [
      { 'chessProfiles.chessCom': { exists: true, not_equals: null } },
      { 'chessProfiles.lichess': { exists: true, not_equals: null } },
    ] },
  })
  const model = payload.db.collections['external-game-archives']
  const active = await model.find({}, { owner: 1, provider: 1, username: 1 }).lean<{ owner: unknown; provider: string; username: string }[]>()
  const queued = new Map(active.map(({ owner, provider, username }) => [`${String(owner)}:${provider}`, username]))
  for (const user of users) {
    for (const provider of ['chess-com', 'lichess'] as const) {
      const username = publicChessUsername(user.chessProfiles?.[profileKey[provider]] ?? '')
      if (username && queued.get(`${user.id}:${provider}`) !== username) await queueExternalArchive(payload, user.id, provider, username, now)
    }
  }
}

export async function syncExternalArchives(payload: Payload, now: Date, loadGames = recentGames) {
  const model = payload.db.collections['external-game-archives']
  const due = await payload.find({
    collection: 'external-game-archives', depth: 0, limit: 4, sort: 'nextSyncAt',
    where: { nextSyncAt: { less_than_equal: now.toISOString() } },
  })
  let synced = 0
  let deferred = 0
  for (const entry of due.docs) {
    const owner = typeof entry.owner === 'string' ? entry.owner : entry.owner.id
    const lease = new Date(now.getTime() + 10 * 60_000)
    const claim = await model.updateOne({ _id: entry.id, nextSyncAt: { $lte: now } }, { $set: { nextSyncAt: lease } })
    if (!claim.modifiedCount) continue
    const profile = await payload.findByID({ collection: 'users', id: owner, depth: 0, select: { chessProfiles: true }, disableErrors: true })
    const username = profile?.chessProfiles?.[profileKey[entry.provider]]
    if (!username) {
      await model.deleteOne({ _id: entry.id, nextSyncAt: lease })
      continue
    }
    try {
      await archiveExternalGames(payload, owner, entry.provider, username, await loadGames(entry.provider, username))
      synced++
    } catch (error) {
      const delay = error instanceof ProviderError && error.status === 404 ? 24 * 3600_000 : 3600_000
      await model.updateOne({ _id: entry.id, nextSyncAt: lease }, { $set: { nextSyncAt: new Date(now.getTime() + delay) } })
      deferred++
    }
  }
  return { synced, deferred }
}
