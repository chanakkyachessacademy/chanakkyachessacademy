import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'
import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { NextRequest } from 'next/server'
import { POST } from '@/app/api/games/bulk-import/route'
import * as authLib from '@/lib/auth'

const DEMO_MULTI_PGN = `
[Event "FIDE World Championship 2023"]
[Site "Astana KAZ"]
[Date "2023.04.09"]
[Round "1"]
[White "Nepomniachtchi, Ian"]
[Black "Ding, Liren"]
[Result "1/2-1/2"]
[WhiteElo "2795"]
[BlackElo "2788"]
[WhiteTitle "GM"]
[BlackTitle "GM"]
[ECO "E46"]
[Opening "Nimzo-Indian Defense"]

1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 O-O 5. Bd2 d5 6. a3 Be7 7. Nf3 c5 8. dxc5 Bxc5 9. Qc2 dxc4 10. Bxc4 Nbd7 1/2-1/2

[Event "Tata Steel Masters 2024"]
[Site "Wijk aan Zee NED"]
[Date "2024.01.14"]
[Round "2"]
[White "Carlsen, Magnus"]
[Black "Anand, Viswanathan"]
[Result "1-0"]
[WhiteElo "2830"]
[BlackElo "2754"]
[WhiteTitle "GM"]
[BlackTitle "GM"]
[ECO "C50"]
[Opening "Giuoco Piano"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. d3 Nf6 5. c3 d6 6. O-O a6 7. a4 Ba7 8. Re1 O-O 9. h3 h6 10. Nbd2 Be6 1-0

[Event "Academy Student Championship 2026"]
[Site "Madurai IND"]
[Date "2026.02.15"]
[Round "3"]
[White "Rohan Student"]
[Black "Priya Student"]
[Result "0-1"]
[WhiteElo "1450"]
[BlackElo "1520"]
[WhiteTitle "None"]
[BlackTitle "None"]
[ECO "B01"]
[Opening "Scandinavian Defense"]

1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 4. d4 Nf6 5. Nf3 Bg4 6. h3 Bh5 7. g4 Bg6 8. Ne5 Nbd7 9. Nc4 Qa6 10. Bf4 Qe6+ 0-1
`

describe('Bulk PGN Import API Route Integration', () => {
  let payload: Payload
  let coachUserId: string
  const importedGameIds: string[] = []

  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })

    const coach = await payload.create({
      collection: 'users',
      data: {
        email: `coach_bulk_import_${Date.now()}@test.com`,
        password: 'Password123!',
        name: 'Bulk Import Coach',
        roles: ['coach'],
      },
    })
    coachUserId = coach.id
  })

  afterAll(async () => {
    // Cleanup imported games
    for (const id of importedGameIds) {
      try {
        await payload.delete({
          collection: 'games',
          id,
        })
      } catch {}
    }
  })

  it('rejects unauthenticated requests with HTTP 401 Unauthorized', async () => {
    vi.spyOn(authLib, 'getCurrentUser').mockResolvedValue(null)

    const req = new NextRequest('http://localhost:3000/api/games/bulk-import', {
      method: 'POST',
      body: JSON.stringify({ pgn: DEMO_MULTI_PGN }),
    })

    const res = await POST(req)
    expect(res.status).toBe(401)
    const json = await res.json()
    expect(json.error).toMatch(/Unauthorized/)
  })

  it('rejects regular students (roles: ["user"]) with HTTP 401', async () => {
    vi.spyOn(authLib, 'getCurrentUser').mockResolvedValue({
      id: 'student_999',
      roles: ['user'],
    } as any)

    const req = new NextRequest('http://localhost:3000/api/games/bulk-import', {
      method: 'POST',
      body: JSON.stringify({ pgn: DEMO_MULTI_PGN }),
    })

    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('rejects requests missing PGN body with HTTP 400 Bad Request', async () => {
    vi.spyOn(authLib, 'getCurrentUser').mockResolvedValue({
      id: coachUserId,
      roles: ['coach'],
    } as any)

    const req = new NextRequest('http://localhost:3000/api/games/bulk-import', {
      method: 'POST',
      body: JSON.stringify({ pgn: '' }),
    })

    const res = await POST(req)
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toMatch(/Missing PGN string content/i)
  })

  it('successfully imports multi-game demo PGN, auto-parsing headers and moves', async () => {
    vi.spyOn(authLib, 'getCurrentUser').mockResolvedValue({
      id: coachUserId,
      roles: ['coach'],
    } as any)

    const req = new NextRequest('http://localhost:3000/api/games/bulk-import', {
      method: 'POST',
      body: JSON.stringify({
        pgn: DEMO_MULTI_PGN,
        gameType: 'popular_tournament',
      }),
    })

    const res = await POST(req)
    expect(res.status).toBe(200)

    const json = await res.json()
    expect(json.success).toBe(true)
    expect(json.count).toBe(3)
    expect(json.gameIds).toHaveLength(3)

    importedGameIds.push(...json.gameIds)

    // Verify first game in database
    const game1 = await payload.findByID({
      collection: 'games',
      id: json.gameIds[0],
    })
    expect(game1).toBeDefined()
    expect(game1.white.name).toBe('Nepomniachtchi, Ian')
    expect(game1.black.name).toBe('Ding, Liren')
    expect(game1.white.rating).toBe(2795)
    expect(game1.black.rating).toBe(2788)
    expect(game1.white.fideTitle).toBe('GM')
    expect(game1.result).toBe('1/2-1/2')
    expect(game1.eco).toBe('E46')

    // Verify second game in database
    const game2 = await payload.findByID({
      collection: 'games',
      id: json.gameIds[1],
    })
    expect(game2).toBeDefined()
    expect(game2.white.name).toBe('Carlsen, Magnus')
    expect(game2.black.name).toBe('Anand, Viswanathan')
    expect(game2.result).toBe('1-0')
    expect(game2.eco).toBe('C50')

    // Verify third game in database
    const game3 = await payload.findByID({
      collection: 'games',
      id: json.gameIds[2],
    })
    expect(game3).toBeDefined()
    expect(game3.white.name).toBe('Rohan Student')
    expect(game3.black.name).toBe('Priya Student')
    expect(game3.result).toBe('0-1')
    expect(game3.eco).toBe('B01')
  })
})
