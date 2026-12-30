"use client"

import { useState, useRef, useEffect } from "react"
import { Play, Lock, Crown, LogIn, AlertCircle, ShieldCheck, Maximize2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { getPortalEntry, savePortalEntry } from "@/lib/db/portal"
import { academyConfig } from "@/config/academy.config"

interface VideoPlayerProps {
    lessonId?: string
    studentId?: string
    youtubeUrl: string | null
    previewYoutubeUrl?: string | null
    directVideoUrl?: string | null
    canAccessFull: boolean
    accessDeniedReason: string | null
    isPremium: boolean
    title: string
}

export function VideoPlayer({
    lessonId,
    studentId,
    youtubeUrl,
    previewYoutubeUrl,
    directVideoUrl,
    canAccessFull,
    accessDeniedReason,
    isPremium,
    title,
}: VideoPlayerProps) {
    const [isPlayingPreview, setIsPlayingPreview] = useState(false)
    const [resumeAt, setResumeAt] = useState(0)
    const videoRef = useRef<HTMLVideoElement>(null)
    const lastSavedAt = useRef(0)
    const containerRef = useRef<HTMLDivElement>(null)

    const extractYouTubeId = (url: string | null | undefined) => {
        if (!url) return null
        const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/
        const match = url.match(regExp)
        return match && match[7].length === 11 ? match[7] : null
    }

    const videoToPlay = canAccessFull ? (directVideoUrl || youtubeUrl) : (isPlayingPreview ? previewYoutubeUrl : null)
    const isDirectVideo = !!(canAccessFull && directVideoUrl)
    const youtubeId = !isDirectVideo ? extractYouTubeId(videoToPlay) : null

    useEffect(() => {
        if (!studentId || !lessonId || !canAccessFull) return
        const identity = { owner: studentId, portal: 'student' as const }
        let active = true
        lastSavedAt.current = 0
        setResumeAt(0)
        void savePortalEntry(identity, 'last-lesson', 'preference', { lessonId, title }).catch(() => {})
        if (isDirectVideo) void getPortalEntry<number>(identity, `video-position:${lessonId}`).then(entry => {
            if (active && entry) setResumeAt(entry.data)
        }).catch(() => {})
        return () => { active = false }
    }, [studentId, lessonId, canAccessFull, isDirectVideo, title])

    function savePosition(video: HTMLVideoElement, force = false) {
        if (!studentId || !lessonId || !canAccessFull || !isDirectVideo || !Number.isFinite(video.currentTime)) return
        if (!force && Date.now() - lastSavedAt.current < 5000) return
        if (!force && video.currentTime < 1) return
        lastSavedAt.current = Date.now()
        void savePortalEntry({ owner: studentId, portal: 'student' }, `video-position:${lessonId}`, 'preference',
            video.ended ? 0 : Math.floor(video.currentTime)).catch(() => {})
    }

    const toggleFullscreen = () => {
        if (!containerRef.current) return
        if (!document.fullscreenElement) {
            containerRef.current.requestFullscreen().catch((err) => console.error(err))
        } else {
            document.exitFullscreen().catch((err) => console.error(err))
        }
    }

    if (canAccessFull || isPlayingPreview) {
        if (!isDirectVideo && !youtubeId) {
            return (
                <div className="aspect-video bg-muted rounded-xl flex flex-col items-center justify-center text-center p-6 border-2 border-dashed">
                    <AlertCircle className="w-12 h-12 text-muted-foreground mb-4" />
                    <h3 className="text-xl font-semibold mb-2">Video Unavailable</h3>
                    <p className="text-muted-foreground">We couldn&apos;t load this video. Please try again later or contact support.</p>
                </div>
            )
        }

        // Direct HTML5 video player (maximum protection, no YouTube branding)
        if (isDirectVideo && directVideoUrl) {
            return (
                <div 
                    ref={containerRef}
                    onContextMenu={(e) => e.preventDefault()}
                    className="aspect-video w-full bg-black rounded-xl overflow-hidden shadow-2xl relative select-none"
                >
                    {resumeAt > 0 && (
                        <Button type="button" size="sm" className="absolute left-3 top-3 z-10" onClick={() => {
                            const video = videoRef.current
                            if (!video || !Number.isFinite(video.duration)) return
                            video.currentTime = Math.min(resumeAt, video.duration)
                            setResumeAt(0)
                        }}>
                            Resume at {Math.floor(resumeAt / 60)}:{String(resumeAt % 60).padStart(2, '0')}
                        </Button>
                    )}
                    <video
                        ref={videoRef}
                        onTimeUpdate={event => savePosition(event.currentTarget)}
                        onPause={event => savePosition(event.currentTarget, true)}
                        onSeeked={event => savePosition(event.currentTarget, true)}
                        onEnded={event => savePosition(event.currentTarget, true)}
                        src={directVideoUrl}
                        autoPlay={!isPremium}
                        muted={!isPremium}
                        playsInline
                        controls
                        controlsList="nodownload noplaybackrate"
                        disablePictureInPicture
                        className="w-full h-full object-contain"
                        onContextMenu={(e) => e.preventDefault()}
                    >
                        Your browser does not support the video tag.
                    </video>
                    {/* Watermark badge */}
                    <div className="absolute top-3 right-3 pointer-events-none opacity-40 select-none text-xs font-mono text-white/80 bg-black/40 px-2 py-0.5 rounded backdrop-blur-sm">
                        {academyConfig.name} • Student Copy
                    </div>
                </div>
            )
        }

        if (!isPremium && canAccessFull && youtubeId) {
            return (
                <div className="space-y-3">
                    <iframe
                        src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
                        title={title}
                        referrerPolicy="strict-origin-when-cross-origin"
                        allow="encrypted-media; picture-in-picture; fullscreen"
                        allowFullScreen
                        className="aspect-video w-full rounded-xl border-0 bg-black"
                    />
                    <a
                        href={`https://www.youtube.com/watch?v=${youtubeId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex text-sm font-medium text-primary underline underline-offset-4"
                    >
                        Watch on YouTube
                    </a>
                </div>
            )
        }

        // Protected YouTube Embed
        return (
            <div 
                ref={containerRef}
                onContextMenu={(e) => e.preventDefault()}
                className="aspect-video w-full bg-black rounded-xl overflow-hidden shadow-2xl relative group select-none"
            >
                <iframe
                    src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1&iv_load_policy=3&controls=1&fs=1&disablekb=0`}
                    title={title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                    className="w-full h-full border-0 pointer-events-auto"
                ></iframe>

                {/* Protection Shield 1: Top header overlay shield to block clicking video title / channel link on YouTube */}
                <div 
                    className="absolute top-0 left-0 right-0 h-12 sm:h-14 z-20 pointer-events-auto cursor-default flex items-center justify-between px-3 sm:px-4 bg-gradient-to-b from-black/85 via-black/40 to-transparent transition-opacity sm:opacity-0 sm:group-hover:opacity-100 opacity-100 duration-300"
                    onClick={(e) => {
                        e.stopPropagation()
                        e.preventDefault()
                    }}
                    onContextMenu={(e) => e.preventDefault()}
                >
                    <div className="flex items-center gap-2 text-xs font-medium text-white/90 truncate max-w-[75%] sm:max-w-[80%]">
                        <span className="flex items-center gap-1 text-primary font-semibold shrink-0">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {academyConfig.name}
                        </span>
                        <span className="text-white/40 hidden xs:inline">•</span>
                        <span className="truncate hidden xs:inline">{title}</span>
                    </div>

                    <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="p-1.5 rounded-md bg-black/60 hover:bg-black/90 text-white/90 transition-colors shrink-0 flex items-center gap-1 text-[11px] font-medium"
                        title="Toggle Fullscreen"
                    >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Fullscreen</span>
                    </button>
                </div>

                {/* Protection Shield 2: Bottom-right overlay shield over YouTube watermark logo to prevent click-through to youtube.com */}
                <div 
                    className="absolute bottom-0 right-[42px] w-[88px] h-[40px] z-20 pointer-events-auto cursor-default"
                    onClick={(e) => {
                        e.stopPropagation()
                        e.preventDefault()
                    }}
                    onContextMenu={(e) => e.preventDefault()}
                    title="Protected Lesson - Playback in Academy Only"
                />

                {/* Subtle Academy watermark */}
                <div className="absolute bottom-12 right-3 pointer-events-none opacity-30 group-hover:opacity-60 transition-opacity select-none text-[10px] font-mono text-white/70 bg-black/50 px-2 py-0.5 rounded backdrop-blur-sm z-10">
                    {academyConfig.name} • Protected Content
                </div>
                
                {isPlayingPreview && !canAccessFull && (
                    <div className="absolute top-4 left-4 z-30 pointer-events-none">
                        <div className="bg-primary/95 backdrop-blur-sm text-primary-foreground text-xs font-bold px-3 py-1.5 rounded-full shadow-lg flex items-center gap-2">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
                            </span>
                            PREVIEW MODE
                        </div>
                    </div>
                )}
            </div>
        )
    }

    // Access Denied State
    return (
        <div className="aspect-video w-full bg-slate-900 rounded-xl overflow-hidden relative group border border-white/10 shadow-2xl">
            {/* Background Image Placeholder (YouTube Thumbnail) */}
            {youtubeUrl && (
                <div 
                    className="absolute inset-0 bg-cover bg-center opacity-30 grayscale blur-[2px]"
                    style={{ backgroundImage: `url(https://img.youtube.com/vi/${extractYouTubeId(youtubeUrl)}/maxresdefault.jpg)` }}
                />
            )}
            
            {/* Dark Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/80 to-slate-900/40" />

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 sm:p-12 z-10">
                <div className="mb-6 relative">
                    <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-md">
                        {isPremium ? (
                            <Crown className="w-10 h-10 text-primary" />
                        ) : (
                            <Lock className="w-10 h-10 text-slate-400" />
                        )}
                    </div>
                    <div className="absolute -bottom-1 -right-1 bg-red-500 rounded-full p-1.5 border-2 border-slate-900">
                        <Lock className="w-3 h-3 text-white" />
                    </div>
                </div>

                <h3 className="text-2xl sm:text-3xl font-bold text-white mb-3">
                    {accessDeniedReason === 'auth_required' ? 'Login to Access' : 'Premium Content'}
                </h3>
                
                <p className="text-slate-300 max-w-md mb-8 text-sm sm:text-base">
                    {accessDeniedReason === 'auth_required' 
                        ? 'Join our community of chess enthusiasts to unlock this lesson and track your progress.'
                        : 'This exclusive lesson is reserved for our premium members. Upgrade your plan to master this strategy.'}
                </p>

                <div className="flex flex-col sm:flex-row gap-4 items-center">
                    {accessDeniedReason === 'auth_required' ? (
                        <Button asChild size="lg" className="px-8 font-semibold gap-2 shadow-lg">
                            <Link href={{
                                pathname: '/login',
                                query: { redirect: lessonId ? `/video-classes/${lessonId}` : '/video-classes' },
                            }}>
                                <LogIn className="w-5 h-5" />
                                Login to Access
                            </Link>
                        </Button>
                    ) : (
                        <Button asChild size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground border-0 px-8 font-semibold gap-2 shadow-md">
                            <Link href="/plans#membership">
                                <Crown className="w-5 h-5" />
                                Upgrade Plan
                            </Link>
                        </Button>
                    )}

                    {previewYoutubeUrl && (
                        <Button 
                            variant="ghost" 
                            size="lg" 
                            className="text-white hover:bg-white/10 gap-2"
                            onClick={() => setIsPlayingPreview(true)}
                        >
                            <Play className="w-5 h-5 text-primary" />
                            Watch Free Preview
                        </Button>
                    )}
                </div>
            </div>
        </div>
    )
}
