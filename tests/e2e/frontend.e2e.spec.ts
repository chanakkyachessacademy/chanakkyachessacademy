import { test, expect } from '@playwright/test'

test.use({ baseURL: process.env.QA_TARGET_ORIGIN || 'http://localhost:3000' })

test.describe('Frontend', () => {
  test('can go on homepage and verify hero and branding', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' })

    const heading = page.locator('h1').first()
    await expect(heading).toContainText(/Master|Grandmaster|Forge/i)
  })

  test('can navigate to puzzle archive', async ({ page }) => {
    await page.goto('/puzzles', { waitUntil: 'domcontentloaded' })
    const heading = page.locator('h1').first()
    await expect(heading).toContainText('Puzzle Archive')
  })

  test('can navigate to FEN converter and chess studio', async ({ page }) => {
    await page.goto('/fen-converter', { waitUntil: 'domcontentloaded' })
    const heading = page.locator('h1').first()
    await expect(heading).toContainText('Board Editor & Position Analysis')
  })

  test('can view video classes page', async ({ page }) => {
    await page.goto('/video-classes', { waitUntil: 'domcontentloaded' })
    const heading = page.locator('h1').first()
    await expect(heading).toContainText('Master Chess with Video Lessons')
  })

  test('can view student achievements page', async ({ page }) => {
    await page.goto('/achievements', { waitUntil: 'domcontentloaded' })
    const heading = page.locator('h1').first()
    await expect(heading).toContainText('Student Achievements')
  })

  test('attendance page redirects unauthenticated visitors to login', async ({ page }) => {
    await page.goto('/attendance', { waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('button', { name: /sign in to account/i })).toBeVisible({ timeout: 20000 })
    await expect(page).toHaveURL(url => url.pathname === '/login' && url.searchParams.get('redirect') === '/attendance', { timeout: 15000 })
  })

  test('can view membership plans page', async ({ page }) => {
    await page.goto('/plans', { waitUntil: 'domcontentloaded' })
    const heading = page.locator('h1').first()
    await expect(heading).toContainText('Invest in Your Chess Excellence')
  })

  test('navigating to /upgrade redirects to /plans without 404', async ({ page }) => {
    const response = await page.goto('/upgrade', { waitUntil: 'domcontentloaded' })
    await expect(page).toHaveURL(/plans/)
    expect(response?.status()).toBeLessThan(400)
  })

  test('can view live 1-on-1 match play lobby', async ({ page }) => {
    await page.goto('/play', { waitUntil: 'domcontentloaded' })
    const heading = page.locator('h1').first()
    await expect(heading).toContainText('Play Chess with a Friend')
  })
})
