import { randomUUID } from 'node:crypto'
import { getPayload, Payload } from 'payload'
import config from '@/payload.config'

import { describe, it, beforeAll, expect } from 'vitest'

let payload: Payload

describe('API', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  it('fetches users', async () => {
    const users = await payload.find({
      collection: 'users',
    })
    expect(users).toBeDefined()
  })

  it('keeps premium playback URLs private while exposing the preview', async () => {
    const video = await payload.create({
      collection: 'video-classes',
      data: {
        title: 'Premium access fixture',
        description: 'Access test',
        difficulty: 'advanced',
        category: 'tactics',
        isPublished: true,
        isPremium: true,
        previewYoutubeUrl: 'https://example.com/preview',
        youtubeUrl: 'https://example.com/lesson',
        directVideoUrl: 'https://example.com/lesson.mp4',
      },
    })
    const student = await payload.create({
      collection: 'users',
      data: {
        email: `${randomUUID()}@example.test`,
        password: randomUUID(),
        roles: ['user'],
        plan: 'advanced',
      },
    })

    try {
      const publicDoc = await payload.findByID({
        collection: 'video-classes',
        id: video.id,
        overrideAccess: false,
      })
      expect(publicDoc.previewYoutubeUrl).toBe(video.previewYoutubeUrl)
      expect(publicDoc.youtubeUrl).toBeUndefined()
      expect(publicDoc.directVideoUrl).toBeUndefined()

      const subscribedDoc = await payload.findByID({
        collection: 'video-classes',
        id: video.id,
        user: { ...student, collection: 'users' },
        overrideAccess: false,
      })
      expect(subscribedDoc.directVideoUrl).toBe(video.directVideoUrl)
    } finally {
      await payload.delete({ collection: 'video-classes', id: video.id })
      await payload.delete({ collection: 'users', id: student.id })
    }
  })
})
