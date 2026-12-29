import { cookies } from 'next/headers'
import React from 'react'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { getLiveGameFromPostgres } from '@/lib/supabase/live-store'
import { isSupabasePostgresConfigured } from '@/lib/supabase/server'
import { OnlineGameClient } from './game-client'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ roomId: string }>
  searchParams: Promise<{ host?: string }>
}

export default async function PlayRoomPage({ params, searchParams }: Props) {
  const { roomId } = await params
  const { host } = await searchParams

  const user = await getCurrentUser()
  const payload = await getPayload({ config: configPromise })

  const { docs } = await payload.find({
    collection: 'online-games',
    where: { roomId: { equals: roomId } },
    limit: 1,
    depth: 0,
  })

  const initialGame = docs[0]
  if (!initialGame) {
    notFound()
  }

  const pgGame = isSupabasePostgresConfigured() ? await getLiveGameFromPostgres(roomId) : null
  if (pgGame) {
    initialGame.fen = pgGame.fen
    initialGame.pgn = pgGame.pgn
    initialGame.turn = pgGame.turn
    initialGame.status = pgGame.status as typeof initialGame.status
    initialGame.winner = pgGame.winner as typeof initialGame.winner
    initialGame.whiteTimeRemaining = pgGame.whiteTimeRemaining
    initialGame.blackTimeRemaining = pgGame.blackTimeRemaining
    initialGame.whiteName = pgGame.whiteName
    initialGame.blackName = pgGame.blackName
    if (pgGame.whitePlayer) initialGame.whitePlayer = pgGame.whitePlayer
    if (pgGame.blackPlayer) initialGame.blackPlayer = pgGame.blackPlayer
  }

  const owner =
    initialGame.hostColor === 'white' ? initialGame.whitePlayer : initialGame.blackPlayer
  const guest = (await cookies()).get(roomId)?.value
  const sessions = initialGame.signaling as Record<string, string> | undefined
  const isHost = owner
    ? owner === user?.id
    : sessions?.hostGuest
      ? guest === sessions.hostGuest
      : host === 'true'
  const challenger = initialGame.hostColor === 'white' ? initialGame.blackPlayer : initialGame.whitePlayer
  if (roomId.startsWith('spar-') && !isHost &&
    (challenger ? challenger !== user?.id : sessions?.challengerGuest && sessions.challengerGuest !== guest)
  ) notFound()
  if (
    roomId.startsWith('event-') &&
    (!user || ![initialGame.whitePlayer, initialGame.blackPlayer].includes(user.id))
  )
    notFound()
  const event =
    roomId.startsWith('event-') && sessions?.event
      ? await payload.findByID({
          collection: 'tournaments',
          id: sessions.event,
          depth: 0,
          overrideAccess: false,
          select: { name: true, slug: true },
          disableErrors: true,
        })
      : null
  delete initialGame.signaling
  return (
    <main className="min-h-screen bg-background pt-20 pb-16">
      <div className="container mx-auto px-4 max-w-6xl">
        <OnlineGameClient
          initialGame={initialGame}
          tournament={event ? { name: event.name, href: '/tournaments/' + event.slug } : undefined}
          isHost={isHost}
          user={user && { name: user.name }}
        />
      </div>
    </main>
  )
}
