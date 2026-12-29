'use client'

import React, { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Search, Trophy, User, Swords, BookOpen, Star } from 'lucide-react'
import { toast } from 'sonner'
import {
  cacheGamesLocally,
  toggleFavoriteGameLocally,
  getFavoriteGamesLocally,
  getCachedGamesLocally,
} from '@/lib/db'

export interface GameItem {
  id: string | number
  title: string
  gameType: string
  result: string
  datePlayed?: string | null
  round?: string | null
  eco?: string | null
  openingName?: string | null
  totalMoves?: number | null
  isFeatured?: boolean | null
  tournament?: {
    id?: string | number
    name?: string
    slug?: string
  } | null
  white?: {
    name?: string | null
    fideTitle?: string | null
    rating?: number | null
  } | null
  black?: {
    name?: string | null
    fideTitle?: string | null
    rating?: number | null
  } | null
  keyThemes?: string[] | null
}

export function GamesExplorerClient({ games }: { games: GameItem[] }) {
  const [activeTab, setActiveTab] = useState<'all' | 'popular' | 'students' | 'masterclasses' | 'favorites'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [resultFilter, setResultFilter] = useState<'all' | '1-0' | '0-1' | '1/2-1/2'>('all')
  const [favorites, setFavorites] = useState<Set<string>>(new Set())

  const [offlineGames, setOfflineGames] = useState<GameItem[]>([])
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    const read = () => {
      setOffline(!navigator.onLine)
      if (!navigator.onLine) void getCachedGamesLocally().then(games => setOfflineGames(games.filter(game => game.gameType === 'popular_tournament'))).catch(() => {})
    }
    read()
    window.addEventListener('offline', read)
    window.addEventListener('online', read)
    return () => { window.removeEventListener('offline', read); window.removeEventListener('online', read) }
  }, [])
  const shownGames = offline && offlineGames.length ? offlineGames : games

  // Cache games into Dexie IndexedDB and load saved favorites on mount
  useEffect(() => {
    cacheGamesLocally(games.filter(game => game.gameType === 'popular_tournament')).catch(() => { })
    getFavoriteGamesLocally().then((favs) => {
      setFavorites(new Set(favs.map((f) => String(f.id))))
    }).catch(() => { })
  }, [games])

  const handleToggleFavorite = async (e: React.MouseEvent, game: GameItem) => {
    e.preventDefault()
    e.stopPropagation()
    const isNowFav = await toggleFavoriteGameLocally(game)
    setFavorites((prev) => {
      const next = new Set(prev)
      if (isNowFav) {
        next.add(String(game.id))
        toast.success(`Saved "${game.title}" to offline favorites!`)
      } else {
        next.delete(String(game.id))
        toast.info(`Removed "${game.title}" from favorites.`)
      }
      return next
    })
  }

  const filteredGames = useMemo(() => {
    return shownGames.filter((g) => {
      // Favorites filter
      if (activeTab === 'favorites' && !favorites.has(String(g.id))) return false

      // Tab filter
      if (activeTab === 'popular' && g.gameType !== 'popular_tournament') return false
      if (activeTab === 'students' && g.gameType !== 'student_game') return false
      if (activeTab === 'masterclasses' && g.gameType !== 'coaching_exercise') return false

      // Result filter
      if (resultFilter !== 'all' && g.result !== resultFilter) return false

      // Search query (player name, tournament name, opening, eco)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase()
        const matchTitle = g.title?.toLowerCase().includes(query)
        const matchWhite = g.white?.name?.toLowerCase().includes(query)
        const matchBlack = g.black?.name?.toLowerCase().includes(query)
        const matchTourney = g.tournament?.name?.toLowerCase().includes(query)
        const matchOpening = g.openingName?.toLowerCase().includes(query)
        const matchEco = g.eco?.toLowerCase().includes(query)

        if (!matchTitle && !matchWhite && !matchBlack && !matchTourney && !matchOpening && !matchEco) {
          return false
        }
      }

      return true
    })
  }, [shownGames, activeTab, resultFilter, searchQuery, favorites])

  return (
    <div className="space-y-8">
      {offline && <p role="status" className="text-sm text-muted-foreground">Offline. Showing previously loaded games.</p>}
      {/* Search and Filter Controls */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between bg-card p-4 rounded-xl border border-border">
        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          <Button
            variant={activeTab === 'all' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('all')}
            className="text-xs h-8"
          >
            All Games ({games.length})
          </Button>
          <Button
            variant={activeTab === 'popular' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('popular')}
            className="text-xs h-8"
          >
            <Trophy className="w-3.5 h-3.5 mr-1 text-primary" />
            Popular Tournaments
          </Button>
          <Button
            variant={activeTab === 'students' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('students')}
            className="text-xs h-8"
          >
            <User className="w-3.5 h-3.5 mr-1 text-blue-500" />
            Student Games
          </Button>
          <Button
            variant={activeTab === 'masterclasses' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('masterclasses')}
            className="text-xs h-8"
          >
            <BookOpen className="w-3.5 h-3.5 mr-1 text-emerald-500" />
            Masterclasses
          </Button>
          <Button
            variant={activeTab === 'favorites' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('favorites')}
            className="text-xs h-8"
          >
            <Star className="w-3.5 h-3.5 mr-1 text-amber-400 fill-amber-400" />
            Saved ({favorites.size})
          </Button>
        </div>

        {/* Search input & Result Filter */}
        <div className="flex items-center gap-2">
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search player, opening, event..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant={resultFilter === 'all' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setResultFilter('all')}
              className="text-xs h-9 px-2.5"
            >
              All
            </Button>
            <Button
              variant={resultFilter === '1-0' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setResultFilter('1-0')}
              className="text-xs h-9 px-2 font-mono"
            >
              1-0
            </Button>
            <Button
              variant={resultFilter === '1/2-1/2' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setResultFilter('1/2-1/2')}
              className="text-xs h-9 px-2 font-mono"
            >
              ½-½
            </Button>
            <Button
              variant={resultFilter === '0-1' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setResultFilter('0-1')}
              className="text-xs h-9 px-2 font-mono"
            >
              0-1
            </Button>
          </div>
        </div>
      </div>

      {/* Games Grid */}
      {filteredGames.length === 0 ? (
        <div className="text-center py-16 bg-muted/20 border border-dashed rounded-xl">
          <Swords className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-40" />
          <h3 className="text-lg font-semibold text-foreground">No chess games found</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto mt-1">
            Try adjusting your search terms or category filter to discover more games.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredGames.map((game) => {
            const whiteTitle = game.white?.fideTitle && game.white.fideTitle !== 'None' ? `${game.white.fideTitle} ` : ''
            const blackTitle = game.black?.fideTitle && game.black.fideTitle !== 'None' ? `${game.black.fideTitle} ` : ''

            return (
              <Link key={game.id} href={`/games/${game.id}`} className="group block">
                <Card className="h-full border border-border hover:border-primary/50 transition-all duration-200 hover:shadow-md bg-card flex flex-col justify-between">
                  <CardContent className="p-5 space-y-4">
                    {/* Top Row: Event & Badges */}
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-muted-foreground truncate">
                        {game.tournament?.name ? (
                          <span className="flex items-center gap-1">
                            <Trophy className="w-3 h-3 text-amber-500 shrink-0" />
                            {game.tournament.name}
                            {game.round && ` • R${game.round}`}
                          </span>
                        ) : (
                          <span>Individual Match</span>
                        )}
                      </span>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {game.eco && (
                          <Badge variant="outline" className="font-mono text-[10px] py-0 px-1.5">
                            {game.eco}
                          </Badge>
                        )}
                        <Badge
                          variant="secondary"
                          className="font-mono text-xs font-semibold px-2"
                        >
                          {game.result}
                        </Badge>
                        <button
                          type="button"
                          onClick={(e) => handleToggleFavorite(e, game)}
                          title={favorites.has(String(game.id)) ? 'Remove from saved' : 'Save to favorites (Dexie)'}
                          className="p-1 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-amber-400"
                        >
                          <Star
                            className={`w-3.5 h-3.5 transition-transform active:scale-125 ${favorites.has(String(game.id))
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-muted-foreground/60'
                              }`}
                          />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-sm font-semibold leading-snug">{game.title}</h3>

                    {/* Players Matchup */}
                    <div className="space-y-2 py-1">
                      {/* White */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full border border-zinc-400 bg-zinc-100 shrink-0" />
                          <span className="text-sm font-semibold truncate group-hover:text-primary transition-colors">
                            {whiteTitle}{game.white?.name || 'White'}
                          </span>
                          {game.white?.rating && (
                            <span className="text-xs text-muted-foreground font-mono">
                              ({game.white.rating})
                            </span>
                          )}
                        </div>
                        {game.result === '1-0' && (
                          <span className="text-xs font-bold text-green-500 shrink-0">1</span>
                        )}
                        {game.result === '1/2-1/2' && (
                          <span className="text-xs font-bold text-muted-foreground shrink-0">½</span>
                        )}
                        {game.result === '0-1' && (
                          <span className="text-xs font-bold text-muted-foreground shrink-0">0</span>
                        )}
                      </div>

                      {/* Black */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full border border-zinc-600 bg-zinc-800 shrink-0" />
                          <span className="text-sm font-semibold truncate group-hover:text-primary transition-colors">
                            {blackTitle}{game.black?.name || 'Black'}
                          </span>
                          {game.black?.rating && (
                            <span className="text-xs text-muted-foreground font-mono">
                              ({game.black.rating})
                            </span>
                          )}
                        </div>
                        {game.result === '0-1' && (
                          <span className="text-xs font-bold text-green-500 shrink-0">1</span>
                        )}
                        {game.result === '1/2-1/2' && (
                          <span className="text-xs font-bold text-muted-foreground shrink-0">½</span>
                        )}
                        {game.result === '1-0' && (
                          <span className="text-xs font-bold text-muted-foreground shrink-0">0</span>
                        )}
                      </div>
                    </div>

                    {/* Opening & Moves Count */}
                    <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                      <span className="truncate max-w-[200px]">
                        {game.openingName || 'Standard Opening'}
                      </span>
                      {game.totalMoves && <span>{game.totalMoves} moves</span>}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
