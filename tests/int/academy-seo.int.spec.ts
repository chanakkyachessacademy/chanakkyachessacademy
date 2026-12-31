import { describe, expect, it } from 'vitest'
import { academyMetadata } from '@/utilities/academyMetadata'
import { generateMeta } from '@/utilities/generateMeta'
import { academyConfig } from '@/config/academy.config'

describe('public search metadata', () => {
  it('uses the page path for canonical and sharing links', () => {
    const meta = academyMetadata('/coaches', 'Our coaches', 'Meet the team')
    expect(meta.alternates?.canonical).toBe('/coaches')
    expect(meta.openGraph?.url).toBe('/coaches')
    expect(meta.twitter?.title).toBe('Our coaches | ' + academyConfig.name)
  })

  it('keeps article paths separate and avoids a second academy suffix', async () => {
    const meta = await generateMeta({
      posts: true,
      doc: { slug: 'chess-news', meta: { title: 'Chess news | ' + academyConfig.name } },
    })
    expect(meta.title).toBe('Chess news')
    expect(meta.alternates?.canonical).toBe('/posts/chess-news')
  })

  it('does not index missing content', async () => {
    expect((await generateMeta({ doc: null })).robots).toEqual({ index: false })
  })
})
