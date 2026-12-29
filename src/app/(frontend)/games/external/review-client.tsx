'use client'

import { useState } from 'react'
import GameViewer from '@/components/chess/game-viewer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { ExternalGame, GameProvider } from '@/lib/chess/external-games'

export function ExternalGameReview({ profiles, saveProfile }: {
  profiles: Record<GameProvider, string>
  saveProfile: (provider: GameProvider, username: string) => Promise<{ error?: string; username?: string | null }>
}) {
  const [initial] = useState(() => {
    const provider = profiles['chess-com'] || !profiles.lichess ? 'chess-com' : 'lichess'
    return { provider: provider as GameProvider, username: profiles[provider] }
  })
  const [savedProfiles, setSavedProfiles] = useState(profiles)
  const [provider, setProvider] = useState<GameProvider>(initial.provider)
  const [username, setUsername] = useState(initial.username)
  const [games, setGames] = useState<ExternalGame[]>([])
  const [selected, setSelected] = useState<ExternalGame>()
  const [status, setStatus] = useState('')
  const [pending, setPending] = useState(false)
  const [saving, setSaving] = useState(false)
  const [profileStatus, setProfileStatus] = useState('')

  async function load(provider: GameProvider, username: string, history = false) {
    try {
      const query = new URLSearchParams({ provider, username })
      if (history) query.set('history', '1')
      const response = await fetch(`/api/games/external?${query}`)
      const data: { error?: string; games?: ExternalGame[] } = await response.json()
      if (!response.ok || !data.games) throw new Error(data.error || 'Could not load games.')
      setGames(data.games)
      setStatus(data.games.length ? `Loaded ${data.games.length} ${history ? 'saved' : 'completed'} games.`
        : history ? 'No games have been saved yet.' : 'No completed standard games found.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not load games.')
    } finally {
      setPending(false)
    }
  }

  async function remember(value: string) {
    setSaving(true)
    try {
      const result = await saveProfile(provider, value)
      if (result.error) throw new Error(result.error)
      const normalized = result.username ?? ''
      setSavedProfiles((previous) => ({ ...previous, [provider]: normalized }))
      setUsername(normalized)
      setProfileStatus(normalized ? 'Profile saved.' : 'Saved profile removed.')
    } catch (error) {
      setProfileStatus(error instanceof Error ? error.message : 'Could not save profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <form className="flex flex-wrap items-end gap-4 rounded-xl border bg-card p-5" onSubmit={(event) => {
        event.preventDefault()
        setPending(true)
        setSelected(undefined)
        setGames([])
        setStatus('Loading games…')
        void load(provider, username)
      }}>
        <label className="space-y-2 text-sm font-semibold">
          <span>Provider</span>
          <select value={provider} disabled={pending || saving}
            onChange={(event) => {
              const next = event.target.value === 'lichess' ? 'lichess' : 'chess-com'
              setProvider(next)
              setUsername(savedProfiles[next])
              setGames([])
              setSelected(undefined)
              setStatus('')
              setProfileStatus('')
            }}
            className="block h-10 rounded-lg border bg-background px-3">
            <option value="chess-com">Chess.com</option>
            <option value="lichess">Lichess</option>
          </select>
        </label>
        <label className="min-w-40 flex-1 space-y-2 text-sm font-semibold">
          <span>Public username</span>
          <Input value={username} onChange={(event) => setUsername(event.target.value)} required maxLength={30} disabled={pending || saving} />
        </label>
        <Button type="submit" disabled={pending || saving}>Load games</Button>
        <Button type="button" variant="outline" disabled={pending || saving || !username.trim()} onClick={() => remember(username)}>
          Save profile
        </Button>
        {savedProfiles[provider] && (
          <>
            <Button type="button" variant="outline" disabled={pending || saving} onClick={() => {
              setPending(true)
              setSelected(undefined)
              setGames([])
              setStatus('Loading saved games…')
              void load(provider, savedProfiles[provider], true)
            }}>Saved game history</Button>
            <Button type="button" variant="ghost" disabled={pending || saving} onClick={() => remember('')}>Remove saved profile</Button>
          </>
        )}
      </form>
      {profileStatus && <p role="status" className="text-sm text-muted-foreground">{profileStatus}</p>}
      {status && <p role="status" className="text-sm text-muted-foreground">{status}</p>}
      {games.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((game) => (
            <li key={game.id}>
              <button type="button" aria-pressed={selected?.id === game.id} onClick={() => setSelected(game)}
                className="w-full rounded-lg border bg-card p-3 text-left hover:border-primary aria-pressed:border-primary">
                <span className="block font-semibold">{game.title}</span>
                <span className="text-sm text-muted-foreground">{game.result} · {game.totalMoves} moves</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {selected && <GameViewer key={selected.id} game={selected} />}
    </>
  )
}
