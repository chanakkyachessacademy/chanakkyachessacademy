import 'dotenv/config'
import { getPayload } from 'payload'
import configPromise from '../src/payload.config'
import { REALISTIC_VIDEO_CLASSES } from '../src/endpoints/seed/seed-chess-data'

export { REALISTIC_VIDEO_CLASSES }

async function seedVideoClasses() {
  console.log('🚀 Seeding Realistic Chess Academy Video Classes...')
  const payload = await getPayload({ config: configPromise })

  const existing = await payload.find({
    collection: 'video-classes',
    limit: 100,
  })

  console.log(`Found ${existing.totalDocs} existing video classes in database.`)

  let createdCount = 0
  let updatedCount = 0

  for (const vc of REALISTIC_VIDEO_CLASSES) {
    const match = existing.docs.find(
      (doc: any) => doc.title.toLowerCase() === vc.title.toLowerCase() || doc.order === vc.order,
    )

    if (match) {
      await payload.update({
        collection: 'video-classes',
        id: match.id,
        data: vc,
      })
      updatedCount++
    } else {
      await payload.create({
        collection: 'video-classes',
        data: vc,
      })
      createdCount++
    }
  }

  const finalCheck = await payload.find({
    collection: 'video-classes',
    limit: 100,
  })

  console.log(`✅ Success! Seeded: ${createdCount} created, ${updatedCount} updated. Total video classes: ${finalCheck.totalDocs}`)
  process.exit(0)
}

// Run when executed directly
if (process.argv[1]?.includes('seed-video-classes')) {
  seedVideoClasses().catch((err) => {
    console.error('❌ Seeding error:', err)
    process.exit(1)
  })
}
