'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Swords,
  Clock,
  Sparkles,
  ArrowRight,
  Zap,
  ShieldCheck,
  Share2,
  Users,
  Flame,
  Loader2,
  History,
  Copy,
  Trophy,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { getPlayedGamesHistoryLocally, PlayedGameRecord } from '@/lib/db'

interface PlayLobbyClientProps {
  user: { name?: string | null } | null
  history: PlayedGameRecord[]
}

interface TimeControlOption {
  id: string
  label: string
  category: 'Bullet' | 'Blitz' | 'Rapid' | 'Casual'
  description: string
  popular?: boolean
}

const TIME_CONTROLS: TimeControlOption[] = [
  { id: '10+0', label: '10 min', category: 'Rapid', description: 'Standard rapid match', popular: true },
  { id: '5+3', label: '5 | 3', category: 'Blitz', description: '5 min + 3 sec increment', popular: true },
  { id: '3+2', label: '3 | 2', category: 'Blitz', description: '3 min + 2 sec increment' },
  { id: '15+10', label: '15 | 10', category: 'Rapid', description: '15 min + 10 sec increment' },
  { id: '30+0', label: '30 min', category: 'Rapid', description: 'Long classical sparring' },
  { id: 'casual', label: 'Casual', category: 'Casual', description: 'No clock • Pure analysis' },
]

