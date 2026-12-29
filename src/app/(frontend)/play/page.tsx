import React from 'react'
import config from '@payload-config'
import { getPayload } from 'payload'
import type { PlayedGameRecord } from '@/lib/db'
import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'
import { exhibitionPath } from '@/lib/chess/exhibition-path'
import { PlayLobbyClient } from './play-client'
import { academyConfig } from '@/config/academy.config'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: `Play Chess Online with a Friend | ${academyConfig.name}`,
  description: 'Create an online chess match and play with a friend instantly via shareable link with clocks, tactile sounds, and move notation.',
}

export default async function PlayPage() {
  const user = await getCurrentUser()
  const portal = getPortal(user)
  const history: PlayedGameRecord[] = []
  if (user) {
    const payload = await getPayload({ config })
    // Online rooms are admin-only. Project only this participant's completed results.
    const { docs } = await payload.find({
      collection: 'online-games',
      overrideAccess: true,
      depth: 0,
      limit: 5,
      sort: '-updatedAt',
      where: {
        or: [{ whitePlayer: { equals: user.id } }, { blackPlayer: { equals: user.id } }],
        status: { in: ['checkmate', 'draw', 'resigned', 'timeout'] },
      },
    })
    for (const match of docs) {
      const white = match.whitePlayer === user.id
      if (!match.winner || !match.status) continue
      history.push({
        roomId: match.roomId, datePlayed: match.updatedAt, savedAt: Date.parse(match.updatedAt),
        myColor: white ? 'white' : 'black',
        opponentName: (white ? match.blackName : match.whiteName) || 'Guest',
        status: match.status, winner: match.winner, timeControl: match.timeControl,
        result: match.winner === 'white' ? '1-0' : match.winner === 'black' ? '0-1' : '1/2-1/2',
        pgn: match.pgn || '',
      })
    }
  }

  return (
    <main className="min-h-screen bg-background pt-24 pb-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="mb-6 text-center">
          <Link href="/play/computer" className="inline-flex rounded-lg border bg-card px-4 py-2 text-sm font-semibold text-primary hover:bg-muted">
            Play against Stockfish
          </Link>
          {(portal === 'admin' || portal === 'coach') && (
            <Link href={exhibitionPath(portal)} className="ml-2 inline-flex rounded-lg border bg-card px-4 py-2 text-sm font-semibold text-primary hover:bg-muted">
              Host a simultaneous exhibition
            </Link>
          )}
        </div>
        <PlayLobbyClient user={user ? { name: user.name } : null} history={history} />
      </div>
    </main>
  )
}
