import { getPayload } from 'payload'
import config from '../src/payload.config'
import { seedAchievements } from './seed-achievements'
import { seedCoaches } from './seed-coaches'

const only = process.env.ACADEMY_SEED_ONLY
if (only && only !== 'coaches' && only !== 'achievements')
  throw new Error('Unknown seed collection')
const payload = await getPayload({ config })
try {
  for (const collection of ['coaches', 'achievements'] as const) {
    if (only && only !== collection) continue
    // Count unpublished records too. Never restore removed entries on routine setup.
    const before = await payload.count({ collection })
    if (!only && before.totalDocs) {
      payload.logger.info('Keeping ' + before.totalDocs + ' existing ' + collection)
      continue
    }
    if (collection === 'coaches') await seedCoaches(payload)
    else await seedAchievements(payload)
    const after = await payload.count({ collection })
    payload.logger.info(collection + ' total: ' + after.totalDocs)
  }
} finally {
  await payload.destroy()
}
