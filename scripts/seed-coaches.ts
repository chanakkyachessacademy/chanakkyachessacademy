import path from 'node:path'
import type { Payload } from 'payload'
import { academyConfig as academy } from '../src/config/academy.config'

const team = [
  [1, academy.coach.name, 'Head coach', 'FIDE Master'],
  [
    75,
    'R. Vinodh',
    'Senior coach · Neyveli',
    'FIDE-rated player and National Senior Arbiter with 21 years of experience.',
  ],
  [2, 'Ganesh Aranganathan', 'Trainer', 'FIDE-rated player and university chess player.'],
  [4, 'Praveendar Sing C.', 'Trainer', 'FIDE-rated player and Senior State Arbiter'],
] as const

export async function seedCoaches(payload: Payload) {
  // One-time administrative import. Preserve existing branding profiles and media.
  const { coaches } = await payload.findGlobal({ slug: 'academy-branding', depth: 0 })
  const profiles = coaches?.length
    ? coaches
    : team.map(([file, name, position, bio]) => ({
        file,
        name,
        position,
        bio,
      }))
  for (const [index, profile] of profiles.entries()) {
    const { name, position, bio } = profile
    const existing = await payload.count({
      collection: 'coaches',
      where: { name: { equals: name } },
    })
    if (existing.totalDocs) continue
    const portrait =
      'portrait' in profile
        ? profile.portrait
        : (
            await payload.create({
              collection: 'media',
              data: { alt: name },
              filePath: path.resolve('public/academy', profile.file + '.webp'),
              context: { disableRevalidate: true },
            })
          ).id
    await payload.create({
      collection: 'coaches',
      data: {
        name,
        position,
        bio,
        portrait: typeof portrait === 'string' ? portrait : portrait.id,
        displayOrder: index + 1,
        isPublished: true,
      },
      context: { disableRevalidate: true },
    })
    payload.logger.info('Imported coach ' + name)
  }
}
