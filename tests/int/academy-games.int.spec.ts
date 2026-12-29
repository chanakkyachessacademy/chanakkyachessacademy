// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { getPayload } from 'payload'
import config from '@payload-config'
import {
  arenaMatches,
  prepareRooms,
  openRooms,
  recordResult,
  rules,
  assignResult,
} from '@/lib/chess/academy-events'
import { getCompetition } from '@/lib/chess/tournament-competition'
import {
  nextCompetitionRound,
  competitionStandings,
  type Pairing,
} from '@/lib/chess/tournament-pairings'
import { diagramFen } from '@/components/homework/diagram'
import type { Tournament } from '@/payload-types'
import { Chess } from 'chess.js'
import { POST as sync } from '@/app/api/play/[roomId]/sync/route'
import { POST as signal } from '@/app/api/play/[roomId]/signal/route'
import { POST } from '@/app/routes/homework/route'

describe('Academy chess workflows', () => {
  it('serializes a corrected diagram and castling rights', () => {
    const cells = Array(64).fill('.')
    cells[4] = 'k'
    cells[60] = 'K'
    cells[63] = 'R'
    expect(diagramFen(cells, 'b', 'K')).toBe('4k3/8/8/8/8/8/8/4K2R b K - 0 1')
  })
  it('keeps active arena players out of new games and stops at the deadline', () => {
    const event: Tournament = {
      id: 'test',
      name: 'Event',
      slug: 'test',
      category: 'student_tournament',
      updatedAt: '',
      createdAt: '',
      players: ['a', 'b', 'c', 'd'].map((id) => ({ id, playerName: id })),
      competitionRules: { duration: 1, win: 3, draw: 1 },
    }
    const matches = arenaMatches(event, [], 100)
    const rounds = [{ matches, started: 100 }]
    expect(matches).toHaveLength(2)
    matches[0].result = '1-0'
    expect(arenaMatches(event, rounds, 60099)).toHaveLength(1)
    expect(arenaMatches(event, rounds, 60100)).toHaveLength(0)
    expect(
      competitionStandings(getCompetition(event).entrants, rounds, rules(event))[0].score,
    ).toBe(3)
  })
  it('requires a fresh knockout tiebreak after a draw', () => {
    const match: Pairing = { white: 'a', black: 'b', room: 'old', result: null }
    assignResult({ pairingFormat: 'knockout' } as Tournament, match, '1/2-1/2')
    expect(match).toEqual({ white: 'a', black: 'b', result: null, replays: 1 })
  })
  it.skipIf(!/^mongodb:\/\/127\.0\.0\.1:27017\/chess_qa_/.test(process.env.DATABASE_URL || ''))(
    'checks roster, private solutions, submissions and duplicate results in a disposable database',
    async () => {
      const payload = await getPayload({ config })
      const key = crypto.randomUUID()
      const password = 'Qa-' + crypto.randomUUID()
      async function account(name: string, coach = false) {
        return payload.create({
          collection: 'users',
          context: { isSeeding: true },
          data: {
            email: key + name + '@example.com',
            name,
            password,
            roles: coach ? ['coach'] : ['user'],
          },
        })
      }
      const coach = await account('mentor', true),
        a = await account('first'),
        b = await account('second'),
        outside = await account('outsider')
      await payload.create({
        collection: 'batches',
        data: {
          name: key,
          students: [a.id, b.id],
          coaches: [coach.id],
          isActive: true,
          level: 'advanced',
          timing: '10 AM',
          scheduleDays: ['saturday'],
        },
      })
      async function send(email: string, fields: Record<string, string>, ids: string[] = []) {
        const { token } = await payload.login({ collection: 'users', data: { email, password } })
        const form = new URLSearchParams(fields)
        ids.forEach((id) => form.append('student', id))
        return POST(
          new Request('http://localhost/routes/homework', {
            method: 'POST',
            headers: { authorization: 'JWT ' + token },
            body: form,
          }),
        )
      }
      const assignment = {
        title: key,
        action: 'assign',
        dueDate: '2030-01-01',
        instructions: 'Mate in one',
        fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
        approved: 'on',
        stockfish: 'on',
        solution: 'Qxf7#',
      }
      expect((await send(coach.email, assignment, [outside.id])).ok).toBe(false)
      const response = await send(coach.email, assignment, [a.id, b.id, a.id])
      expect(response.ok, await response.text()).toBe(true)
      const all = await payload.find({
        collection: 'homework',
        depth: 0,
        // Titles are hydrated from homework-content after the delivery query.
        where: { coach: { equals: coach.id } },
      })
      expect(all.totalDocs).toBe(2)
      expect(all.docs.every((item) => item.title === key)).toBe(true)
      const item = all.docs.find((i) => i.student === a.id)!
      const student = { ...a, collection: 'users' as const }
      expect(
        (
          await payload.findByID({
            collection: 'homework',
            id: item.id,
            user: student,
            overrideAccess: false,
          })
        ).solution,
      ).toBeUndefined()
      expect(
        await (await send(a.email, { action: 'check', id: item.id, moves: 'Qxf7#' })).json(),
      ).toMatchObject({ exact: true })
      expect((await send(b.email, { action: 'check', id: item.id, moves: 'Qxf7#' })).ok).toBe(false)
      const checked = await payload.findByID({ collection: 'homework', id: item.id, depth: 0 })
      expect(checked.attempts).toMatchObject([{ matched: true, moves: 'Qxf7#' }])
      expect(
        (
          await send(a.email, {
            action: 'submit',
            id: item.id,
            submission: 'Qxf7#',
            expectedVersion: item.updatedAt,
          })
        ).ok,
      ).toBe(true)
      expect(
        (await send(coach.email, { action: 'reviewed', id: item.id, feedback: 'Good' })).ok,
      ).toBe(true)
      const roomId = 'qa-' + crypto.randomUUID()
      const params = { params: Promise.resolve({ roomId }) }
      const playerKey = crypto.randomUUID()
      const request = (body: object) =>
        new Request('http://localhost/api/play/' + roomId, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ role: 'host', key: playerKey, ...body }),
        })
      const board = new Chess()
      await payload.create({
        collection: 'online-games',
        data: {
          roomId,
          status: 'active',
          hostColor: 'white',
          whitePlayer: a.id,
          blackPlayer: b.id,
          timeControl: '1+0',
          whiteTimeRemaining: 60,
          blackTimeRemaining: 60,
          pgn: '',
          signaling: { host: playerKey, since: Date.now() - 1000 },
        },
      })
      const turn = { action: 'move', move: { from: 'e2', to: 'e4', ply: 0 } }
      expect((await signal(request({ ...turn, key: crypto.randomUUID() }), params)).status).toBe(
        403,
      )
      expect((await signal(request(turn), params)).ok).toBe(true)
      expect((await signal(request(turn), params)).ok).toBe(true)
      board.move('e4')
      const state = await (await signal(request({ action: 'poll' }), params)).json()
      expect(state.pgn).toBe(board.pgn())
      expect(state.white).toBeLessThanOrEqual(59)
      const finish = { status: 'timeout', winner: 'white', fen: board.fen(), pgn: board.pgn() }
      expect((await sync(request(finish), params)).status).toBe(409)
      await payload.db.collections['online-games'].updateOne(
        { roomId },
        { $set: { 'signaling.since': Date.now() - 62000 } },
      )
      expect((await sync(request(finish), params)).ok).toBe(true)
      // A retry of the accepted terminal state is idempotent. A conflicting result is not.
      expect((await sync(request(finish), params)).ok).toBe(true)
      expect((await sync(request({ ...finish, winner: 'black' }), params)).status).toBe(409)
      for (const pairingFormat of ['swiss', 'round-robin', 'knockout', 'arena'] as const) {
        const event = await payload.create({
          collection: 'tournaments',
          depth: 0,
          data: {
            name: key + pairingFormat,
            slug: key + pairingFormat,
            category: 'student_tournament',
            pairingFormat,
            competitionRules: { online: true },
            players: [a, b].map((p) => ({ playerName: p.name!, userRef: p.id })),
          },
        })
        const { entrants } = getCompetition(event)
        const matches =
          pairingFormat === 'arena'
            ? arenaMatches(event, [])
            : nextCompetitionRound(pairingFormat, entrants, [])
        const rounds = [{ matches, started: Date.now() }]
        prepareRooms(event, rounds)
        await payload.db.collections.tournaments.updateOne(
          { _id: event.id },
          { $set: { competitionRounds: rounds } },
        )
        await openRooms(payload, event, rounds)
        const room = matches[0].room!
        await recordResult(payload, event.id, room, 'white')
        await recordResult(payload, event.id, room, 'black')
        const result = await payload.findByID({ collection: 'tournaments', id: event.id, depth: 0 })
        expect(getCompetition(result).rounds[0].matches[0].result).toBe('1-0')
      }
    },
    90000,
  )
})
