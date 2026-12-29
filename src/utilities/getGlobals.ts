import type { Config } from 'src/payload-types'

import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { unstable_cache } from 'next/cache'

type Global = keyof Config['globals']

async function getGlobal<T extends Global>(slug: T, depth = 0) {
  const payload = await getPayload({ config: configPromise })

  const global = await payload.findGlobal({
    slug,
    depth,
  })

  return global
}

/**
 * Returns a unstable_cache function mapped with the cache tag for the slug
 */
export const getCachedGlobal = <T extends Global>(slug: T, depth = 0) => {
  const load = () => getGlobal(slug, depth)

  // The isolated demo database shares Next's on-disk cache with local QA.
  if (process.env.QA_CLIENT_DEMO === '1') return load

  return unstable_cache(load, [slug], {
    tags: [`global_${slug}`],
  })
}
