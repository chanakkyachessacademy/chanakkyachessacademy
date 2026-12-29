import { isAdmin } from '@/access/user-access'
import type { CollectionConfig, FieldAccess } from 'payload'
import { academyConfig } from '@/config/academy.config'

import { getVideoAccess } from '@/lib/video-access'
import type { VideoClass } from '@/payload-types'

const readPlaybackURL: FieldAccess<VideoClass> = ({ doc, req: { user } }) =>
    Boolean(doc && getVideoAccess(doc, user) === null)

export const VideoClasses: CollectionConfig = {
    slug: 'video-classes',
    admin: {
        group: 'Chess & Learning',
        useAsTitle: 'title',
        defaultColumns: ['title', 'category', 'difficulty', 'isPremium', 'isPublished'],
    },
    access: {
        read: ({ req }) => isAdmin({ req }) || { isPublished: { equals: true } },
        create: isAdmin,
        update: isAdmin,
        delete: isAdmin,
    },
    fields: [
        {
            name: 'title',
            type: 'text',
            required: true,
            label: 'Video Title',
        },
        {
            name: 'coach',
            type: 'text',
            label: 'Coach / Instructor Name',
            defaultValue: academyConfig.coach.name,
            admin: {
                description: 'Name of the coach or instructor who teaches this video class (defaults to head coach)',
            },
        },
        {
            name: 'description',
            type: 'textarea',
            required: true,
            label: 'Description',
        },
        {
            name: 'youtubeUrl',
            access: { read: readPlaybackURL },
            type: 'text',
            required: false,
            label: 'YouTube URL',
            admin: {
                description: 'Full YouTube URL (e.g., https://www.youtube.com/watch?v=VIDEO_ID)',
            },
        },
        {
            name: 'directVideoUrl',
            access: { read: readPlaybackURL },
            type: 'text',
            label: 'Direct Video URL (MP4 / Stream)',
            admin: {
                description: 'Optional direct MP4/HLS video link for 100% proprietary protection without YouTube player',
            },
        },
        {
            name: 'previewYoutubeUrl',
            type: 'text',
            label: 'Preview YouTube URL (Optional)',
            admin: {
                description: 'Preview video URL - accessible to all users',
            },
        },
        {
            name: 'isPremium',
            type: 'checkbox',
            defaultValue: false,
            label: 'Premium Content',
            admin: {
                description: 'Check if this video requires premium access',
            },
        },
        {
            name: 'duration',
            type: 'number',
            label: 'Duration (minutes)',
            admin: {
                description: 'Video duration in minutes',
            },
        },
        {
            name: 'difficulty',
            type: 'select',
            required: true,
            options: [
                { label: 'Beginner', value: 'beginner' },
                { label: 'Intermediate', value: 'intermediate' },
                { label: 'Advanced', value: 'advanced' },
            ],
            defaultValue: 'beginner',
        },
        {
            name: 'category',
            type: 'select',
            required: true,
            options: [
                { label: 'Opening', value: 'opening' },
                { label: 'Middlegame', value: 'middlegame' },
                { label: 'Endgame', value: 'endgame' },
                { label: 'Tactics', value: 'tactics' },
                { label: 'Strategy', value: 'strategy' },
                { label: 'Analysis', value: 'analysis' },
            ],
            defaultValue: 'tactics',
        },
        {
            name: 'thumbnail',
            type: 'upload',
            relationTo: 'media',
            label: 'Custom Thumbnail (Optional)',
            admin: {
                description: 'Upload a custom thumbnail or leave empty to use YouTube thumbnail',
            },
        },
        {
            name: 'order',
            type: 'number',
            defaultValue: 0,
            label: 'Display Order',
            admin: {
                description: 'Lower numbers appear first',
            },
        },
        {
            name: 'isPublished',
            type: 'checkbox',
            defaultValue: true,
            label: 'Published',
            admin: {
                description: 'Uncheck to hide this video from the public',
            },
        },
    ],
}