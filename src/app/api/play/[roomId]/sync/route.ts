import { finishGame } from '@/lib/chess/finish-game'
import { Chess } from 'chess.js'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { OnlineGame } from '@/payload-types'
import { getLiveGameFromPostgres, updateLiveGameInPostgres } from '@/lib/supabase/live-store'
import { isSupabasePostgresConfigured } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

interface Params {
  params: Promise<{ roomId: string }>
}

export async function POST(req: Request, { params }: Params) {
  try {
    const { roomId } = await params
    const body = await req.json().catch(() => ({}))
    const { fen, pgn, status, winner } = body

    const payload = await getPayload({ config })

    if (isSupabasePostgresConfigured()) {
      const pgGame = await getLiveGameFromPostgres(roomId)
      if (pgGame) {
        const role = body.role
        const storedKey = role === 'host' ? pgGame.auth.hostKey : pgGame.auth.challengerKey
        if (!['host', 'challenger'].includes(role) || !body.key || storedKey !== body.key) {
          return NextResponse.json({}, { status: 403 })
        }
        if (
          pgGame.status === status &&
          pgGame.winner === winner &&
          pgGame.fen === fen &&
          pgGame.pgn === pgn &&
          status !== 'active' &&
          status !== 'waiting'
        ) {
          return NextResponse.json({ success: true })
        }

        const side = (role === 'host') === (pgGame.hostColor === 'white') ? 'white' : 'black'
        const opposite = side === 'white' ? 'black' : 'white'
        const board = new Chess()
        if (pgGame.pgn) board.loadPgn(pgGame.pgn)
        const turn = board.turn() === 'w' ? 'white' : 'black'
        const left = turn === 'white' ? pgGame.whiteTimeRemaining : pgGame.blackTimeRemaining
        const expired =
          pgGame.timeControl !== 'casual' && Number(pgGame.sinceMs) + Number(left) * 1000 <= Date.now()
        const valid =
          status === 'timeout'
            ? expired && winner !== turn && winner !== 'draw'
            : status === 'resigned'
              ? winner === opposite
              : status === 'draw'
                ? winner === 'draw' && (board.isDraw() || pgGame.drawOffer === opposite)
                : status === 'checkmate' && board.isCheckmate() && winner !== turn && winner !== 'draw'

        if (
          !valid ||
          !['white', 'black', 'draw'].includes(winner) ||
          fen !== pgGame.fen ||
          pgn !== board.pgn()
        ) {
          return NextResponse.json({}, { status: 409 })
        }

        const updated = await updateLiveGameInPostgres({
          roomId,
          gameWhere: { status: 'active', fen, pgn: pgGame.pgn },
          authWhere: { [`${role}_key`]: body.key },
          gamePatch: { status, winner },
          authPatch: {},
        })
        if (!updated) return NextResponse.json({}, { status: 409 })

        await payload.db.collections['online-games'].updateOne(
          { roomId },
          {
            $set: {
              status,
              winner,
              fen: pgGame.fen,
              pgn: pgGame.pgn,
              turn: pgGame.turn,
              whitePlayer: pgGame.whitePlayer,
              blackPlayer: pgGame.blackPlayer,
              whiteName: pgGame.whiteName,
              blackName: pgGame.blackName,
              whiteTimeRemaining: pgGame.whiteTimeRemaining,
              blackTimeRemaining: pgGame.blackTimeRemaining,
            },
          },
        )
        const syntheticGame = {
          roomId,
          whiteName: pgGame.whiteName,
          blackName: pgGame.blackName,
          whitePlayer: pgGame.whitePlayer,
          blackPlayer: pgGame.blackPlayer,
          signaling: pgGame.auth.eventId ? { event: pgGame.auth.eventId } : {},
        } as OnlineGame
        const archivedGameId = await finishGame(payload, syntheticGame, winner, pgn)
        return NextResponse.json({ success: true, archivedGameId })
      }
    }

    const { docs } = await payload.find({
      collection: 'online-games',
      where: { roomId: { equals: roomId } },
      depth: 0,
      limit: 1,
    })

    if (!docs || docs.length === 0) {
      return NextResponse.json({ error: 'Game room not found' }, { status: 404 })
    }

    const game = docs[0]
    const sig = (game.signaling || {}) as Record<string, string>
    const role = body.role
    if (!['host', 'challenger'].includes(role) || !body.key || sig[role] !== body.key)
      return NextResponse.json({}, { status: 403 })
    if (
      game.status === status &&
      game.winner === winner &&
      game.fen === fen &&
      game.pgn === pgn &&
      status !== 'active' &&
      status !== 'waiting'
    )
      return NextResponse.json({ success: true })
    const side = (role === 'host') === (game.hostColor === 'white') ? 'white' : 'black'
    const opposite = side === 'white' ? 'black' : 'white'
    const board = new Chess()
    if (game.pgn) board.loadPgn(game.pgn)
    const turn = board.turn() === 'w' ? 'white' : 'black'
    const left = turn === 'white' ? game.whiteTimeRemaining : game.blackTimeRemaining
    const expired =
      game.timeControl !== 'casual' && Number(sig.since) + Number(left) * 1000 <= Date.now()
    const valid =
      status === 'timeout'
        ? expired && winner !== turn && winner !== 'draw'
        : status === 'resigned'
          ? winner === opposite
          : status === 'draw'
            ? winner === 'draw' && (board.isDraw() || sig.draw === opposite)
            : status === 'checkmate' && board.isCheckmate() && winner !== turn && winner !== 'draw'
    if (
      !valid ||
      !['white', 'black', 'draw'].includes(winner) ||
      fen !== game.fen ||
      pgn !== board.pgn()
    )
      return NextResponse.json({}, { status: 409 })
    if (
      !(
        await payload.db.collections['online-games'].updateOne(
          { roomId, status: 'active', fen, pgn: game.pgn, ['signaling.' + role]: body.key },
          { $set: { status, winner } },
        )
      ).matchedCount
    )
      return NextResponse.json({}, { status: 409 })
    const archivedGameId = await finishGame(payload, game, winner, pgn)
    return NextResponse.json({
      success: true,
      archivedGameId,
    })
  } catch (err) {
    console.error('Error syncing game state:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
