import { createHash } from 'node:crypto'
import { Chess } from 'chess.js'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload, type Where } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'
import type { Game } from '@/payload-types'
import { extractPgnHeaders, splitMultiGamePgn } from '@/utilities/pgnParser'
import { sanitizePGN } from '@/utilities/sanitizeChessInput'

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  const portal = getPortal(user)
  if (!user || (portal !== 'admin' && portal !== 'coach')) {
    return NextResponse.json({ error: 'Unauthorized. Only coaches and administrators can import games.' }, { status: 401 })
  }

  const { pgn, tournamentId, gameType = 'popular_tournament' } = (await req.json().catch(() => null)) ?? {}
  if (typeof pgn !== 'string' || !pgn.trim()) {
    return NextResponse.json({ error: 'Missing PGN string content in request body.' }, { status: 400 })
  }
  if (pgn.length > 500_000) {
    return NextResponse.json({ error: 'Use less than 500,000 characters per PGN import.' }, { status: 413 })
  }
  if (gameType !== 'popular_tournament' && gameType !== 'student_game' && gameType !== 'coaching_exercise') {
    return NextResponse.json({ error: 'Choose a valid game category.' }, { status: 400 })
  }
  if (tournamentId && (typeof tournamentId !== 'string' || !/^[a-f0-9]{24}$/i.test(tournamentId))) {
    return NextResponse.json({ error: 'Choose a valid tournament.' }, { status: 400 })
  }

  const payload = await getPayload({ config })
  if (tournamentId && !await payload.findByID({
    collection: 'tournaments', id: tournamentId, depth: 0, user, overrideAccess: false, disableErrors: true,
  })) return NextResponse.json({ error: 'Tournament not found.' }, { status: 404 })

  const gameIds: string[] = []
  const errors: string[] = []
  let skipped = 0
  for (const [index, chunk] of splitMultiGamePgn(pgn).entries()) {
    const cleaned = sanitizePGN(chunk)
    const chess = new Chess()
    try {
      if (chunk.length > 50_000) throw new Error('PGN exceeds the per-game limit')
      chess.loadPgn(cleaned)
      if (!chess.history().length) throw new Error('Missing moves')
    } catch {
      errors.push(`Game ${index + 1} has invalid PGN or no legal moves.`)
      continue
    }

    const importFingerprint = createHash('sha256').update(JSON.stringify([tournamentId || '', cleaned])).digest('hex')
    const tournamentScope: Where = tournamentId
      ? { tournament: { equals: tournamentId } }
      : { tournament: { exists: false } }
    const duplicate: Where = { and: [tournamentScope, { pgn: { equals: cleaned } }] }
    const exists = async () => (await payload.count({
      collection: 'games', user, overrideAccess: false, where: duplicate,
    })).totalDocs > 0
    if (await exists()) {
      skipped++
      continue
    }

    const parsed = extractPgnHeaders(cleaned)
    const result: Game['result'] = parsed.result === '1-0' || parsed.result === '0-1' || parsed.result === '1/2-1/2'
      ? parsed.result : '*'
    const white = parsed.white || 'White'
    const black = parsed.black || 'Black'
    try {
      const game = await payload.create({
        collection: 'games', user, overrideAccess: false, context: { bulkGameImport: true },
        data: {
          title: `${white} vs ${black} (${result})`,
          importFingerprint, gameType, tournament: tournamentId || undefined, pgn: cleaned, result,
          white: { name: white }, black: { name: black },
        },
      })
      gameIds.push(game.id)
    } catch (error) {
      if (await exists()) skipped++
      else {
        payload.logger.error({ err: error }, 'Could not save an imported chess game')
        errors.push(`Game ${index + 1} could not be saved.`)
      }
    }
  }

  const success = gameIds.length > 0 || skipped > 0
  return NextResponse.json({ success, count: gameIds.length, gameIds, skipped, errors }, { status: success ? 200 : 400 })
}
