import {PracticeHistory} from '@/components/PracticeHistory'
import Link from 'next/link'
import { revalidatePath } from 'next/cache'
import { readActivity } from '@/lib/chess/activity-store'
import { academyDay, summarizeActivity } from '@/lib/chess/game-activity'
import { getCurrentUser } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@payload-config'
import { publicChessUsername, type GameProvider } from '@/lib/chess/external-games'
import { ExternalGameReview } from './review-client'
import { profileKey, queueExternalArchive } from '@/lib/chess/external-game-archive'

export const metadata = { title: 'Review Chess.com and Lichess Games' }

async function saveProfile(provider: GameProvider, username: string) {
  'use server'

  const user = await getCurrentUser()
  if (!user) return { error: 'Sign in again to save a profile.' }
  if (provider !== 'chess-com' && provider !== 'lichess' || typeof username !== 'string') {
    return { error: 'Choose a provider and enter a public username.' }
  }
  const normalized = publicChessUsername(username)
  if (username && !normalized) return { error: 'Enter a valid public username.' }
  const payload = await getPayload({ config })
  const key = profileKey[provider]
  await payload.update({
    collection: 'users',
    id: user.id, user, overrideAccess: false, depth: 0,
    data: { chessProfiles: { [key]: normalized } },
  })
  await queueExternalArchive(payload, user.id, provider, normalized)
  revalidatePath('/games/external')
  return { username: normalized }
}

export default async function ExternalGamesPage() {
  const user = await getCurrentUser()
  const accounts = user ? (await readActivity(await getPayload({ config }), [user]))[0] : []
  const now = Date.now()
  const stats = summarizeActivity(accounts.flatMap(p => p.activity ? [p.activity] : []), now)
  const current = accounts.length && accounts.every(p => !p.failed && p.activity && academyDay(p.activity.checked) === academyDay(now))
  return (
    <main className="min-h-screen bg-background px-4 pb-20 pt-24">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="space-y-2">
          <Link href="/games" className="text-sm font-medium text-primary hover:underline">Games archive</Link>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Review external games</h1>
          <p className="text-muted-foreground">Replay completed public games from Chess.com or Lichess with Stockfish.</p>
        </header>
        {user && <section className="space-y-1 rounded-xl border bg-card p-4 text-sm">
          <h2 className="font-bold">Daily playing streak</h2>
          {current ? <p>{stats.games[0]} games today · {stats.streak} days running · Best {stats.best} days in up to 90 tracked days</p>
            : accounts.length ? <p>Waiting for updated game counts. Profiles sync daily.</p> : null}
          <p className="text-muted-foreground">Save a public profile to share activity with your assigned coaches. Complete one standard game on either site each day (India time). Counts update daily.</p>
        </section>}
        {user && <PracticeHistory />}
        {user ? <ExternalGameReview
          profiles={{ 'chess-com': user.chessProfiles?.chessCom ?? '', lichess: user.chessProfiles?.lichess ?? '' }}
          saveProfile={saveProfile} /> : (
          <Link href="/login?redirect=/games/external" className="inline-flex rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground">
            Sign in to review games
          </Link>
        )}
      </div>
    </main>
  )
}
