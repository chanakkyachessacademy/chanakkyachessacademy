import { getPayload } from "payload"
import config from "@payload-config"
import { getCurrentUser } from "@/lib/auth"
import { NextResponse } from "next/server"
import { academyConfig } from "@/config/academy.config"

import { getPortal } from "@/lib/portal"
import { getVideoAccess } from "@/lib/video-access"

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const payload = await getPayload({ config })
        const user = await getCurrentUser()

        const videoClass = await payload.findByID({
            collection: 'video-classes',
            id,
            disableErrors: true,
        })

        if (!videoClass || (!videoClass.isPublished && !user?.roles?.includes('admin'))) {
            return NextResponse.json({ error: 'Video not found' }, { status: 404 })
        }

        const accessDeniedReason = getVideoAccess(videoClass, user)
        const canAccess = accessDeniedReason === null

        const safeVideoClass = {
            ...(canAccess ? videoClass : { ...videoClass, youtubeUrl: null, directVideoUrl: null }),
            coach: (videoClass as any).coach || academyConfig.coach.name,
        }

        return NextResponse.json({
            canAccess,
            hasPreview: !!videoClass.previewYoutubeUrl,
            accessDeniedReason,
            videoClass: safeVideoClass,
            user: user ? {
                id: user.id,
                email: user.email,
                name: user.name,
                plan: user.plan,
                portal: getPortal(user)
            } : null
        }, { headers: { 'Cache-Control': 'private, no-store' } })
    } catch (error) {
        console.error('Error in video-access API:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
