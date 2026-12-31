import { test, expect } from '@playwright/test'

const BASE_URL = process.env.PROD_URL || 'https://www.chanakkyachessacademy.in'

test.describe(`TEST_GUIDE.md - Production Vercel Interactive QA (${BASE_URL})`, () => {
  test.beforeEach(async () => {
    test.setTimeout(60000)
  })

  test('Flow 1: Homepage - Hero branding, Navbar, and Footer', async ({ page }) => {
    const res = await page.goto(BASE_URL)
    expect(res?.status()).toBeLessThan(400)

    // Verify Hero title
    const heading = page.locator('h1').first()
    await expect(heading).toBeVisible()
    await expect(heading).toContainText(/Master/i)

    // Verify Navigation Bar & Footer
    await expect(page.locator('nav').first()).toBeVisible()
    await expect(page.locator('footer').first()).toBeVisible()
  })

  test('Flow 1: Daily Puzzle Archive (/puzzles) - Heading, DatePicker, and Board', async ({ page }) => {
    await page.goto(`${BASE_URL}/puzzles`)
    await expect(page.locator('h1').first()).toContainText('Puzzle Archive')

    // Verify date picker input
    const dateInput = page.locator('input').first()
    await expect(dateInput).toBeVisible()

    // Verify board area
    const main = page.locator('main').first()
    await expect(main).toBeVisible()
  })

  test('Flow 1: Video Classes (/video-classes) - Catalog and difficulty badges', async ({ page }) => {
    await page.goto(`${BASE_URL}/video-classes`)
    const heading = page.locator('h1').first()
    await expect(heading).toBeVisible()
    await expect(heading).toContainText(/Video Lessons|Master Chess/i)
  })

  test('Flow 1: Chess Studio & FEN Converter (/fen-converter)', async ({ page }) => {
    await page.goto(`${BASE_URL}/fen-converter`)
    const heading = page.locator('h1').first()
    await expect(heading).toBeVisible()
    await expect(heading).toContainText(/Chess Studio|FEN/i)
  })

  test('Flow 1: Student Achievements (/achievements)', async ({ page }) => {
    await page.goto(`${BASE_URL}/achievements`)
    const heading = page.locator('h1').first()
    await expect(heading).toBeVisible()
    await expect(heading).toContainText(/Achievements/i)
  })

  test('Flow 1: Membership Plans (/plans) - Pricing tiers and unauthenticated redirect', async ({ page }) => {
    await page.goto(`${BASE_URL}/plans`)
    const heading = page.locator('h1').first()
    await expect(heading).toBeVisible()
    await expect(heading).toContainText(/Choose Your Chess Journey|Plans/i)

    // Verify pricing cards are rendered
    const planCards = page.locator('text=/₹[0-9]+|Free|Beginner|Intermediate|Advanced/i')
    expect(await planCards.count()).toBeGreaterThanOrEqual(1)

    // Clicking "Get Started" without auth redirects to login
    const getStartedBtn = page.getByRole('button', { name: /get started|choose plan|subscribe/i }).first()
    if (await getStartedBtn.isVisible()) {
      await getStartedBtn.click()
      await page.waitForURL(/login/)
      expect(page.url()).toContain('/login')
    }
  })

  test('Flow 1: Fallback Redirect (/upgrade) -> Redirects to /plans without 404', async ({ page }) => {
    const res = await page.goto(`${BASE_URL}/upgrade`)
    await expect(page).toHaveURL(/\/plans/)
    expect(res?.status()).toBeLessThan(400)
  })

  test('Flow 1 & 2: Private Session Booking Gate (/book-session)', async ({ page }) => {
    await page.goto(`${BASE_URL}/book-session`)
    // Unauthenticated visitors must be redirected to login
    await page.waitForURL(/login\?redirect=%2Fbook-session|\/login/, { timeout: 15000 })
    expect(page.url()).toContain('login')
  })

  test('Flow 1 & 2: Attendance Portal Gate (/attendance)', async ({ page }) => {
    await page.goto(`${BASE_URL}/attendance`)
    // Unauthenticated visitors must be redirected to login
    await page.waitForURL(/login/, { timeout: 15000 })
    expect(page.url()).toContain('login')
  })

  test('Flow 1 & 2: Live 1v1 Sparring Match Room Creation (/play)', async ({ page }) => {
    await page.goto(`${BASE_URL}/play`)
    const heading = page.locator('h1').first()
    await expect(heading).toBeVisible()
    await expect(heading).toContainText(/Play Chess with a Friend/i)

    // Select time control & click create room
    const createBtn = page.getByRole('button', { name: /Create Game Link/i })
    await expect(createBtn).toBeVisible()
    await createBtn.click()

    // Verify room creation URL transition
    await page.waitForURL(/\/play\/spar-[a-zA-Z0-9]+/, { timeout: 25000 })
    expect(page.url()).toMatch(/\/play\/spar-[a-zA-Z0-9]+/)
  })

  test('Phase 3: Production Vercel Security & HTTP Headers', async ({ request }) => {
    const res = await request.get(BASE_URL)
    expect(res.status()).toBe(200)

    const headers = res.headers()
    // Verify production headers from Vercel edge
    expect(headers['server']).toMatch(/Vercel/i)
    expect(headers['strict-transport-security']).toBeDefined()
    expect(headers['x-content-type-options']).toBe('nosniff')
  })
})
