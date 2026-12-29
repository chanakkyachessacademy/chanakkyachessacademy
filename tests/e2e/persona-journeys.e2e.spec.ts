import { test, expect } from '@playwright/test'

test.describe('TEST_GUIDE.md - Interactive Persona & Edge Case Testing', () => {
  test.beforeEach(async () => {
    test.setTimeout(60000)
  })
  test('Flow 1: Guest Homepage navigation, theme branding, and footer links', async ({ page }) => {
    await page.goto('http://localhost:3000')

    // 1. Verify Hero section & Branding
    await expect(page.locator('h1').first()).toBeVisible()
    const navigation = page.getByRole('navigation', { name: 'Primary Navigation' })
      .or(page.getByRole('button', { name: 'Open navigation menu' }))
    await expect(navigation.filter({ visible: true })).toBeVisible()

    // 2. Footer links
    const footer = page.locator('footer').first()
    await expect(footer).toBeVisible()
  })

  test('Flow 1: Daily Puzzle (/puzzles) - Archive heading, DatePicker, and board elements', async ({ page }) => {
    await page.goto('http://localhost:3000/puzzles')

    // Verify Puzzle Archive heading
    const heading = page.getByRole('heading', { name: /Puzzle Archive/i })
    await expect(heading).toBeVisible()

    // Verify DatePicker input
    const dateInput = page.locator('input').first()
    await expect(dateInput).toBeVisible()

    // Verify board coordinates / chess squares render
    const boardArea = page.locator('main').first()
    await expect(boardArea).toContainText(/[1-8]/)
  })

  test('Flow 1: Membership Plans (/plans) - Pricing tiers and unauthenticated redirect', async ({ page }) => {
    await page.goto('http://localhost:3000/plans')

    // Verify 3 tiers or plan cards
    const planCards = page.locator('text=/₹[0-9]+|Free|Beginner|Intermediate|Advanced/i')
    expect(await planCards.count()).toBeGreaterThanOrEqual(1)

    // Click "Get Started" or subscribe button
    const getStartedBtn = page.getByRole('button', { name: /get started|choose plan|subscribe/i }).first()
    if (await getStartedBtn.isVisible()) {
      await getStartedBtn.click()
      // Unauthenticated user should be redirected to login with redirect param
      await page.waitForURL(/login/)
      expect(page.url()).toContain('/login')
    }
  })

  test('Flow 1 & 2: Private Coaching Booking (/book-session) - Unauthenticated gate redirects to login', async ({ page }) => {
    await page.goto('http://localhost:3000/book-session')
    await expect(page).toHaveURL(/\/login\?redirect=%2Fdashboard%2Fbook-session$/)
    await page.goto('http://localhost:3000/coach/schedule/branches')
    await expect(page).toHaveURL(/\/coach\/sign-in\?redirect=%2Fcoach%2Fschedule%2Fbranches$/)
    await page.goto('http://localhost:3000/admin/branch-schedules')
    await expect(page).toHaveURL(/\/admin\/login\?redirect=%2Fadmin%2Fbranch-schedules$/)
  })

  test('Flow 1 & 2: Live 1v1 Chess Sparring Room Creation (/play)', async ({ page }) => {
    await page.goto('http://localhost:3000/play')

    // Select time control
    const timeBtn = page.getByRole('button', { name: /10 min|Standard rapid/i }).first()
    if (await timeBtn.isVisible()) {
      await timeBtn.click()
    }

    // Click "Create Game Link ⚡" button
    const createBtn = page.getByRole('button', { name: /Create Game Link/i })
    await expect(createBtn).toBeVisible()
    await createBtn.click()

    // Verify room creation URL transition or room link generated
    await page.waitForURL(/\/play\/spar-[a-zA-Z0-9]+/, { timeout: 30000 })
    expect(page.url()).toMatch(/\/play\/spar-[a-zA-Z0-9]+/)
  })

  test('Flow 2: Authenticated Student RBAC Journey (Dashboard access, Booking unlocked, Coach portal blocked)', async ({ page }) => {
    // 1. Log in as Student
    await page.goto('http://localhost:3000/login')
    await page.fill('input[type="email"]', 'arjun.kumar@gmail.com')
    await page.fill('input[type="password"]', 'Student@2026')
    await page.click('button[type="submit"]')

    // 2. Student automatically lands on /dashboard
    await page.waitForURL(/\/dashboard/, { timeout: 20000 })
    expect(page.url()).toContain('/dashboard')
    await expect(page.getByRole('heading', { name: 'Student Dashboard' })).toBeVisible()

    // 3. Student can access /book-session without unauthenticated redirect
    await page.goto('http://localhost:3000/book-session')
    await expect(page).toHaveURL(/\/dashboard\/book-session$/)

    await page.goto('http://localhost:3000/coach/students')
    await expect(page).toHaveURL(/\/dashboard\?access=role$/)
    await expect(page.getByRole('status').filter({ hasText: 'different account role' })).toBeVisible()
    await page.goto('http://localhost:3000/admin/branch-schedules')
    await expect(page).toHaveURL(/\/dashboard\?access=role$/)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByText('Student menu', { exact: true }).locator('..').click()
    await expect(page.getByRole('link', { name: 'Academy Fees', exact: true })).toBeVisible()
  })

  test('Flow 3: Authenticated Coach RBAC Journey (Automatic routing to /coach & portal access)', async ({ page }) => {
    // 1. Log in as Coach
    await page.goto('http://localhost:3000/login')
    await page.fill('input[type="email"]', 'coach.maheswaran@chess.com')
    await page.fill('input[type="password"]', 'CoachFide@2026')
    await page.click('button[type="submit"]')

    // 2. Coach automatically routes to /coach
    await page.waitForURL(/\/coach/, { timeout: 20000 })
    expect(page.url()).toContain('/coach')

    // 3. Coach can access student management
    await page.goto('http://localhost:3000/coach/students')
    expect(page.url()).toContain('/coach/students')
    await page.goto('http://localhost:3000/dashboard/fees')
    await expect(page).toHaveURL(/\/coach\?access=role$/)
    await expect(page.getByRole('status').filter({ hasText: 'different account role' })).toBeVisible()
    const checkout = await page.request.post('http://localhost:3000/api/academy/checkout', {
      headers: { Origin: 'http://localhost:3000' },
      data: { kind: 'fee', id: '521000000000000000000001' },
    })
    expect(checkout.status()).toBe(403)
    await page.goto('http://localhost:3000/admin')
    await expect(page).toHaveURL(/\/coach\?access=role$/)
    await page.goto('http://localhost:3000/coach/exhibitions')
    await expect(page.getByRole('heading', { name: 'Simultaneous exhibitions' })).toBeVisible()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByText('Coach menu', { exact: true }).locator('..').click()
    await expect(page.getByRole('link', { name: 'Attendance Hub', exact: true })).toBeVisible()
    await page.goto('http://localhost:3000/tournaments')
    await expect(page).toHaveURL(/\/tournaments$/)
  })

  test('Flow 3: Authenticated Admin RBAC Journey (Automatic routing to /admin)', async ({ page }) => {
    // 1. Log in as Admin
    await page.goto('http://localhost:3000/login')
    await page.fill('input[type="email"]', 'admin@maduraichess.com')
    await page.fill('input[type="password"]', 'ChessAdmin@2026')
    await page.click('button[type="submit"]')

    // 2. Admin automatically routes to /admin
    await page.waitForURL(/\/admin/, { timeout: 30000, waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible()
    await page.goto('http://localhost:3000/coach/attendance')
    await expect(page).toHaveURL(/\/admin\?access=role$/)
    await expect(page.getByRole('status').filter({ hasText: 'different account role' })).toBeVisible()
    await page.goto('http://localhost:3000/dashboard/guardian')
    await expect(page).toHaveURL(/\/admin\?access=role$/)
    await page.goto('http://localhost:3000/admin/branch-schedules')
    await expect(page.getByRole('heading', { name: 'Manage branch schedules' })).toBeVisible()
    await page.goto('http://localhost:3000/admin/tournament-pairings')
    await expect(page.getByRole('heading', { name: 'Tournament pairings' })).toBeVisible()
    await page.goto('http://localhost:3000/admin/exhibitions')
    await expect(page.getByRole('heading', { name: 'Simultaneous exhibitions' })).toBeVisible()
    await page.goto('http://localhost:3000/admin/ai-tools')
    await expect(page.getByRole('heading', { name: 'Admin AI Tools' })).toBeVisible()
  })

  test('Flow 4: Security & HTTP Headers validation', async ({ request }) => {
    const res = await request.get('http://localhost:3000')
    expect(res.status()).toBe(200)

    const headers = res.headers()
    // Verify security headers configured in Next.js config
    expect(headers['x-frame-options'] || headers['x-content-type-options']).toBeDefined()
  })
})
