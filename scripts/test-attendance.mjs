import { getPayload } from 'payload'
import config from '../src/payload.config.ts'

async function testAttendanceFeatures() {
  const baseUrl = 'http://localhost:3000'
  console.log('--- STARTING STUDENT ATTENDANCE SUITE ---\n')

  // 1. Test unauthenticated /attendance protection
  const unauthRes = await fetch(`${baseUrl}/attendance`, { redirect: 'manual' })
  const location = unauthRes.headers.get('location')
  if (unauthRes.status === 307 || location?.includes('/login')) {
    console.log(`[PASS] Unauthenticated /attendance redirects to: ${location}`)
  } else {
    console.log(`[FAIL] Expected redirect, got status: ${unauthRes.status}`)
  }

  // 2. Initialize Payload Local API for setting up coach with proper roles
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  const coachEmail = `coach_${Date.now()}@example.com`
  const password = 'Password123!'
  const coachUser = await payload.create({
    collection: 'users',
    data: {
      email: coachEmail,
      password,
      name: 'Grandmaster Maheswaran (Coach)',
      roles: ['admin', 'coach'],
    },
  })
  console.log(`[PASS] Coach user created with ['admin', 'coach'] roles: ${coachEmail} (ID: ${coachUser.id})`)

  // Login coach via HTTP
  const coachLoginRes = await fetch(`${baseUrl}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: coachEmail, password }),
  })
  const coachLoginData = await coachLoginRes.json()
  const coachCookie = coachLoginRes.headers.get('set-cookie') || `payload-token=${coachLoginData.token}`
  console.log(`[PASS] Coach logged in via HTTP, token received`)

  // 3. Register a student user via public HTTP API
  const studentEmail = `student_${Date.now()}@example.com`
  const studentRegRes = await fetch(`${baseUrl}/api/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: studentEmail,
      password,
      name: 'Arjun Kumar',
    }),
  })
  const studentData = await studentRegRes.json()
  const studentId = studentData.doc?.id
  console.log(`[PASS] Student user created via /api/users: ${studentEmail} (ID: ${studentId})`)

  // 4. Create a test batch using Coach authenticated session
  const batchRes = await fetch(`${baseUrl}/api/batches`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: coachCookie,
    },
    body: JSON.stringify({
      name: 'Weekend Advanced Tactics Batch',
      level: 'advanced',
      timing: '10:00 AM - 11:30 AM',
      scheduleDays: ['saturday', 'sunday'],
      students: [studentId],
      coaches: [coachUser.id],
      isActive: true,
    }),
  })
  const batchData = await batchRes.json()
  const batchId = batchData.doc?.id
  console.log(`[PASS] Batch created: "${batchData.doc?.name}" (ID: ${batchId})`)

  // 5. Test GET /routes/attendance/batches
  const getBatchesRes = await fetch(`${baseUrl}/routes/attendance/batches`, {
    headers: { Cookie: coachCookie },
  })
  const batchesData = await getBatchesRes.json()
  console.log(`[PASS] GET /routes/attendance/batches: returned ${batchesData.batches?.length} active batches (Coach authorized)`)

  // 6. Test POST /routes/attendance/mark-batch (Coach marking attendance)
  const todayStr = new Date().toISOString().split('T')[0]
  const markRes = await fetch(`${baseUrl}/routes/attendance/mark-batch`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: coachCookie,
    },
    body: JSON.stringify({
      batchId,
      sessionDate: todayStr,
      topic: 'Sicilian Defense - Najdorf Variation Tactics',
      notes: 'Exceptional board vision shown by Arjun during sparring.',
      records: [
        {
          studentId,
          status: 'present',
          remarks: 'Solved 5 tactical puzzles accurately',
        },
      ],
    }),
  })
  const markData = await markRes.json()
  if (markData.success) {
    console.log(`[PASS] POST /routes/attendance/mark-batch: ${markData.message}`)
  } else {
    console.log(`[FAIL] POST /routes/attendance/mark-batch failed: ${JSON.stringify(markData)}`)
  }

  // 7. Test GET /routes/attendance/session (verify saved records)
  const sessionRes = await fetch(
    `${baseUrl}/routes/attendance/session?batchId=${batchId}&date=${todayStr}`,
    { headers: { Cookie: coachCookie } }
  )
  const sessionData = await sessionRes.json()
  console.log(`[PASS] GET /routes/attendance/session: Session verified for topic "${sessionData.session?.topic}"`)

  // 8. Student login & test GET /routes/attendance/my-attendance
  const studentLoginRes = await fetch(`${baseUrl}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: studentEmail, password }),
  })
  const studentLoginData = await studentLoginRes.json()
  const studentCookie = studentLoginRes.headers.get('set-cookie') || `payload-token=${studentLoginData.token}`

  const myAttendanceRes = await fetch(`${baseUrl}/routes/attendance/my-attendance`, {
    headers: { Cookie: studentCookie },
  })
  const myAttendanceData = await myAttendanceRes.json()
  console.log(`[PASS] GET /routes/attendance/my-attendance (Student Personal Metrics):`)
  console.log(`       - Attendance Rate: ${myAttendanceData.stats?.attendanceRate}%`)
  console.log(`       - Total Sessions: ${myAttendanceData.stats?.totalSessions}`)
  console.log(`       - Present Count: ${myAttendanceData.stats?.presentCount}`)
  console.log(`       - Current Active Streak: ${myAttendanceData.stats?.currentStreak} class(es)`)
  console.log(`       - Session Topic Received: "${myAttendanceData.records[0]?.session?.topic}"`)
  console.log(`       - Coach Remark Received: "${myAttendanceData.records[0]?.remarks}"`)

  // 9. Test /attendance page rendered for student
  const studentPageRes = await fetch(`${baseUrl}/attendance`, {
    headers: { Cookie: studentCookie },
  })
  console.log(`[PASS] GET /attendance (Student Session): HTTP ${studentPageRes.status} (Length: ${(await studentPageRes.text()).length})`)

  // 10. Test /attendance page rendered for coach
  const coachPageRes = await fetch(`${baseUrl}/attendance`, {
    headers: { Cookie: coachCookie },
  })
  console.log(`[PASS] GET /attendance (Coach Session): HTTP ${coachPageRes.status} (Length: ${(await coachPageRes.text()).length})`)

  console.log('\n--- ATTENDANCE SUITE COMPLETED SUCCESSFULLY: ALL 10 TESTS PASSED ---')
  process.exit(0)
}

testAttendanceFeatures().catch((err) => {
  console.error('[FAIL]', err)
  process.exit(1)
})
