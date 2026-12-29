import React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import GameViewer from '@/components/chess/game-viewer'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { academyConfig } from '@/config/academy.config'

export const revalidate = 3600

export async function generateStaticParams() {
  const payload = await getPayload({ config: configPromise })
  const games = await payload.find({
    collection: 'games',
    limit: 100,
    overrideAccess: false,
    pagination: false,
    depth: 0,
    select: {
      title: true,
    },
  })

  return games.docs.map(({ id }) => ({ id: String(id) }))
}

interface GameDetailPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: GameDetailPageProps): Promise<Metadata> {
  const { id } = await params
  const payload = await getPayload({ config: configPromise })

  try {
    const game = await payload.findByID({
      collection: 'games',
      id,
      depth: 1,
    })

    if (!game) return { title: 'Game Not Found' }

    return {
      title: `${game.title} | ${academyConfig.name}`,
      description: `Interactive chess study and analysis of ${game.title}. ECO: ${game.eco || 'N/A'}, Result: ${game.result}`,
    }
  } catch {
    return { title: 'Chess Game Study' }
  }
}

export default async function GameDetailPage({ params }: GameDetailPageProps) {
  const { id } = await params
  const payload = await getPayload({ config: configPromise })

  let game: any = null
  try {
    game = await payload.findByID({
      collection: 'games',
      id,
      depth: 1,
      overrideAccess: false,
    })
  } catch {
    notFound()
  }

  if (!game) {
    notFound()
  }

  const formattedGame = {
    id: game.id,
    title: game.title,
    gameType: game.gameType,
    tournament: typeof game.tournament === 'object' && game.tournament !== null
      ? {
          id: game.tournament.id,
          name: game.tournament.name,
          slug: game.tournament.slug,
        }
      : null,
    round: game.round,
    datePlayed: game.datePlayed,
    result: game.result,
    eco: game.eco,
    openingName: game.openingName,
    pgn: game.pgn,
    initialFen: game.initialFen,
    totalMoves: game.totalMoves,
    white: { ...game.white, student: undefined },
    black: { ...game.black, student: undefined },
    keyThemes: game.keyThemes,
    coachSummary: game.coachSummary,
    relatedVideo: game.relatedVideo,
  }

  return (
    <main className="min-h-screen bg-background text-foreground pt-24 pb-20">
      <div className="container max-w-7xl mx-auto px-4 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link href={`/dashboard/request-review?game=${game.id}`} className="ml-auto order-last rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground">
            Request coach review
          </Link>
          <Link
            href="/games"
            className="flex items-center gap-1 hover:text-foreground transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to All Games</span>
          </Link>

          {formattedGame.tournament?.name && (
            <>
              <span>/</span>
              <Link
                href={`/tournaments/${formattedGame.tournament.slug}`}
                className="hover:text-foreground transition-colors"
              >
                {formattedGame.tournament.name}
              </Link>
            </>
          )}
        </div>

        {/* Interactive Game Player */}
        <GameViewer game={formattedGame} />
      </div>
    </main>
  )
}
