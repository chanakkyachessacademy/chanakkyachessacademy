"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { VideoPlayer } from "@/components/video-player"
import { VideoCard } from "@/components/video-card"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Clock, Crown, BookOpen, Video, ChevronRight, Play, Award } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { academyConfig } from "@/config/academy.config"

interface VideoClass {
    id: string
    title: string
    coach?: string
    description: string
    youtubeUrl: string | null
    previewYoutubeUrl?: string | null
    directVideoUrl?: string | null
    isPremium: boolean
    duration?: number
    difficulty: 'beginner' | 'intermediate' | 'advanced'
    category: string
    thumbnail?: any
}

interface AccessInfo {
    canAccess: boolean
    hasPreview: boolean
    accessDeniedReason: string | null
    videoClass: VideoClass
    user: any
}

export default function VideoClassPage() {
    const params = useParams()
    const router = useRouter()
    const [accessInfo, setAccessInfo] = useState<AccessInfo | null>(null)
    const [relatedVideos, setRelatedVideos] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (params.id) {
            fetchVideoAccess()
            fetchRelatedVideos()
        }
    }, [params.id])

    const fetchVideoAccess = async () => {
        try {
            const response = await fetch(`/routes/video-classes/${params.id}/access`)
            if (!response.ok) {
                router.push('/video-classes')
                return
            }
            const data = await response.json()
            setAccessInfo(data)
        } catch (error) {
            console.error('Error fetching video access:', error)
            router.push('/video-classes')
        } finally {
            setLoading(false)
        }
    }

    const fetchRelatedVideos = async () => {
        try {
            const response = await fetch('/routes/video-classes')
            const data = await response.json()

            // Filter out current video and limit to 3 related videos
            const related = (data.videoClasses || [])
                .filter((v: any) => v.id !== params.id)
                .slice(0, 4)

            setRelatedVideos(related)
        } catch (error) {
            console.error('Error fetching related videos:', error)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="text-center" role="status">
                    <div className="relative w-24 h-24 mx-auto mb-6">
                        <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <Play className="w-8 h-8 text-primary" />
                        </div>
                    </div>
                    <h2 className="text-2xl font-bold mb-2">Preparing your lesson...</h2>
                    <p className="text-muted-foreground animate-pulse">Setting up the chessboard and pieces</p>
                </div>
            </div>
        )
    }

    if (!accessInfo) {
        return null
    }

    const { videoClass, canAccess, hasPreview, accessDeniedReason } = accessInfo

    const difficultyConfig = {
        beginner: { color: 'bg-success/15 text-success border-success/30', label: 'Beginner' },
        intermediate: { color: 'bg-warning/15 text-warning border-warning/30', label: 'Intermediate' },
        advanced: { color: 'bg-error/15 text-error border-error/30', label: 'Advanced' },
    }

    const diff = difficultyConfig[videoClass.difficulty] || difficultyConfig.beginner

    return (
        <div className="min-h-screen bg-background py-20">
            {/* Breadcrumbs / Back */}
            <div className="bg-muted/30 border-b">
                <div className="container mx-auto px-4 py-4">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground overflow-x-auto whitespace-nowrap scrollbar-hide py-1">
                        <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
                        <ChevronRight className="w-4 h-4 shrink-0" />
                        <Link href="/video-classes" className="hover:text-foreground transition-colors">Video Classes</Link>
                        <ChevronRight className="w-4 h-4 shrink-0" />
                        <span className="text-foreground font-medium truncate">{videoClass.title}</span>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Video Player Section */}
                        <div className="space-y-4">
                            <VideoPlayer
                                lessonId={String(videoClass.id)}
                                studentId={canAccess && accessInfo.user?.portal === "student" ? String(accessInfo.user.id) : undefined}
                                youtubeUrl={videoClass.youtubeUrl}
                                previewYoutubeUrl={videoClass.previewYoutubeUrl}
                                directVideoUrl={videoClass.directVideoUrl}
                                canAccessFull={canAccess}
                                accessDeniedReason={accessDeniedReason}
                                isPremium={videoClass.isPremium}
                                title={videoClass.title}
                            />

                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="flex flex-wrap gap-2">
                                    <Badge variant="outline" className={cn("px-3 py-1 text-sm font-medium", diff.color)}>
                                        {diff.label}
                                    </Badge>
                                    <Badge variant="secondary" className="px-3 py-1 text-sm font-medium capitalize flex items-center gap-1.5">
                                        <BookOpen className="w-3.5 h-3.5" />
                                        {videoClass.category}
                                    </Badge>
                                    {videoClass.duration && (
                                        <Badge variant="secondary" className="px-3 py-1 text-sm font-medium flex items-center gap-1.5">
                                            <Clock className="w-3.5 h-3.5" />
                                            {videoClass.duration} min
                                        </Badge>
                                    )}

                                </div>
                                {videoClass.isPremium && (
                                    <Badge className="bg-primary hover:bg-primary/90 text-primary-foreground px-3 py-1 text-sm font-bold shadow-sm gap-1.5 border-0">
                                        <Crown className="w-3.5 h-3.5" />
                                        PREMIUM LESSON
                                    </Badge>
                                )}
                            </div>
                        </div>

                        {/* Video Info Section */}
                        <Card className="border-none shadow-sm bg-muted/20">
                            <CardHeader className="pb-4">
                                <h1 className="text-3xl font-extrabold tracking-tight">{videoClass.title}</h1>
                                <div className="flex items-center gap-2 pt-2 text-sm text-foreground">
                                    <Award className="w-4 h-4 text-primary shrink-0" />
                                    <span className="font-semibold text-muted-foreground">Instructor:</span>
                                    <span className="text-foreground font-bold">{videoClass.coach || academyConfig.coach.name}</span>
                                    {(!videoClass.coach || videoClass.coach === academyConfig.coach.name) && (
                                        <Badge variant="outline" className="text-xs font-normal">
                                            {academyConfig.coach.title}
                                        </Badge>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="prose prose-slate dark:prose-invert max-w-none">
                                    <p className="text-lg leading-relaxed text-muted-foreground whitespace-pre-wrap">
                                        {videoClass.description}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-8">
                        {/* Access / Premium CTA */}
                        {!canAccess && (
                            <Card className="border-primary/40 bg-gradient-to-br from-primary/10 via-primary/5 to-card overflow-hidden relative group">
                                <div className="absolute top-0 right-0 -m-4 w-24 h-24 bg-primary/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700"></div>
                                <CardHeader className="relative">
                                    <CardTitle className="flex items-center gap-3 text-2xl font-bold text-primary">
                                        <Crown className="w-7 h-7" />
                                        {accessDeniedReason === 'auth_required' ? 'Login Required' : 'Premium Lesson'}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-6 relative">
                                    <p className="text-muted-foreground leading-relaxed">
                                        Access requires an active {diff.label} plan or higher.
                                        {' '}
                                        {accessDeniedReason === 'auth_required'
                                            ? 'Sign in to check your membership.'
                                            : accessDeniedReason === 'subscription_expired'
                                                ? 'Your membership has expired. Renew it to continue.'
                                                : 'Check the available plans to choose one that covers this lesson.'}
                                    </p>

                                    {accessDeniedReason === 'auth_required' ? (
                                        <div className="space-y-3">
                                            <Button asChild size="lg" className="w-full h-14 bg-primary hover:bg-primary/90 text-primary-foreground border-0 shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all rounded-xl font-bold text-lg gap-2">
                                                <Link href={`/login?redirect=/video-classes/${params.id}`}>
                                                    <Play className="w-5 h-5" />
                                                    Login to Access
                                                </Link>
                                            </Button>
                                            <Button asChild variant="outline" size="lg" className="w-full h-11 rounded-xl text-sm font-semibold">
                                                <Link href="/plans">
                                                    New student? View Academy Plans
                                                </Link>
                                            </Button>
                                        </div>
                                    ) : (
                                        <Button asChild size="lg" className="w-full h-14 bg-primary hover:bg-primary/90 text-primary-foreground border-0 shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all rounded-xl font-bold text-lg">
                                            <Link href="/plans">
                                                Upgrade Now
                                            </Link>
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Related Videos */}
                        {relatedVideos.length > 0 && (
                            <div className="space-y-4">
                                <h3 className="text-xl font-bold flex items-center gap-2 px-1">
                                    <Video className="w-5 h-5 text-primary" />
                                    Next Lessons
                                </h3>
                                <div className="space-y-4">
                                    {relatedVideos.map((video) => (
                                        <Link
                                            key={video.id}
                                            href={`/video-classes/${video.id}`}
                                            className="block group"
                                        >
                                            <Card className="overflow-hidden border-muted hover:border-primary/30 transition-all duration-300 hover:shadow-md">
                                                <div className="flex p-3 gap-4">
                                                    <div className="w-32 aspect-[4/3] bg-muted rounded-lg overflow-hidden shrink-0 relative">
                                                        {extractYouTubeId(video.youtubeUrl) ? (
                                                            <img
                                                                src={`https://img.youtube.com/vi/${extractYouTubeId(video.youtubeUrl)}/mqdefault.jpg`}
                                                                alt={video.title}
                                                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center bg-secondary">
                                                                <Video className="w-8 h-8 text-muted-foreground/30" />
                                                            </div>
                                                        )}
                                                        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors flex items-center justify-center text-white opacity-0 group-hover:opacity-100 scale-0 group-hover:scale-100 duration-300">
                                                            <Play className="w-6 h-6 fill-current" />
                                                        </div>
                                                    </div>
                                                    <div className="flex-1 min-w-0 flex flex-col justify-center py-1">
                                                        <h4 className="font-bold text-sm line-clamp-2 leading-tight group-hover:text-primary transition-colors mb-2">
                                                            {video.title}
                                                        </h4>
                                                        <div className="flex items-center flex-wrap gap-2">
                                                            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                                                {video.difficulty}
                                                            </span>
                                                            {video.isPremium && (
                                                                <Crown className="w-3 h-3 text-primary" />
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </Card>
                                        </Link>
                                    ))}
                                </div>
                                <Button asChild variant="ghost" className="w-full text-primary hover:text-primary-foreground hover:bg-primary gap-2 font-bold py-6 border-2 border-primary/10 hover:border-primary">
                                    <Link href="/video-classes">
                                        Browse Library
                                        <ChevronRight className="w-4 h-4" />
                                    </Link>
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

function extractYouTubeId(url: string | null | undefined): string | null {
    if (!url) return null
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/
    const match = url.match(regExp)
    return match && match[7].length === 11 ? match[7] : null
}
