import Dexie, { type Table } from 'dexie'

export interface LocalAttendanceItem {
  batchId: string
  sessionDate: string
  topic?: string
  notes?: string
  records: Array<{
    studentId: string
    status: 'present' | 'absent' | 'late' | 'excused'
    remarks?: string
  }>
}

export interface PortalLocalEntry {
  scope: string
  owner: string
  key: string
  kind: 'draft' | 'snapshot' | 'attendance' | 'preference'
  data: unknown
  savedAt: number
}

export interface CachedPuzzle {
  id: string
  puzzleDate?: string
  title: string
  fen: string
  whoToMove: 'white' | 'black'
  difficulty?: string
  theme?: string
  solutionPgn: string
  solutionExplanation?: string
  cachedAt: number
}

export interface CachedGame {
  id: string
  title: string
  gameType: string
  result: string
  datePlayed?: string | null
  round?: string | null
  eco?: string | null
  openingName?: string | null
  totalMoves?: number | null
  tournament?: {
    id?: string | number
    name?: string
    slug?: string
  } | null
  white?: {
    name?: string | null
    fideTitle?: string | null
    rating?: number | null
  } | null
  black?: {
    name?: string | null
    fideTitle?: string | null
    rating?: number | null
  } | null
  keyThemes?: string[] | null
  cachedAt: number
}

export interface FavoriteGame {
  id: string
  title: string
  result: string
  whiteName?: string
  blackName?: string
  eco?: string | null
  openingName?: string | null
  tournamentName?: string | null
  addedAt: number
}

export interface PlayedGameRecord {
  guest?: boolean
  roomId: string
  datePlayed: string
  result: string
  winner: string
  status: string
  myColor: 'white' | 'black'
  opponentName?: string
  timeControl?: string
  pgn: string
  finalFen?: string
  savedAt: number
}

export interface LocalPuzzleAttempt {
  id?: number
  puzzleId: string
  solved: boolean
  timeMs?: number
  attemptedAt: number
  synced: boolean
}

export interface LocalPuzzleStats {
  id: string
  streak: number
  totalSolved: number
  lastSolvedDate: string
}

export class ChessAcademyLocalDB extends Dexie {
  portalEntries!: Table<PortalLocalEntry, [string, string]>
  cachedPuzzles!: Table<CachedPuzzle, string>
  cachedGames!: Table<CachedGame, string>
  favoriteGames!: Table<FavoriteGame, string>
  playedGamesHistory!: Table<PlayedGameRecord, string>
  puzzleAttemptsQueue!: Table<LocalPuzzleAttempt, number>
  puzzleStats!: Table<LocalPuzzleStats, string>

  constructor() {
    super('ChessAcademyLocalDB')
    this.version(1).stores({
      attendanceQueue: '++id, batchId, sessionDate, synced, createdAt',
      cachedBatches: 'id, name, cachedAt',
      cachedPuzzles: 'id, puzzleDate, cachedAt',
    })

    this.version(2).stores({
      attendanceQueue: '++id, batchId, sessionDate, synced, createdAt',
      cachedBatches: 'id, name, cachedAt',
      cachedPuzzles: 'id, puzzleDate, cachedAt',
      cachedGames: 'id, gameType, result, eco, cachedAt',
      favoriteGames: 'id, title, addedAt',
      playedGamesHistory: 'roomId, datePlayed, savedAt',
      puzzleAttemptsQueue: '++id, puzzleId, solved, synced, attemptedAt',
      puzzleStats: 'id',
    })
    this.version(3).stores({
      attendanceQueue: null,
      cachedBatches: null,
      portalEntries: '[scope+key], owner, [scope+kind]',
    })
  }
}

// Singleton local database instance
export const localDB = new ChessAcademyLocalDB()

/**
 * Cache daily puzzle locally
 */
export async function cachePuzzleLocally(puzzle: any) {
  if (typeof window === 'undefined' || !puzzle?.id) return
  await localDB.cachedPuzzles.put({
    ...puzzle,
    cachedAt: Date.now(),
  })
}

/**
 * Get cached puzzle by date or id
 */
export async function getCachedPuzzleLocally(dateKey?: string) {
  if (typeof window === 'undefined') return undefined
  if (dateKey) {
    const puzzle = await localDB.cachedPuzzles
      .filter((p) => Boolean(p.puzzleDate && p.puzzleDate.startsWith(dateKey)))
      .first()
    if (puzzle) return puzzle
  }
  return await localDB.cachedPuzzles.orderBy('cachedAt').reverse().first()
}

/**
 * Cache grandmaster/student games locally in Dexie for instant 0ms offline retrieval
 */