export function PlayLobbyClient({ user, history }: PlayLobbyClientProps) {
  const router = useRouter()

  const [selectedTimeControl, setSelectedTimeControl] = useState('10+0')
  const [selectedColor, setSelectedColor] = useState<'random' | 'white' | 'black'>('random')
  const [playerName, setPlayerName] = useState(
    user?.name || 'Academy Player'
  )
  const [isCreating, setIsCreating] = useState(false)
  const [guestMatches, setGuestMatches] = useState<PlayedGameRecord[]>([])
  const recentMatches = user ? history : guestMatches

  useEffect(() => {
    if (user) return
    getPlayedGamesHistoryLocally()
      .then((matches) => setGuestMatches(matches.filter(m => m.guest).slice(0, 5)))
      .catch(() => { })
  }, [user])

  const handleCreateGame = async () => {
    try {
      setIsCreating(true)

      const res = await fetch('/api/play/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          timeControl: selectedTimeControl,
          hostColor: selectedColor,
          hostName: playerName,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.roomId) {
        throw new Error(data.error || 'Failed to create room')
      }

      toast.success('Match created! Redirecting to game room...')
      router.push(`/play/${data.roomId}?host=true`)
    } catch (err: any) {
      console.error('Game creation error:', err)
      toast.error(err.message || 'Could not create game room')
      setIsCreating(false)
    }
  }

  return (
    <div className="space-y-10">
      {/* Hero Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
          <Zap className="w-3.5 h-3.5" />
          <span>Live 1-on-1 Chess Match</span>
        </div>
        <h1 className="text-3xl md:text-5xl font-extrabold text-foreground tracking-tight">
          Play Chess with a Friend
        </h1>
        <p className="text-muted-foreground text-sm md:text-base max-w-xl mx-auto leading-relaxed">
          Create a room, share the link via WhatsApp or copy-paste, and enjoy real-time move synchronization.
        </p>
      </div>

      <div className="max-w-2xl mx-auto space-y-6">
        {/* Step 1: Time Control */}
        <Card className="rounded-2xl border-border shadow-xs overflow-hidden">
          <div className="p-4 bg-muted/30 border-b border-border/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold text-foreground">1. Choose Time Control</h2>
            </div>
            <span className="text-xs font-mono text-primary font-semibold">
              Selected: {selectedTimeControl}
            </span>
          </div>

          <CardContent className="p-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {TIME_CONTROLS.map((tc) => {
                const isSelected = selectedTimeControl === tc.id
                return (
                  <button
                    key={tc.id}
                    type="button"
                    onClick={() => setSelectedTimeControl(tc.id)}
                    className={`relative p-3.5 rounded-xl border-2 text-left transition-all ${isSelected
                      ? 'border-primary bg-primary/10 text-foreground shadow-xs ring-1 ring-primary/40'
                      : 'border-border/80 bg-background hover:bg-muted/40 text-foreground'
                      }`}
                  >
                    {tc.popular && (
                      <span className="absolute -top-2 right-2 bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase shadow-xs">
                        Popular
                      </span>
                    )}
                    <div className="font-extrabold text-sm font-mono">{tc.label}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{tc.description}</div>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Step 2: Choose Color */}
        <Card className="rounded-2xl border-border shadow-xs overflow-hidden">
          <div className="p-4 bg-muted/30 border-b border-border/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold text-foreground">2. Select Your Color</h2>
            </div>
          </div>

          <CardContent className="p-5">
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setSelectedColor('white')}
                className={`py-3 px-4 rounded-xl border-2 text-center transition-all ${selectedColor === 'white'
                  ? 'border-primary bg-primary/10 font-bold ring-1 ring-primary/40'
                  : 'border-border/80 bg-background hover:bg-muted/40'
                  }`}
              >
                <div className="text-2xl mb-1">⚪</div>
                <div className="text-xs font-semibold text-foreground">White</div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedColor('random')}
                className={`py-3 px-4 rounded-xl border-2 text-center transition-all ${selectedColor === 'random'
                  ? 'border-primary bg-primary/10 font-bold ring-1 ring-primary/40'
                  : 'border-border/80 bg-background hover:bg-muted/40'
                  }`}
              >
                <div className="text-2xl mb-1">🎲</div>
                <div className="text-xs font-semibold text-foreground">Random</div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedColor('black')}
                className={`py-3 px-4 rounded-xl border-2 text-center transition-all ${selectedColor === 'black'
                  ? 'border-primary bg-primary/10 font-bold ring-1 ring-primary/40'
                  : 'border-border/80 bg-background hover:bg-muted/40'
                  }`}
              >
                <div className="text-2xl mb-1">⚫</div>
                <div className="text-xs font-semibold text-foreground">Black</div>
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Step 3: Your Name & Action */}
        <Card className="rounded-2xl border-border shadow-xs overflow-hidden">
          <div className="p-4 bg-muted/30 border-b border-border/60">
            <h2 className="text-sm font-bold text-foreground">3. Your Player Name</h2>
          </div>

          <CardContent className="p-5 space-y-4">
            <div>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Enter your name or handle"
                className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground"
              />
            </div>

            <Button
              size="lg"
              onClick={handleCreateGame}
              disabled={isCreating}
              className="w-full rounded-xl text-base font-bold shadow-md gap-2 h-14"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating Game Link…
                </>
              ) : (
                <>
                  Create Game Link ⚡
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </Button>

            <div className="flex items-center justify-center gap-6 text-xs text-muted-foreground pt-1">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" /> Private Match
              </span>
              <span className="flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-primary" /> Real-time Move Sync
              </span>
              <span className="flex items-center gap-1.5">
                <Share2 className="w-4 h-4 text-blue-500" /> Share via WhatsApp
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Local Match History */}
        {recentMatches.length > 0 && (
          <Card className="rounded-2xl border-border bg-card/60 overflow-hidden">
            <div className="p-4 bg-muted/30 border-b border-border/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold text-foreground">Recent Match History</h3>
              </div>
              <Badge variant="outline" className="text-[10px] font-mono">
                {user ? 'My account' : 'This device'}
              </Badge>
            </div>
            <CardContent className="p-4 space-y-2.5">
              {recentMatches.map((m) => (
                <div
                  key={m.roomId}
                  className="flex items-center justify-between p-3 rounded-xl border border-border/80 bg-background/50 hover:bg-muted/30 transition-colors text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-muted">
                      {m.result}
                    </span>
                    <div className="truncate">
                      <span className="font-semibold text-foreground">
                        vs {m.opponentName || 'Opponent'}
                      </span>
                      <span className="text-muted-foreground text-[11px] block">
                        {m.timeControl || 'Casual'} • {new Date(m.datePlayed).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {m.pgn && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(m.pgn)
                            toast.success('PGN copied to clipboard!')
                          } catch {
                            toast.error('Allow clipboard access to copy the moves.')
                          }
                        }}
                        className="h-7 px-2 text-[11px] gap-1"
                      >
                        <Copy className="w-3 h-3" /> PGN
                      </Button>
                    )}
                    <Link
                      href={`/play/${m.roomId}`}
                      className="px-2.5 py-1 rounded-md bg-secondary hover:bg-secondary/80 text-secondary-foreground font-semibold text-[11px] transition-colors"
                    >
                      Reopen
                    </Link>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
