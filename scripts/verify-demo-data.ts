import 'dotenv/config'
import dns from 'dns'

try {
  dns.setServers(['8.8.8.8', '1.1.1.1'])
} catch (_) {}

import { getPayload } from 'payload'
import configPromise from '../src/payload.config'

async function verifyDemoData() {
  console.log('🔍 Running Demo Data Verification Checks...\n')
  const payload = await getPayload({ config: configPromise })

  const checks = [
    { collection: 'users', expectedMin: 4, name: 'Users (Admin, Coach, Students)' },
    { collection: 'media', expectedMin: 1, name: 'Media Uploads' },
    { collection: 'achievements', expectedMin: 4, name: 'Student Achievements' },
    { collection: 'batches', expectedMin: 2, name: 'Batches' },
    { collection: 'attendance-sessions', expectedMin: 3, name: 'Attendance Sessions' },
    { collection: 'attendance-records', expectedMin: 6, name: 'Attendance Records' },
    { collection: 'video-classes', expectedMin: 4, name: 'Video Classes' },
    { collection: 'courses', expectedMin: 2, name: 'Curriculum Courses' },
    { collection: 'progress', expectedMin: 2, name: 'Student Progress Records' },
    { collection: 'daily-puzzles', expectedMin: 5, name: 'Daily Tactical Puzzles' },
    { collection: 'puzzle-attempts', expectedMin: 20, name: 'Leaderboard Puzzle Attempts' },
    { collection: 'games', expectedMin: 4, name: 'Games Explorer Games' },
    { collection: 'game-reviews', expectedMin: 1, name: 'Coach Game Reviews' },
    { collection: 'tournaments', expectedMin: 2, name: 'Tournaments' },
    { collection: 'one-on-one-sessions', expectedMin: 1, name: '1-on-1 Private Sessions' },
    { collection: 'coach-availability', expectedMin: 1, name: 'Coach Booking Schedules' },
    { collection: 'notifications', expectedMin: 3, name: 'Student Notifications' },
  ]

  let passed = 0
  let failed = 0

  for (const c of checks) {
    try {
      const res = await payload.find({
        collection: c.collection as any,
        limit: 100,
        depth: 0,
      })

      if (res.totalDocs >= c.expectedMin) {
        console.log(`  ✅ [PASS] ${c.name}: Found ${res.totalDocs} (Minimum: ${c.expectedMin})`)
        passed++
      } else {
        console.log(`  ❌ [FAIL] ${c.name}: Found ${res.totalDocs} (Expected at least: ${c.expectedMin})`)
        failed++
      }
    } catch (e: any) {
      console.log(`  ❌ [ERROR] ${c.name}: ${e.message}`)
      failed++
    }
  }

  // ----------------------------------------------------
  // Verify Specific Relationships & Content
  // ----------------------------------------------------
  console.log('\n🔗 Verifying Interconnected Data Relationships...')

  // Check Courses have modules with lessons
  const courses = await payload.find({ collection: 'courses', limit: 1, depth: 1 })
  if (courses.docs[0]?.modules && courses.docs[0].modules.length > 0) {
    console.log(`  ✅ [PASS] Course Modules: "${courses.docs[0].title}" has ${courses.docs[0].modules.length} modules`)
    passed++
  } else {
    console.log('  ❌ [FAIL] Course Modules: First course has no modules populated')
    failed++
  }

  // Check Tournament has player standings
  const tournaments = await payload.find({ collection: 'tournaments', limit: 5 })
  const tourneyWithPlayers = tournaments.docs.find((t: any) => t.players && t.players.length > 0)
  if (tourneyWithPlayers && tourneyWithPlayers.players) {
    console.log(`  ✅ [PASS] Tournament Standings: "${tourneyWithPlayers.name}" has ${tourneyWithPlayers.players.length} players`)
    passed++
  } else {
    console.log('  ❌ [FAIL] Tournament Standings: No tournament found with player standings')
    failed++
  }

  // Check Game Reviews have students & games
  const reviews = await payload.find({ collection: 'game-reviews', limit: 5, depth: 1 })
  if (reviews.docs.length >= 2 && reviews.docs[0].student && reviews.docs[0].game) {
    console.log(`  ✅ [PASS] Game Reviews: Found ${reviews.docs.length} reviews properly linked to students & games`)
    passed++
  } else {
    console.log('  ❌ [FAIL] Game Reviews: Reviews missing student or game link')
    failed++
  }

  console.log('\n--------------------------------------------------')
  console.log(`VERIFICATION RESULT: ${passed} Passed, ${failed} Failed`)
  console.log('--------------------------------------------------\n')

  if (failed > 0) {
    process.exit(1)
  }
  process.exit(0)
}

verifyDemoData().catch((err) => {
  console.error('❌ Verification script crashed:', err)
  process.exit(1)
})
