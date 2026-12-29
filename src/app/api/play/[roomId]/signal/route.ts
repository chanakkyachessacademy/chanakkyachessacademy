import { finishGame } from '@/lib/chess/finish-game'
import { recordResult } from '@/lib/chess/academy-events'
import { createHmac } from 'node:crypto'
import { getCurrentUser } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@payload-config'
import { cookies } from 'next/headers'
import { Chess } from 'chess.js'
import type { OnlineGame } from '@/payload-types'
import {
  getLiveGameFromPostgres,
  seedLiveGameInPostgres,
  updateLiveGameInPostgres,
  type LiveGameState,
} from '@/lib/supabase/live-store'
import { isSupabasePostgresConfigured } from '@/lib/supabase/server'

function toTurnResponse(action: string) {
  const secret = process.env.CHESS_TURN_SECRET
  const urls = process.env.CHESS_TURN_URLS?.split(',')
    .map((url) => url.trim())
    .filter((url) => /^turns?:/.test(url))
  if (action === 'join' && secret && urls?.length) {
    const username = Math.floor(Date.now() / 1000 + 7200) + ':' + crypto.randomUUID()
    const credential = createHmac('sha1', secret).update(username).digest('base64')
    return { ok: true, turn: { urls, username, credential } }
  }
  return null
}

