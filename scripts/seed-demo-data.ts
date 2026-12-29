import 'dotenv/config'
import dns from 'dns'

// Use reliable public DNS to prevent Windows querySrv ECONNREFUSED with MongoDB Atlas
try {
  dns.setServers(['8.8.8.8', '1.1.1.1'])
} catch (_) {}

import { getPayload, type CollectionSlug } from 'payload'
import configPromise from '../src/payload.config'
import { seedChessData } from '../src/endpoints/seed/seed-chess-data'
import { seedShowcaseData } from '../src/endpoints/seed/seed-showcase-data'

const COLLECTIONS_TO_RESET: CollectionSlug[] = [
  'notifications',
  'payments',
  'audit-logs',
  'contact',
  'game-reviews',
  'online-games',
  'games',
  'tournaments',
  'puzzle-attempts',
  'daily-puzzles',
  'progress',
  'courses',
  'video-classes',
  'attendance-records',
  'attendance-sessions',
  'one-on-one-sessions',
  'coach-availability',
  'homework',
  'batches',
  'achievements',
  'posts',
  'categories',
  'pages',
  'search',
  'redirects',
  'users',
]

async function wipeAllData(payload: Awaited<ReturnType<typeof getPayload>>) {
  console.log('🧹 --reset flag detected: Clearing all collections & old media before fresh seed...')

  // Delete media documents one-by-one so storage adapter removes stale S3/local files cleanly
  const existingMedia = await payload.find({ collection: 'media', limit: 500, depth: 0 })
  for (const m of existingMedia.docs) {
    try {
      await payload.delete({ collection: 'media', id: m.id, disableTransaction: true })
    } catch (err: any) {
      console.warn(`  ⚠️ Could not delete media ${m.id}:`, err?.message)
    }
  }
  console.log(`  🗑️ Cleared ${existingMedia.docs.length} media documents`)

  for (const collection of COLLECTIONS_TO_RESET) {
    try {
      await payload.db.deleteMany({ collection, where: {} })
      if (payload.collections[collection]?.config?.versions) {
        await payload.db.deleteVersions({ collection, where: {} })
      }
      console.log(`  🗑️ Cleared ${collection}`)
    } catch (err: any) {
      console.warn(`  ⚠️ Skipping clear for ${collection}:`, err?.message)
    }
  }
}

async function seedDemoData() {
  const shouldReset = process.argv.includes('--reset') || process.env.RESET_DEMO_DB === 'true'

  console.log('🚀 Starting Chess Academy Demo Data Seeding...')
  const sanitizedUrl = process.env.DATABASE_URL
    ? process.env.DATABASE_URL.replace(/:\/\/[^:]+:[^@]+@/, '://<credentials>@')
    : 'undefined'
  console.log(`📡 Target Database: ${sanitizedUrl}`)

  const payload = await getPayload({ config: configPromise })

  if (shouldReset) {
    await wipeAllData(payload)
  }

  await seedChessData({ payload })
  await seedShowcaseData(payload)

  console.log('\n==================================================')
  console.log('🎉 ALL DEMO DATA SEEDING COMPLETE!')
  console.log('==================================================')
  console.log('Client Demo Credentials (Your Chess Academy):')
  console.log('  • Admin:           admin@yourchessacademy.com      / DemoAdmin@2026')
  console.log('  • Head Coach:      coach@yourchessacademy.com      / DemoCoach@2026')
  console.log('  • Premium Student: student@yourchessacademy.com    / DemoStudent@2026 (Advanced Plan)')
  console.log('  • Student (Mid):   priya.demo@yourchessacademy.com / DemoStudent@2026 (Intermediate Plan)')
  console.log('  • Free Student:    free@yourchessacademy.com       / DemoStudent@2026 (Free Tier)')
  console.log('==================================================\n')
  process.exit(0)
}

seedDemoData().catch((err) => {
  console.error('❌ Error during demo data seed:', err)
  process.exit(1)
})
