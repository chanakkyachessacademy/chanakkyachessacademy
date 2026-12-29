"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Clock, Crown, Play, Zap, BookOpen, BarChart, Lock, Unlock, Award } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { cn } from "@/lib/utils"
import { academyConfig } from "@/config/academy.config"

interface VideoCardProps {
    id: string
    title: string
    description: string
    duration?: number
    difficulty: 'beginner' | 'intermediate' | 'advanced'
    category: string
    isPremium: boolean
    hasPreview: boolean
    thumbnailUrl?: string
    youtubeUrl?: string | null
    canAccess?: boolean
    coach?: string
}

export function VideoCard({
    id,
    title,
    description,
    duration,
    difficulty,
    category,
    isPremium,
    hasPreview,
    thumbnailUrl,
    youtubeUrl,
    canAccess = true,
    coach,
}: VideoCardProps) {
    // Extract YouTube video ID for thumbnail safely
    const extractYouTubeId = (url: string | null | undefined) => {
        if (!url) return null
        const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/
        const match = url.match(regExp)
        return match && match[7].length === 11 ? match[7] : null
    }

    const getYouTubeThumbnail = (url: string | null | undefined) => {
        if (!url) return null
        const videoId = extractYouTubeId(url)
        return videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : null
    }

    const thumbnail = thumbnailUrl || getYouTubeThumbnail(youtubeUrl)

    const difficultyConfig = {
        beginner: { color: 'bg-success/15 text-success border-success/30', icon: Zap },
        intermediate: { color: 'bg-warning/15 text-warning border-warning/30', icon: BookOpen },
        advanced: { color: 'bg-error/15 text-error border-error/30', icon: BarChart },
    }

    const DifficultyIcon = difficultyConfig[difficulty]?.icon || Zap

    return (
        <Link href={`/video-classes/${id}`} className="group h-full block">
            <Card className={cn(
                "overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 h-full flex flex-col border-border/70",
                isPremium ? "border-primary/40 hover:border-primary shadow-sm shadow-primary/5" : ""
            )}>
                <div className="relative aspect-video overflow-hidden bg-muted">
                    {thumbnail ? (
                        <Image
                            src={thumbnail}
                            alt={title}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            loading="lazy"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
                            <Play className="w-16 h-16 text-primary/20" />
                        </div>
                    )}

                    {/* Overlay Gradient */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-300 flex items-center justify-center">
                        {!canAccess ? (
                            <div className="w-14 h-14 rounded-full bg-black/40 shadow-lg scale-100 group-hover:scale-110 transition-all duration-300 flex items-center justify-center backdrop-blur-sm border border-white/20">
                                <Lock className="w-6 h-6 text-white" />
                            </div>
                        ) : (
                            <div className="w-14 h-14 rounded-full bg-white/90 shadow-lg scale-0 group-hover:scale-100 transition-all duration-300 flex items-center justify-center backdrop-blur-sm">
                                <Play className="w-6 h-6 text-primary ml-1" />
                            </div>
                        )}
                    </div>

                    {/* Badges */}
                    <div className="absolute top-3 right-3 flex flex-col gap-2 items-end">
                        {isPremium ? (
                            <Badge className={cn(
                                "shadow-sm gap-1 border-0",
                                canAccess ? "bg-primary hover:bg-primary/90 text-primary-foreground" : "bg-muted-foreground/80 text-white"
                            )}>
                                {canAccess ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                                {canAccess ? "Premium" : "Upgrade"}
                            </Badge>
                        ) : (
                            <Badge className="bg-green-500 hover:bg-green-600 text-white shadow-sm gap-1 border-0">
                                <Unlock className="w-3 h-3" />
                                Free
                            </Badge>
                        )}
                        {hasPreview && !canAccess && (
                            <Badge variant="secondary" className="backdrop-blur-md bg-white/80 hover:bg-white/90 text-foreground gap-1 shadow-sm">
                                <Play className="w-3 h-3" />
                                Preview
                            </Badge>
                        )}
                    </div>

                    {/* Duration Badge */}
                    {duration && (
                        <div className="absolute bottom-3 right-3 bg-black/70 backdrop-blur-sm text-white text-xs font-medium px-2 py-1 rounded flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>{duration} min</span>
                        </div>
                    )}
                </div>

                <CardHeader className="pb-2">
                    <div className="flex items-center justify-between mb-2">
                        <Badge variant="outline" className={cn("capitalize px-2 py-0.5 text-xs font-normal", difficultyConfig[difficulty]?.color)}>
                            <DifficultyIcon className="w-3 h-3 mr-1" />
                            {difficulty}
                        </Badge>
                        <span className="text-xs text-muted-foreground capitalize font-medium">
                            {category}
                        </span>
                    </div>
                    <CardTitle className="line-clamp-2 text-lg leading-tight group-hover:text-primary transition-colors">
                        {title}
                    </CardTitle>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground pt-1.5 font-medium">
                        <Award className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="truncate">Coach: {coach || academyConfig.coach.name}</span>
                    </div>
                </CardHeader>

                <CardContent className="flex-grow pb-4">
                    <CardDescription className="line-clamp-2 text-sm">
                        {description}
                    </CardDescription>
                </CardContent>
            </Card>
        </Link>
    )
}
