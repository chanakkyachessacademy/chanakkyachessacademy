import Link from 'next/link'
import { ComputerGame } from './computer-game'
import { getCurrentUser } from '@/lib/auth'
import { maiaPaths } from '@/lib/chess/maia'

export const metadata = {
  title: 'Play Chess Against Stockfish',
  description: 'Practice against Stockfish at 20 difficulty levels and review your game.',
}

export default async function ComputerPlayPage() {
  const canPlayMaia = Boolean(maiaPaths() && await getCurrentUser())
  return (
    <main className="min-h-screen bg-background px-4 pb-20 pt-24">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="space-y-2">
          <Link href="/play" className="text-sm font-medium text-primary hover:underline">
            Play with a friend
          </Link>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Play against Stockfish</h1>
        </header>
        <ComputerGame canPlayMaia={canPlayMaia} />
      </div>
    </main>
  )
}