async function handlePostgresSignal(params: {
  roomId: string
  role: 'host' | 'challenger'
  key: string
  action: string
  sdp?: unknown
  move?: { from?: unknown; to?: unknown; ply?: unknown }
  other?: unknown
  pgGame: LiveGameState
}) {
  const { roomId, role, key, action, sdp, move, other, pgGame } = params
  const fail = (status = 409) => Response.json({ error: 'Room session unavailable' }, { status })
  const response = (data: object) => Response.json(data)
  const host = role === 'host'
  const side: 'white' | 'black' = host === (pgGame.hostColor === 'white') ? 'white' : 'black'
  const opp: 'white' | 'black' = side === 'white' ? 'black' : 'white'
  const peer = host ? 'challenger' : 'host'
  const active = pgGame.status === 'active'
  const storedKey = host ? pgGame.auth.hostKey : pgGame.auth.challengerKey
  const peerKey = host ? pgGame.auth.challengerKey : pgGame.auth.hostKey

  if (!active && pgGame.status !== 'waiting') {
    if (storedKey === key && pgGame.pgn && (pgGame.status === 'checkmate' || pgGame.status === 'draw')) {
      if (action === 'move' && pgGame.auth.eventId && pgGame.winner) {
        const payload = await getPayload({ config })
        await recordResult(payload, pgGame.auth.eventId, roomId, pgGame.winner)
      }
      return response({
        finished: true,
        pgn: pgGame.pgn,
        outcome: pgGame.status,
        winner: pgGame.winner,
      })
    }
    return response({ finished: true })
  }

  let terminal: { outcome: 'checkmate' | 'draw'; winner: string; pgn: string } | undefined
  let newCookie: string | undefined
  const gameWhere: Record<string, unknown> = { status: pgGame.status }
  const authWhere: Record<string, unknown> = {}
  const gamePatch: Record<string, unknown> = {}
  const authPatch: Record<string, unknown> = {}

  if (action === 'join') {
    const user = await getCurrentUser()
    const player = side === 'white' ? pgGame.whitePlayer : pgGame.blackPlayer
    const oppPlayer = opp === 'white' ? pgGame.whitePlayer : pgGame.blackPlayer
    const storedGuest = host ? pgGame.auth.hostGuest : pgGame.auth.challengerGuest
    const cookie = (await cookies()).get(roomId)?.value
    if (player ? player !== user?.id : storedGuest ? storedGuest !== cookie : host) return fail(403)

    if (!player && !storedGuest) {
      if (user && oppPlayer === user.id) return fail(403)
      gameWhere[`${side}_player`] = null
      authWhere[`${role}_guest`] = null
      if (user) gamePatch[`${side}_player`] = user.id
      else {
        const guest = crypto.randomUUID()
        authPatch[`${role}_guest`] = guest
        newCookie = guest
      }
      gamePatch[`${side}_name`] = user?.name || 'Guest'
    }

    const graceUsed = host ? pgGame.auth.hostGraceUsed : pgGame.auth.challengerGraceUsed
    const remaining = side === 'white' ? pgGame.whiteTimeRemaining : pgGame.blackTimeRemaining
    const now = Date.now()
    const since = Number(pgGame.sinceMs)
    if (
      active &&
      roomId.startsWith('spar-') &&
      pgGame.timeControl !== 'casual' &&
      pgGame.turn === side &&
      storedKey &&
      !graceUsed &&
      since &&
      remaining &&
      now < since + remaining * 1000
    ) {
      gameWhere.since_ms = since
      authWhere[`${role}_grace_used`] = false
      authPatch[`${role}_grace_used`] = true
      gamePatch.since_ms = since + 5000
    }

    gamePatch[`${role}_target`] = null
    authPatch[`${role}_key`] = key
    gamePatch[`${role}_id`] = crypto.randomUUID()
  } else {
    if (storedKey !== key) return fail(403)
    authWhere[`${role}_key`] = key

    if (action === 'reconnect') {
      gamePatch[`${role}_target`] = null
      gamePatch[`${role}_id`] = crypto.randomUUID()
    } else if (action === 'sdp') {
      const peerId = host ? pgGame.challengerId : pgGame.hostId
      if (typeof sdp !== 'string' || sdp.length > 32000 || !other || other !== peerId) return fail()
      gameWhere[`${peer}_id`] = other
      gamePatch[`${role}_sdp`] = sdp
      gamePatch[`${role}_target`] = other
    } else if (action === 'start' && !active && peerKey) {
      gamePatch.status = 'active'
      gamePatch.since_ms = Date.now()
    } else if (action === 'move') {
      if (active && pgGame.pgn && move) {
        const saved = new Chess()
        saved.loadPgn(pgGame.pgn)
        const moves = saved.history({ verbose: true })
        const last = moves[Number(move.ply)]
        if (
          Number.isSafeInteger(move.ply) &&
          last?.from === move.from &&
          last?.to === move.to &&
          last?.color === side[0]
        ) {
          return response({
            ok: true,
            white: pgGame.whiteTimeRemaining,
            black: pgGame.blackTimeRemaining,
            elapsed: Math.max(0, Date.now() - Number(pgGame.sinceMs || Date.now())) / 1000,
          })
        }
      }
      if (
        !active ||
        pgGame.turn !== side ||
        !move ||
        typeof move.from !== 'string' ||
        typeof move.to !== 'string'
      )
        return fail()

      const board = new Chess()
      if (pgGame.pgn) board.loadPgn(pgGame.pgn)
      if (board.isGameOver() || board.history().length !== move.ply) return fail()
      try {
        board.move({ from: move.from, to: move.to, promotion: 'q' })
      } catch {
        return fail(400)
      }

      const now = Date.now()
      const currentLeft = side === 'white' ? pgGame.whiteTimeRemaining : pgGame.blackTimeRemaining
      const left = (currentLeft ?? 600) - Math.max(0, now - Number(pgGame.sinceMs || now)) / 1000
      if (pgGame.timeControl !== 'casual') {
        if (left <= 0) return fail()
        gamePatch[`${side}_time_remaining`] = left + (pgGame.incrementSeconds || 0)
      }

      if (board.isGameOver()) {
        const mate = board.isCheckmate()
        board.setHeader('Result', mate ? (side === 'white' ? '1-0' : '0-1') : '1/2-1/2')
        terminal = {
          outcome: mate ? 'checkmate' : 'draw',
          winner: mate ? side : 'draw',
          pgn: board.pgn(),
        }
        gamePatch.status = terminal.outcome
        gamePatch.winner = terminal.winner
      }

      gameWhere.fen = pgGame.fen
      gameWhere.pgn = pgGame.pgn
      Object.assign(gamePatch, {
        fen: board.fen(),
        pgn: board.pgn(),
        turn: opp,
        since_ms: now,
        draw_offer: null,
      })
    } else if (action === 'decline' && pgGame.drawOffer === opp) {
      gameWhere.draw_offer = opp
      gamePatch.draw_offer = null
    } else if (action === 'draw') {
      gamePatch.draw_offer = side
    }
  }

  if (Object.keys(gamePatch).length || Object.keys(authPatch).length) {
    const ok = await updateLiveGameInPostgres({
      roomId,
      gameWhere,
      authWhere,
      gamePatch,
      authPatch,
    })
    if (!ok) return action === 'start' ? response({ ok: true }) : fail()

    if (terminal) {
      const payload = await getPayload({ config })
      await payload.db.collections['online-games'].updateOne(
        { roomId },
        {
          $set: {
            status: terminal.outcome,
            winner: terminal.winner,
            fen: gamePatch.fen as string,
            pgn: terminal.pgn,
            turn: opp,
            whitePlayer: (gamePatch.white_player as string | undefined) ?? pgGame.whitePlayer,
            blackPlayer: (gamePatch.black_player as string | undefined) ?? pgGame.blackPlayer,
            whiteName: (gamePatch.white_name as string | undefined) ?? pgGame.whiteName,
            blackName: (gamePatch.black_name as string | undefined) ?? pgGame.blackName,
            whiteTimeRemaining:
              (gamePatch.white_time_remaining as number | undefined) ?? pgGame.whiteTimeRemaining,
            blackTimeRemaining:
              (gamePatch.black_time_remaining as number | undefined) ?? pgGame.blackTimeRemaining,
          },
        },
      )
      const syntheticGame = {
        roomId,
        whiteName: (gamePatch.white_name as string | undefined) ?? pgGame.whiteName,
        blackName: (gamePatch.black_name as string | undefined) ?? pgGame.blackName,
        whitePlayer: (gamePatch.white_player as string | undefined) ?? pgGame.whitePlayer,
        blackPlayer: (gamePatch.black_player as string | undefined) ?? pgGame.blackPlayer,
        signaling: pgGame.auth.eventId ? { event: pgGame.auth.eventId } : {},
      } as OnlineGame
      const archivedGameId = await finishGame(payload, syntheticGame, terminal.winner, terminal.pgn)
      return response({ finished: true, ...terminal, archivedGameId })
    }

    if (newCookie) {
      (await cookies()).set(roomId, newCookie, { httpOnly: true, sameSite: 'lax', path: '/' })
    }
    const turnResp = toTurnResponse(action)
    if (turnResp) return response(turnResp)

    if (action === 'move') {
      return response({
        ok: true,
        white:
          (gamePatch.white_time_remaining as number | undefined) ?? pgGame.whiteTimeRemaining,
        black:
          (gamePatch.black_time_remaining as number | undefined) ?? pgGame.blackTimeRemaining,
        elapsed: 0,
      })
    }
    return response({ ok: true })
  }

  const peerId = host ? pgGame.challengerId : pgGame.hostId
  const roleId = host ? pgGame.hostId : pgGame.challengerId
  const peerTarget = host ? pgGame.challengerTarget : pgGame.hostTarget
  const peerSDP = host ? pgGame.challengerSDP : pgGame.hostSDP
  return response({
    draw: pgGame.drawOffer ?? null,
    other: peerId,
    sdp: peerTarget === roleId ? peerSDP : null,
    name: opp === 'white' ? pgGame.whiteName : pgGame.blackName,
    active,
    pgn: pgGame.pgn,
    white: pgGame.whiteTimeRemaining,
    black: pgGame.blackTimeRemaining,
    elapsed: active ? Math.max(0, Date.now() - Number(pgGame.sinceMs || Date.now())) / 1000 : 0,
  })
}

