import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import React from 'react'
import Link from 'next/link'
import type { Metadata } from 'next'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { GamesExplorerClient } from '@/components/chess/games-explorer-client'
import { Sparkles } from 'lucide-react'
import { seedGamesAndTournaments } from '@/utilities/seedGamesData'
import { academyConfig } from '@/config/academy.config'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: `Chess Games Archive | ${academyConfig.name}`,
  description:
    `Study tournament games and review academy student games analyzed by ${academyConfig.coach.name}.`,
}

export default async function GamesPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login?redirect=/games')
  const payload = await getPayload({ config: configPromise })

  const gameListSelect = {
    title: true,
    gameType: true,
    result: true,
    datePlayed: true,
    round: true,
    eco: true,
    openingName: true,
    totalMoves: true,
    isFeatured: true,
    tournament: true,
    white: true,
    black: true,
    keyThemes: true,
  } as const

  let { docs: games } = await payload.find({
    user,
    overrideAccess: false,
    collection: 'games',
    sort: '-createdAt',
    limit: 100,
    depth: 1,
    select: gameListSelect,
  })

  if (process.env.NODE_ENV === 'development' && games.length === 0) {
    try {
      await seedGamesAndTournaments()
      const refetched = await payload.find({
        user,
        overrideAccess: false,
        collection: 'games',
        sort: '-createdAt',
        limit: 100,
        depth: 1,
        select: gameListSelect,
      })
      games = refetched.docs
    } catch (e) {
      console.error('Auto seed error:', e)
    }
  }

  const formattedGames = games.map((g: any) => ({
    id: g.id,
    title: g.title,
    gameType: g.gameType || 'popular_tournament',
    result: g.result || '*',
    datePlayed: g.datePlayed || null,
    round: g.round || null,
    eco: g.eco || null,
    openingName: g.openingName || null,
    totalMoves: g.totalMoves || null,
    isFeatured: g.isFeatured || false,
    tournament: typeof g.tournament === 'object' && g.tournament !== null
      ? {
          id: g.tournament.id,
          name: g.tournament.name,
          slug: g.tournament.slug,
        }
      : null,
    white: g.white
      ? {
          name: g.white.name,
          fideTitle: g.white.fideTitle,
          rating: g.white.rating,
        }
      : null,
    black: g.black
      ? {
          name: g.black.name,
          fideTitle: g.black.fideTitle,
          rating: g.black.rating,
        }
      : null,
    keyThemes: g.keyThemes || [],
  }))

  return (
    <main className="min-h-screen bg-background text-foreground pt-24 pb-20">
      <div className="container max-w-7xl mx-auto px-4">
        <div className="mb-6 text-center">
          <Link href="/games/external" className="inline-flex rounded-lg border bg-card px-4 py-2 text-sm font-semibold text-primary hover:bg-muted">
            Review Chess.com or Lichess games
          </Link>
        </div>
        {/* Header Hero */}
        <div className="flex flex-col items-center text-center mb-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Interactive Game Study Hub</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">
            Tournament & Student Games
          </h1>

          <p className="text-muted-foreground max-w-2xl text-sm md:text-base leading-relaxed">
            Replay and analyze games from prestigious world events alongside games played by our
            academy students, enriched with tactical breakdowns and insights by {academyConfig.coach.name}.
          </p>
        </div>

        {/* Client Interactive Explorer */}
        <GamesExplorerClient games={formattedGames} />
      </div>
    </main>
  )
}
