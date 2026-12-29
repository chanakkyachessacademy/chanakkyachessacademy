import { getPayload } from "payload"
import config from "@payload-config"
import { getCurrentUser } from "@/lib/auth"
import { NextResponse } from "next/server"
import { academyConfig } from "@/config/academy.config"

import { getVideoAccess } from "@/lib/video-access"

function getYouTubeThumbnailUrl(url: string | null | undefined): string | null {
    if (!url) return null
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/
    const match = url.match(regExp)
    const id = match && match[7].length === 11 ? match[7] : null
    return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null
}

export async function GET() {
    try {
        const payload = await getPayload({ config })
        const user = await getCurrentUser()

        const { docs: videoClasses, totalDocs, totalPages, page: currentPage } = await payload.find({
            collection: 'video-classes',
            sort: 'order',
            limit: 200, // Fetch all available published video classes to enable rich pagination
            where: {
                isPublished: {
                    equals: true
                }
            }
        })

        // Map videos with access info & coach details
        const videosWithAccess = videoClasses.map(video => {
            const canAccess = getVideoAccess(video, user) === null
            const fallbackThumbnail = getYouTubeThumbnailUrl(video.previewYoutubeUrl || (canAccess ? video.youtubeUrl : null))
            const thumbnailObj = typeof video.thumbnail === 'object' && video.thumbnail !== null ? video.thumbnail : null
            const hasCustomThumbnail = Boolean(thumbnailObj?.url)

            return {
                ...video,
                coach: (video as any).coach || academyConfig.coach.name,
                thumbnail: hasCustomThumbnail ? thumbnailObj : (fallbackThumbnail ? { url: fallbackThumbnail } : null),
                youtubeUrl: canAccess ? video.youtubeUrl : null,
                directVideoUrl: canAccess ? video.directVideoUrl : null,
                canAccess
            }
        })

        const isPremiumUser = Boolean(
            user && (
                user.roles?.includes('admin') ||
                user.roles?.includes('coach') ||
                (user.isPremium && (!(user as any).subscriptionExpiresAt || new Date((user as any).subscriptionExpiresAt) > new Date()))
            )
        )

        return NextResponse.json({
            videoClasses: videosWithAccess,
            totalDocs: totalDocs || videosWithAccess.length,
            totalPages: totalPages || 1,
            user: user ? {
                id: user.id,
                email: user.email,
                name: user.name,
                plan: user.plan || 'none',
                isPremium: isPremiumUser,
                role: user.roles?.includes('admin') ? 'admin' : (user.roles?.includes('coach') ? 'coach' : 'student')
            } : null
        }, { headers: { 'Cache-Control': 'private, no-store' } })
    } catch (error) {
        console.error('Error in video-classes API:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
