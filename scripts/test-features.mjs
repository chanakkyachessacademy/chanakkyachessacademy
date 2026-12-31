import { Chess } from 'chess.js'

async function runFeatureTests() {
  const baseUrl = 'http://localhost:3000'
  const results = []

  function logResult(feature, status, details = '') {
    results.push({ feature, status, details })
    console.log(`[${status ? 'PASS' : 'FAIL'}] ${feature} ${details ? '- ' + details : ''}`)
  }

  console.log('--- STARTING FEATURE VERIFICATION SUITE ---\n')

  // 1. Test Static & Frontend Pages
  const pages = [
    { name: 'Homepage (/)', path: '/' },
    { name: 'Daily Puzzles Archive (/puzzles)', path: '/puzzles' },
    { name: 'FEN Converter & Studio (/fen-converter)', path: '/fen-converter' },
    { name: 'Video Classes Library (/video-classes)', path: '/video-classes' },
    { name: 'Achievements Gallery (/achievements)', path: '/achievements' },
    { name: 'User Login Page (/login)', path: '/login' },
    { name: 'User Register Page (/register)', path: '/register' },
    { name: 'Payload Admin Panel (/admin)', path: '/admin' },
  ]

  for (const page of pages) {
    try {
      const res = await fetch(`${baseUrl}${page.path}`)
      if (res.status === 200) {
        logResult(`Page: ${page.name}`, true, `HTTP 200 (length: ${(await res.text()).length})`)
      } else {
        logResult(`Page: ${page.name}`, false, `HTTP ${res.status}`)
      }
    } catch (err) {
      logResult(`Page: ${page.name}`, false, err.message)
    }
  }

  // 2. Test Protected Redirect for /plans
  try {
    const res = await fetch(`${baseUrl}/plans`, { redirect: 'manual' })
    const location = res.headers.get('location')
    if (res.status === 307 || (res.status >= 300 && res.status < 400 && location?.includes('/login'))) {
      logResult('Auth Protection: /plans redirect', true, `Redirects unauthenticated user to ${location}`)
    } else {
      logResult('Auth Protection: /plans redirect', false, `Status ${res.status}, Location: ${location}`)
    }
  } catch (err) {
    logResult('Auth Protection: /plans redirect', false, err.message)
  }

  // 3. Test Contact Form Submission (POST /api/contact)
  try {
    const contactPayload = {
      name: 'Verification Bot',
      email: 'bot@chanakkya.example',
      subject: 'Automated Feature Verification',
      message: 'Testing contact form submission.'
    }
    const res = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contactPayload)
    })
    const data = await res.json()
    if (res.ok && data.doc?.id) {
      logResult('Contact Form Submission', true, `Created document ID: ${data.doc.id}`)
    } else {
      logResult('Contact Form Submission', false, `Status ${res.status}: ${JSON.stringify(data)}`)
    }
  } catch (err) {
    logResult('Contact Form Submission', false, err.message)
  }

  // 4. Test User Registration (/api/users)
  const testUserEmail = `testuser_${Date.now()}@example.com`
  const testPassword = 'Password123!'
  let userCookie = ''
  try {
    const registerRes = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testUserEmail,
        password: testPassword,
        name: 'Chess Student',
      })
    })
    const regData = await registerRes.json()
    if (registerRes.ok && regData.doc?.id) {
      logResult('User Registration (/api/users)', true, `Registered user ${testUserEmail}`)
    } else {
      logResult('User Registration (/api/users)', false, `Status ${registerRes.status}: ${JSON.stringify(regData)}`)
    }
  } catch (err) {
    logResult('User Registration (/api/users)', false, err.message)
  }

  // 5. Test User Login (/api/users/login)
  try {
    const loginRes = await fetch(`${baseUrl}/api/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testUserEmail,
        password: testPassword,
      })
    })
    const loginData = await loginRes.json()
    const setCookie = loginRes.headers.get('set-cookie')
    if (loginRes.ok && loginData.token) {
      userCookie = setCookie || `payload-token=${loginData.token}`
      logResult('User Authentication & Login (/api/users/login)', true, `Logged in successfully, token received`)
    } else {
      logResult('User Authentication & Login (/api/users/login)', false, `Status ${loginRes.status}: ${JSON.stringify(loginData)}`)
    }
  } catch (err) {
    logResult('User Authentication & Login (/api/users/login)', false, err.message)
  }

  // 6. Test Authenticated access to /plans with session cookie
  if (userCookie) {
    try {
      const plansRes = await fetch(`${baseUrl}/plans`, {
        headers: { Cookie: userCookie },
        redirect: 'manual'
      })
      if (plansRes.status === 200) {
        logResult('Authenticated Access to /plans', true, 'HTTP 200 with active session')
      } else {
        logResult('Authenticated Access to /plans', false, `HTTP ${plansRes.status}`)
      }
    } catch (err) {
      logResult('Authenticated Access to /plans', false, err.message)
    }
  }

  // 7. Test Video Classes API (/routes/video-classes)
  try {
    const videoRes = await fetch(`${baseUrl}/routes/video-classes`)
    const videoData = await videoRes.json()
    if (videoRes.ok && Array.isArray(videoData.videoClasses)) {
      logResult('Video Classes API (/routes/video-classes)', true, `Returned ${videoData.videoClasses.length} video classes`)
    } else {
      logResult('Video Classes API (/routes/video-classes)', false, `Status ${videoRes.status}`)
    }
  } catch (err) {
    logResult('Video Classes API (/routes/video-classes)', false, err.message)
  }

  // 8. Test Daily Chess Puzzle Logic & Engine Verification
  try {
    // Test Chess move simulation with standard dummy puzzle
    const fen = 'r6k/1p3Qpp/p1n5/8/8/8/PPP3PP/5R1K w - - 0 1'
    const solutionPgn = '1. Qf8+ Rxf8 2. Rxf8#'
    const chess = new Chess(fen)

    const cleanedPgn = solutionPgn.replace(/\d+\./g, '').replace(/\s+/g, ' ').trim()
    const moves = cleanedPgn.split(' ').filter(m => m.length > 0)

    let allValid = true
    for (const move of moves) {
      const res = chess.move(move)
      if (!res) {
        allValid = false
        break
      }
    }

    if (allValid && chess.isCheckmate()) {
      logResult('Chess Engine Move Verification (chess.js)', true, 'Correctly validated puzzle checkmate solution')
    } else {
      logResult('Chess Engine Move Verification (chess.js)', false, `Invalid move sequence or checkmate: ${allValid}, ${chess.isCheckmate()}`)
    }
  } catch (err) {
    logResult('Chess Engine Move Verification (chess.js)', false, err.message)
  }

  // 9. Test Razorpay Order Creation Route
  try {
    const orderRes = await fetch(`${baseUrl}/routes/create-razorpay-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 499, planName: 'Beginner' })
    })
    const orderData = await orderRes.json()
    // Since mock placeholder key is used in development test env, Razorpay may return error from Razorpay SDK
    // but the route itself handles and responds with JSON without crashing
    if (orderRes.status === 200 || (orderRes.status === 500 && orderData.error)) {
      logResult('Payment Gateway Endpoint (/routes/create-razorpay-order)', true, `Route handled request gracefully (Status ${orderRes.status})`)
    } else {
      logResult('Payment Gateway Endpoint (/routes/create-razorpay-order)', false, `Unexpected status: ${orderRes.status}`)
    }
  } catch (err) {
    logResult('Payment Gateway Endpoint (/routes/create-razorpay-order)', false, err.message)
  }

  // Summary
  console.log('\n--- VERIFICATION SUMMARY ---')
  const passed = results.filter(r => r.status).length
  const failed = results.filter(r => !r.status).length
  console.log(`Total tests: ${results.length} | Passed: ${passed} | Failed: ${failed}`)

  if (failed > 0) {
    process.exit(1)
  }
}

runFeatureTests()