export async function cacheGamesLocally(games: any[]) {
  if (typeof window === 'undefined' || !games || !Array.isArray(games)) return
  const now = Date.now()
  await localDB.cachedGames.bulkPut(
    games.map((g) => ({
      id: String(g.id),
      title: g.title,
      gameType: g.gameType || 'popular_tournament',
      result: g.result || '*',
      datePlayed: g.datePlayed || null,
      round: g.round || null,
      eco: g.eco || null,
      openingName: g.openingName || null,
      totalMoves: g.totalMoves || null,
      tournament: g.tournament || null,
      white: g.white || null,
      black: g.black || null,
      keyThemes: g.keyThemes || null,
      cachedAt: now,
    }))
  )
}

/**
 * Retrieve cached games from Dexie
 */
export async function getCachedGamesLocally(): Promise<CachedGame[]> {
  if (typeof window === 'undefined') return []
  return await localDB.cachedGames.toArray()
}

/**
 * Toggle or save a favorite game in Dexie
 */
export async function toggleFavoriteGameLocally(game: {
  id: string | number
  title: string
  result: string
  white?: { name?: string | null } | null
  black?: { name?: string | null } | null
  eco?: string | null
  openingName?: string | null
  tournament?: { name?: string } | null
}): Promise<boolean> {
  if (typeof window === 'undefined') return false
  const stringId = String(game.id)
  const existing = await localDB.favoriteGames.get(stringId)

  if (existing) {
    await localDB.favoriteGames.delete(stringId)
    return false // Now removed
  } else {
    await localDB.favoriteGames.put({
      id: stringId,
      title: game.title,
      result: game.result,
      whiteName: game.white?.name || 'White',
      blackName: game.black?.name || 'Black',
      eco: game.eco,
      openingName: game.openingName,
      tournamentName: game.tournament?.name,
      addedAt: Date.now(),
    })
    return true // Now added
  }
}

/**
 * Check if a game is favorited in Dexie
 */
export async function isGameFavoritedLocally(gameId: string | number): Promise<boolean> {
  if (typeof window === 'undefined') return false
  const record = await localDB.favoriteGames.get(String(gameId))
  return Boolean(record)
}

/**
 * Get all favorite games from Dexie
 */
export async function getFavoriteGamesLocally(): Promise<FavoriteGame[]> {
  if (typeof window === 'undefined') return []
  return await localDB.favoriteGames.orderBy('addedAt').reverse().toArray()
}

/**
 * Save played P2P online game record in Dexie
 */
export async function savePlayedGameLocally(record: Omit<PlayedGameRecord, 'savedAt'>, savedAt = Date.now()) {
  if (typeof window === 'undefined') return
  await localDB.playedGamesHistory.put({
    ...record,
    savedAt,
  })
}

/**
 * Get all played online match history from Dexie
 */
export async function getPlayedGamesHistoryLocally(): Promise<PlayedGameRecord[]> {
  if (typeof window === 'undefined') return []
  return await localDB.playedGamesHistory.orderBy('savedAt').reverse().toArray()
}

/**
 * Record a puzzle attempt and update local streak in Dexie
 */
export async function recordLocalPuzzleAttempt(
  puzzleId: string,
  solved: boolean,
  timeMs?: number
): Promise<LocalPuzzleStats> {
  if (typeof window === 'undefined') {
    return { id: 'stats', streak: 0, totalSolved: 0, lastSolvedDate: '' }
  }
  const now = Date.now()
  const todayStr = new Date().toISOString().split('T')[0]

  // Add attempt record
  await localDB.puzzleAttemptsQueue.add({
    puzzleId,
    solved,
    timeMs,
    attemptedAt: now,
    synced: false,
  })

  // Update streak & total stats
  let stats = await localDB.puzzleStats.get('stats')
  if (!stats) {
    stats = {
      id: 'stats',
      streak: solved ? 1 : 0,
      totalSolved: solved ? 1 : 0,
      lastSolvedDate: solved ? todayStr : '',
    }
  } else if (solved) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
    let newStreak = stats.streak
    if (stats.lastSolvedDate === yesterday) {
      newStreak += 1
    } else if (stats.lastSolvedDate !== todayStr) {
      newStreak = 1
    }
    stats = {
      id: 'stats',
      streak: newStreak,
      totalSolved: stats.totalSolved + 1,
      lastSolvedDate: todayStr,
    }
  }

  await localDB.puzzleStats.put(stats)
  return stats
}

/**
 * Get local puzzle stats and streak from Dexie
 */
export async function getLocalPuzzleStats(): Promise<LocalPuzzleStats> {
  if (typeof window === 'undefined') {
    return { id: 'stats', streak: 0, totalSolved: 0, lastSolvedDate: '' }
  }
  const stats = await localDB.puzzleStats.get('stats')
  return stats || { id: 'stats', streak: 0, totalSolved: 0, lastSolvedDate: '' }
}
