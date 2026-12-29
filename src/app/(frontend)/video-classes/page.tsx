"use client"

import { useEffect, useState } from "react"
import { VideoCard } from "@/components/video-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, Filter, Crown, LogIn, BookOpen, Clock, Zap, ChevronLeft, ChevronRight } from "lucide-react"
import Link from "next/link"
import { Skeleton } from "@/components/ui/skeleton"
import { VideoCardSkeleton } from "@/components/ui/chess-skeletons"
import { cn } from "@/lib/utils"

interface VideoClass {
    id: string
    title: string
    coach?: string
    description: string
    youtubeUrl: string
    previewYoutubeUrl?: string
    isPremium: boolean
    duration?: number
    difficulty: 'beginner' | 'intermediate' | 'advanced'
    category: string
    thumbnail?: any
    canAccess: boolean
    canAccessFull: boolean
    hasPreview: boolean
    requiresAuth: boolean
    requiresPremium: boolean
}

interface User {
    id: string
    email: string
    name: string
    role: string
    plan?: string
    isPremium?: boolean
}

export default function VideoClassesPage() {
    const [videoClasses, setVideoClasses] = useState<VideoClass[]>([])
    const [filteredVideos, setFilteredVideos] = useState<VideoClass[]>([])
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedCategory, setSelectedCategory] = useState<string>("all")
    const [selectedDifficulty, setSelectedDifficulty] = useState<string>("all")
    const [currentPage, setCurrentPage] = useState<number>(1)
    const VIDEOS_PER_PAGE = 9

    const [filterReady, setFilterReady] = useState(false)
    useEffect(() => {
        const restore = () => {
            const query = new URLSearchParams(window.location.search)
            setSearchQuery(query.get('q') || '')
            setSelectedCategory(query.get('category') || 'all')
            setSelectedDifficulty(query.get('difficulty') || 'all')
            setCurrentPage(Math.max(1, Number(query.get('page')) || 1))
            setFilterReady(true)
        }
        restore()
        window.addEventListener('popstate', restore)
        return () => window.removeEventListener('popstate', restore)
    }, [])

    useEffect(() => {
        if (!filterReady) return
        const current = new URL(window.location.href)
        for (const [key, value] of [['q', searchQuery], ['category', selectedCategory === 'all' ? '' : selectedCategory],
            ['difficulty', selectedDifficulty === 'all' ? '' : selectedDifficulty], ['page', currentPage === 1 ? '' : String(currentPage)]]) {
            if (value) current.searchParams.set(key, value)
            else current.searchParams.delete(key)
        }
        if (current.href !== window.location.href) window.history.replaceState(null, '', current)
    }, [filterReady, searchQuery, selectedCategory, selectedDifficulty, currentPage])

    useEffect(() => {
        fetchVideoClasses()
    }, [])

    useEffect(() => {
        filterVideos()
    }, [videoClasses, searchQuery, selectedCategory, selectedDifficulty])

    const fetchVideoClasses = async () => {
        try {
            const response = await fetch('/routes/video-classes')
            const data = await response.json()
            setVideoClasses(data.videoClasses || [])
            setUser(data.user)
        } catch (error) {
            console.error('Error fetching video classes:', error)
        } finally {
            setLoading(false)
        }
    }

    const filterVideos = () => {
        let filtered = [...videoClasses]

        // Search filter
        if (searchQuery) {
            filtered = filtered.filter(video =>
                video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                video.description.toLowerCase().includes(searchQuery.toLowerCase())
            )
        }

        // Category filter
        if (selectedCategory !== "all") {
            filtered = filtered.filter(video => video.category === selectedCategory)
        }

        // Difficulty filter
        if (selectedDifficulty !== "all") {
            filtered = filtered.filter(video => video.difficulty === selectedDifficulty)
        }

        setFilteredVideos(filtered)
    }

    const categories = [
        { value: "all", label: "All Categories", icon: BookOpen },
        { value: "opening", label: "Opening", icon: Zap },
        { value: "middlegame", label: "Middlegame", icon: Crown },
        { value: "endgame", label: "Endgame", icon: Clock },
        { value: "tactics", label: "Tactics", icon: Zap },
        { value: "strategy", label: "Strategy", icon: BookOpen },
        { value: "analysis", label: "Analysis", icon: Search },
    ]

    const featuredVideo = videoClasses.find(v => v.isPremium) || videoClasses[0]
    const totalPages = Math.ceil(filteredVideos.length / VIDEOS_PER_PAGE) || 1
    const startIndex = (currentPage - 1) * VIDEOS_PER_PAGE
    const paginatedVideos = filteredVideos.slice(startIndex, startIndex + VIDEOS_PER_PAGE)

    return (
        <div className="min-h-screen bg-background pb-20">
            {/* Hero / Header Section */}
            <div className="bg-muted/30 border-b">
                <div className="container mx-auto px-4 pb-12 pt-24">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                        <div className="max-w-2xl text-center md:text-left">
                            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 bg-gradient-to-r from-primary to-primary-foreground bg-clip-text">
                                Master Chess with Video Lessons
                            </h1>
                            <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
                                Comprehensive video library covering everything from basic rules to advanced grandmaster strategies.
                            </p>

                            <div className="flex flex-wrap gap-4 justify-center md:justify-start">
                                {loading ? (
                                    <>
                                        <Skeleton className="h-11 w-44 rounded-full" />
                                        <Skeleton className="h-11 w-44 rounded-full" />
                                    </>
                                ) : user?.isPremium ? (
                                    <>
                                        <Button asChild size="lg" className="rounded-full px-8 gap-2 shadow-lg hover:shadow-xl transition-all">
                                            <a href="#classes-grid">
                                                <BookOpen className="w-4 h-4" />
                                                Browse All Masterclasses
                                            </a>
                                        </Button>
                                        <Button asChild size="lg" variant="outline" className="rounded-full px-8 gap-2 border-primary/40 hover:bg-primary/10 transition-all">
                                            <Link href="/book-session">
                                                <Crown className="w-4 h-4 text-primary" />
                                                Book 1-on-1 Class
                                            </Link>
                                        </Button>
                                    </>
                                ) : user ? (
                                    <>
                                        <Button asChild size="lg" variant="outline" className="rounded-full px-8 gap-2 shadow-md hover:shadow-lg transition-all">
                                            <a href="#classes-grid">
                                                <BookOpen className="w-4 h-4 text-primary" />
                                                Browse Free Lessons
                                            </a>
                                        </Button>
                                        <Button asChild size="lg" className="rounded-full px-8 gap-2 bg-primary text-primary-foreground hover:bg-primary/90 border-0 shadow-lg hover:shadow-xl transition-all">
                                            <Link href="/plans">
                                                <Crown className="w-4 h-4" />
                                                Unlock Premium Access
                                            </Link>
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <Button asChild size="lg" className="rounded-full px-8 gap-2 shadow-lg hover:shadow-xl transition-all">
                                            <Link href="/login?redirect=/video-classes">
                                                <LogIn className="w-4 h-4" />
                                                Login to Access
                                            </Link>
                                        </Button>
                                        <Button asChild size="lg" variant="outline" className="rounded-full px-8 gap-2 border-primary/40 hover:bg-primary/10 transition-all">
                                            <a href="#classes-grid">
                                                <BookOpen className="w-4 h-4 text-primary" />
                                                Browse Lessons
                                            </a>
                                        </Button>
                                        <Button asChild size="lg" variant="ghost" className="rounded-full px-6 gap-2 text-primary hover:bg-primary/10 transition-all">
                                            <Link href="/plans">
                                                <Crown className="w-4 h-4" />
                                                View Plans
                                            </Link>
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Featured Video Teaser Card */}
                        {!loading && featuredVideo && (
                            <div className="hidden lg:block w-full max-w-sm transform hover:scale-105 transition-transform duration-300">
                                <VideoCard {...featuredVideo} thumbnailUrl={featuredVideo.thumbnail?.url} />
                            </div>
                        )}
                        {loading && (
                            <div className="hidden lg:block w-full max-w-sm">
                                <Skeleton className="w-full aspect-video rounded-xl mb-4" />
                                <Skeleton className="h-6 w-3/4 mb-2" />
                                <Skeleton className="h-4 w-1/2" />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div id="classes-grid" className="container mx-auto px-4 py-12 scroll-mt-20">
                {/* Search and Filter Bar */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                    {/* Category Tabs */}
                    <div className="flex flex-wrap gap-2">
                        {categories.map(cat => {
                            const Icon = cat.icon
                            return (
                                <button
                                    key={cat.value}
                                    onClick={() => { setSelectedCategory(cat.value); setCurrentPage(1) }}
                                    className={cn(
                                        "px-5 py-2.5 rounded-full text-sm font-semibold transition-all flex items-center gap-2 border",
                                        selectedCategory === cat.value
                                            ? "bg-primary text-primary-foreground border-primary shadow-lg ring-2 ring-primary/20"
                                            : "bg-muted/50 text-muted-foreground border-transparent hover:bg-muted hover:text-foreground"
                                    )}
                                >
                                    {cat.value !== 'all' && <Icon className="w-3 h-3" />}
                                    {cat.label}
                                </button>
                            )
                        })}
                    </div>

                    {/* Search and Difficulty */}
                    <div className="flex gap-4 w-full md:w-auto">
                        <div className="relative flex-1 md:w-80">
                            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                            <Input
                                aria-label="Search video lessons"
                                placeholder="What would you like to learn today?"
                                value={searchQuery}
                                onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1) }}
                                className="pl-12 rounded-full border-muted bg-muted/30 focus:bg-background h-12 transition-all"
                            />
                        </div>
                        <select
                            value={selectedDifficulty}
                            onChange={e => { setSelectedDifficulty(e.target.value); setCurrentPage(1) }}
                            className="px-6 py-2.5 rounded-full border border-muted bg-muted/30 text-sm font-semibold focus:ring-2 focus:ring-primary h-12 transition-all cursor-pointer"
                        >
                            <option value="all">All Levels</option>
                            <option value="beginner">Beginner</option>
                            <option value="intermediate">Intermediate</option>
                            <option value="advanced">Advanced</option>
                        </select>
                    </div>
                </div>

                {/* Video Grid */}
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <VideoCardSkeleton key={i} />
                        ))}
                    </div>
                ) : filteredVideos.length === 0 ? (
                    <div className="text-center py-32 bg-muted/10 rounded-3xl border-2 border-dashed border-muted">
                        <div className="bg-muted/30 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-8">
                            <Filter className="w-12 h-12 text-muted-foreground/50" />
                        </div>
                        <h3 className="text-3xl font-bold mb-3">No lessons found</h3>
                        <p className="text-muted-foreground max-w-md mx-auto mb-8 text-lg">
                            We couldn&apos;t find any videos matching your search. Try using broader terms or different filters.
                        </p>
                        <Button
                            variant="outline"
                            size="lg"
                            onClick={() => {
                                setSearchQuery("")
                                setSelectedCategory("all")
                                setCurrentPage(1)
                                setSelectedDifficulty("all")
                            }}
                            className="rounded-full px-8"
                        >
                            Clear all filters
                        </Button>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                            {paginatedVideos.map((video) => (
                                <VideoCard
                                    key={video.id}
                                    id={video.id}
                                    title={video.title}
                                    coach={video.coach}
                                    description={video.description}
                                    duration={video.duration}
                                    difficulty={video.difficulty}
                                    category={video.category}
                                    isPremium={video.isPremium}
                                    hasPreview={!!video.previewYoutubeUrl}
                                    thumbnailUrl={video.thumbnail?.url}
                                    youtubeUrl={video.youtubeUrl}
                                    canAccess={video.canAccess}
                                />
                            ))}
                        </div>

                        {/* Pagination Bar */}
                        {totalPages > 1 && (
                            <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-border/60">
                                <div className="text-sm text-muted-foreground font-medium">
                                    Showing <span className="font-bold text-foreground">{startIndex + 1}</span>–<span className="font-bold text-foreground">{Math.min(startIndex + VIDEOS_PER_PAGE, filteredVideos.length)}</span> of <span className="font-bold text-foreground">{filteredVideos.length}</span> masterclasses
                                </div>

                                <div className="flex items-center gap-1.5 flex-wrap justify-center">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            setCurrentPage((prev) => Math.max(1, prev - 1))
                                            document.getElementById('classes-grid')?.scrollIntoView({ behavior: 'smooth' })
                                        }}
                                        disabled={currentPage === 1}
                                        className="rounded-lg h-9 gap-1 text-xs"
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                        Previous
                                    </Button>

                                    <div className="flex items-center gap-1">
                                        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                                            <Button
                                                key={pageNum}
                                                variant={currentPage === pageNum ? "default" : "ghost"}
                                                size="sm"
                                                onClick={() => {
                                                    setCurrentPage(pageNum)
                                                    document.getElementById('classes-grid')?.scrollIntoView({ behavior: 'smooth' })
                                                }}
                                                className={`w-8 h-8 p-0 rounded-lg font-bold text-xs ${
                                                    currentPage === pageNum ? "bg-primary text-primary-foreground shadow-xs" : ""
                                                }`}
                                            >
                                                {pageNum}
                                            </Button>
                                        ))}
                                    </div>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                                            document.getElementById('classes-grid')?.scrollIntoView({ behavior: 'smooth' })
                                        }}
                                        disabled={currentPage >= totalPages}
                                        className="rounded-lg h-9 gap-1 text-xs"
                                    >
                                        Next
                                        <ChevronRight className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    )
}