export async function POST(req: Request, { params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params
  const fail = (status = 409) => Response.json({ error: 'Room session unavailable' }, { status })
  if (!req.headers.get('content-type')?.includes('application/json')) return fail(400)
  const { role, key, action, sdp, move, other } = (await req.json().catch(() => ({}))) || {}
  if (
    !['host', 'challenger'].includes(role) ||
    typeof key !== 'string' ||
    !/^[a-f0-9-]{36}$/.test(key)
  )
    return fail(400)

  if (isSupabasePostgresConfigured()) {
    let pgGame = await getLiveGameFromPostgres(roomId)
    if (!pgGame) {
      const payload = await getPayload({ config })
      const mongoDoc = (
        await payload.find({
          collection: 'online-games',
          where: { roomId: { equals: roomId } },
          depth: 0,
          limit: 1,
        })
      ).docs[0]
      if (!mongoDoc) return fail(404)
      const seeded = await seedLiveGameInPostgres(mongoDoc)
      if (seeded) pgGame = await getLiveGameFromPostgres(roomId)
    }
    if (pgGame) {
      return handlePostgresSignal({
        roomId,
        role: role as 'host' | 'challenger',
        key,
        action,
        sdp,
        move,
        other,
        pgGame,
      })
    }
  }

  const payload = await getPayload({ config })
  const model = payload.db.collections['online-games']
  const game = (
    await payload.find({
      collection: 'online-games',
      where: { roomId: { equals: roomId } },
      depth: 0,
      limit: 1,
    })
  ).docs[0]
  if (!game) return fail(404)
  const host = role === 'host'
  const side = host === (game.hostColor === 'white') ? 'white' : 'black'
  const opp = side === 'white' ? 'black' : 'white'
  const peer = host ? 'challenger' : 'host'
  const sig = (game.signaling || {}) as Record<string, string>
  const active = game.status === 'active'
  if (!active && game.status !== 'waiting') {
    if (sig[role] === key && game.pgn && (game.status === 'checkmate' || game.status === 'draw')) {
      if (action === 'move' && sig.event && game.winner)
        await recordResult(payload, sig.event, roomId, game.winner)
      return Response.json({
        finished: true,
        pgn: game.pgn,
        outcome: game.status,
        winner: game.winner,
      })
    }
    return Response.json({ finished: true })
  }
  let terminal: { outcome: 'checkmate' | 'draw'; winner: string; pgn: string } | undefined
  let newCookie: string | undefined
  const filter: Record<string, unknown> = { roomId, status: game.status }
  const set: Record<string, unknown> = {}
  const response = (data: object) => Response.json(data)
  if (action === 'join') {
    const user = await getCurrentUser()
    const player = game[(side + 'Player') as 'whitePlayer' | 'blackPlayer']
    const cookie = (await cookies()).get(roomId)?.value
    if (player ? player !== user?.id : sig[role + 'Guest'] ? sig[role + 'Guest'] !== cookie : host)
      return fail(403)
    if (!player && !sig[role + 'Guest']) {
      if (user && game[(opp + 'Player') as 'whitePlayer' | 'blackPlayer'] === user.id)
        return fail(403)
      filter[side + 'Player'] = null
      filter['signaling.' + role + 'Guest'] = null
      if (user) set[side + 'Player'] = user.id
      else {
        const guest = crypto.randomUUID()
        set['signaling.' + role + 'Guest'] = guest
        newCookie = guest
      }
      set[side + 'Name'] = user?.name || 'Guest'
    }
    // One allowance per seat on a live friendly clock. A concurrent move must win.
    const grace = role + 'GraceUsed'
    const remaining = side === 'white' ? game.whiteTimeRemaining : game.blackTimeRemaining
    const now = Date.now()
    const since = Number(sig.since)
    if (
      active &&
      roomId.startsWith('spar-') &&
      game.timeControl !== 'casual' &&
      game.turn === side &&
      sig[role] &&
      !sig[grace] &&
      since &&
      remaining &&
      now < since + remaining * 1000
    ) {
      filter['signaling.since'] = since
      filter['signaling.' + grace] = null
      set['signaling.' + grace] = true
      set['signaling.since'] = since + 5000
    }
    set['signaling.' + role + 'Target'] = null
    set['signaling.' + role] = key
    set['signaling.' + role + 'Id'] = crypto.randomUUID()
  } else {
    if (sig[role] !== key) return fail(403)
    filter['signaling.' + role] = key
    if (action === 'reconnect') {
      set['signaling.' + role + 'Target'] = null
      set['signaling.' + role + 'Id'] = crypto.randomUUID()
    } else if (action === 'sdp') {
      if (typeof sdp !== 'string' || sdp.length > 32000 || !other || other !== sig[peer + 'Id'])
        return fail()
      filter['signaling.' + peer + 'Id'] = other
      set['signaling.' + role + 'SDP'] = sdp
      set['signaling.' + role + 'Target'] = other
    } else if (action === 'start' && !active && sig[peer]) {
      set.status = 'active'
      set['signaling.since'] = Date.now()
    } else if (action === 'move') {
      if (active && game.pgn && move) {
        const saved = new Chess()
        saved.loadPgn(game.pgn)
        const moves = saved.history({ verbose: true })
        const last = moves[move.ply]
        if (
          Number.isSafeInteger(move.ply) &&
          last?.from === move.from &&
          last?.to === move.to &&
          last?.color === side[0]
        ) {
          return response({
            ok: true,
            white: game.whiteTimeRemaining,
            black: game.blackTimeRemaining,
            elapsed: Math.max(0, Date.now() - Number(sig.since || Date.now())) / 1000,
          })
        }
      }
      if (
        !active ||
        game.turn !== side ||
        !move ||
        typeof move.from !== 'string' ||
        typeof move.to !== 'string'
      )
        return fail()
      const board = new Chess()
      if (game.pgn) board.loadPgn(game.pgn)
      if (board.isGameOver() || board.history().length !== move.ply) return fail()
      try {
        board.move({ from: move.from, to: move.to, promotion: 'q' })
      } catch {
        return fail(400)
      }
      const now = Date.now()
      const time = (side + 'TimeRemaining') as 'whiteTimeRemaining' | 'blackTimeRemaining'
      const left = (game[time] ?? 600) - Math.max(0, now - Number(sig.since || now)) / 1000
      if (game.timeControl !== 'casual') {
        if (left <= 0) return fail()
        set[time] = left + (game.incrementSeconds || 0)
      }
      if (board.isGameOver()) {
        const mate = board.isCheckmate()
        board.setHeader('Result', mate ? (side === 'white' ? '1-0' : '0-1') : '1/2-1/2')
        terminal = {
          outcome: mate ? 'checkmate' : 'draw',
          winner: mate ? side : 'draw',
          pgn: board.pgn(),
        }
        set.status = terminal.outcome
        set.winner = terminal.winner
      }
      filter.fen = game.fen
      filter.pgn = game.pgn
      Object.assign(set, {
        fen: board.fen(),
        pgn: board.pgn(),
        turn: opp,
        'signaling.since': now,
        'signaling.draw': null,
      })
    } else if (action === 'decline' && sig.draw === opp) {
      filter['signaling.draw'] = opp
      set['signaling.draw'] = null
    } else if (action === 'draw') set['signaling.draw'] = side
  }
  if (Object.keys(set).length) {
    if (!(await model.updateOne(filter, { $set: set })).matchedCount)
      return action === 'start' ? response({ ok: true }) : fail()
    if (terminal) {
      const archivedGameId = await finishGame(payload, game, terminal.winner, terminal.pgn)
      return response({ finished: true, ...terminal, archivedGameId })
    }
    if (newCookie)
      (await cookies()).set(roomId, newCookie, { httpOnly: true, sameSite: 'lax', path: '/' })
    const turnResp = toTurnResponse(action)
    if (turnResp) return response(turnResp)
    if (action === 'move') {
      return response({
        ok: true,
        white: (set.whiteTimeRemaining as number | undefined) ?? game.whiteTimeRemaining,
        black: (set.blackTimeRemaining as number | undefined) ?? game.blackTimeRemaining,
        elapsed: 0,
      })
    }
    return response({ ok: true })
  }
  return response({
    draw: sig.draw ?? null,
    other: sig[peer + 'Id'],
    sdp: sig[peer + 'Target'] === sig[role + 'Id'] ? sig[peer + 'SDP'] : null,
    name: game[(opp + 'Name') as 'whiteName' | 'blackName'],
    active,
    pgn: game.pgn,
    white: game.whiteTimeRemaining,
    black: game.blackTimeRemaining,
    elapsed: active ? Math.max(0, Date.now() - Number(sig.since || Date.now())) / 1000 : 0,
  })
}
