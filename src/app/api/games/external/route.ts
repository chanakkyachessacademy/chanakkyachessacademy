import { getPayload } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { publicChessUsername } from '@/lib/chess/external-games'
import { ProviderError, recentGames } from '@/lib/chess/external-game-provider'
import { archiveExternalGames, getExternalArchive, profileKey } from '@/lib/chess/external-game-archive'
import { checkRateLimit } from '@/lib/rate-limit'

export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: 'Sign in to review external games.' }, { status: 401 })

  const url = new URL(request.url)
  const provider = url.searchParams.get('provider')
  const username = publicChessUsername(url.searchParams.get('username') ?? '')
  if ((provider !== 'lichess' && provider !== 'chess-com') || !username) {
    return Response.json({ error: 'Choose a provider and enter a valid public username.' }, { status: 400 })
  }
  if (!checkRateLimit(`external-games:${user.id}`, { maxRequests: 12, windowMs: 60_000 }).success) {
    return Response.json({ error: 'Too many requests. Try again in a minute.' }, { status: 429 })
  }

  const payload = await getPayload({ config })
  const saved = user.chessProfiles?.[profileKey[provider]] === username
  if (url.searchParams.get('history') === '1') {
    const archive = saved ? await getExternalArchive(payload, user, provider) : null
    return Response.json(archive ?? { games: [] }, { headers: { 'Cache-Control': 'private, no-store' } })
  }
  try {
    const games = await recentGames(provider, username)
    if (saved) await archiveExternalGames(payload, user.id, provider, username, games)
    return Response.json({ games }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    if (error instanceof ProviderError) return Response.json({ error: error.message }, { status: error.status })
    return Response.json({ error: 'Could not load games from the provider. Try again shortly.' }, { status: 502 })
  }
}
