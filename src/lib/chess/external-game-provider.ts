import { parseExternalGames, publicChessUsername, type GameProvider } from './external-games'

export class ProviderError extends Error {
  constructor(message: string, public status: number) {
    super(message)
  }
}

export async function fetchProvider(url: string, accept: string, maxBytes = 3 * 1024 * 1024) {
  const response = await fetch(url, {
    headers: { Accept: accept, 'User-Agent': 'ChessAcademy/1.0 (student activity)' },
    redirect: 'error',
    signal: AbortSignal.timeout(8_000),
    cache: 'no-store',
  })

  if (response.status === 404) throw new ProviderError('That public username was not found.', 404)
  if (response.status === 429) throw new ProviderError('The game provider is busy. Try again in a minute.', 429)
  if (!response.ok || !response.body) throw new ProviderError('The game provider is unavailable.', 502)
  if (Number(response.headers.get('content-length')) > maxBytes) {
    throw new ProviderError('The provider returned too many games to review at once.', 502)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let raw = ''
  let count = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return raw + decoder.decode()
      count += value.byteLength
      if (count > maxBytes) {
        await reader.cancel()
        throw new ProviderError('The provider returned too many games to review at once.', 502)
      }
      raw += decoder.decode(value, { stream: true })
    }
  } finally {
    reader.releaseLock()
  }
}

export async function recentGames(provider: GameProvider, username: string) {
  if (publicChessUsername(username) !== username) throw new ProviderError('Invalid public username.', 400)
  if (provider === 'lichess') {
    const pgn = await fetchProvider(
      `https://lichess.org/api/games/user/${username}?max=20&ongoing=false&finished=true&clocks=false&perfType=bullet,blitz,rapid,classical,ultraBullet,correspondence`,
      'application/x-chess-pgn',
    )
    return parseExternalGames(pgn)
  }

  const base = `https://api.chess.com/pub/player/${username}/games`
  const archive = JSON.parse(await fetchProvider(`${base}/archives`, 'application/json'))
  const months = Array.isArray(archive.archives) ? archive.archives as unknown[] : []
  const latest = months.at(-1)
  if (typeof latest !== 'string') return []
  const month = latest.slice(base.length)
  if (!latest.startsWith(base) || !/^\/\d{4}\/(0[1-9]|1[0-2])$/.test(month)) return []

  const pgn = await fetchProvider(`${base}${month}/pgn`, 'application/x-chess-pgn')
  return parseExternalGames(pgn, true)
}


