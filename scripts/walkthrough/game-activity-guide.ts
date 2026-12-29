import { expect } from '@playwright/test'
import type { Page } from 'playwright'
import { blocked, pass } from './context'
import type { GuideCheck } from './expanded-guide'

const checks: GuideCheck[] = []
const external = '/games/external'
const dashboard = '/coach/activity'
function add(
  role: 'student' | 'coach',
  route: string,
  title: string,
  action: string,
  expected: string,
  check: (page: Page) => Promise<void>,
) {
  checks.push({
    id: '65-' + (checks.length + 1),
    role,
    route,
    title,
    action,
    expected,
    evidence:
      'Record the visible outcome with the role and route. Use today’s disposable game activity fixtures.',
    run: async (run) => {
      if (!run.fixtures.has('DISPOSABLE_DATA'))
        return blocked(
          'Use a disposable walkthrough database and run pnpm exec tsx scripts/walkthrough/seed-game-activity.ts today.',
        )
      const page = await run.visit(route, role)
      await check(page)
      return pass(expected)
    },
  })
}
add(
  'student',
  '/games',
  'Find external games',
  'In Games Explorer, select Review Chess.com or Lichess games.',
  'The external review page shows Daily playing streak.',
  async (p) => {
    await p.getByRole('link', { name: 'Review Chess.com or Lichess games' }).click()
    await expect(p.getByRole('heading', { name: 'Daily playing streak' })).toBeVisible({
      timeout: 30000,
    })
  },
)
for (const [provider, label, username] of [
  ['lichess', 'Lichess', 'aarav_demo'],
  ['chess-com', 'Chess.com', 'aarav_plays'],
] as const) {
  add(
    'student',
    external,
    'Confirm the saved ' + label + ' account',
    'Choose ' + label + ', verify ' + username + ', save the same profile and reload.',
    'The ' + label + ' username persists and the five-day streak is unchanged.',
    async (p) => {
      const select = p.getByLabel('Provider')
      const choose = async () => {
        await select.selectOption(provider)
        await expect(p.getByLabel('Public username')).toHaveValue(username, { timeout: 1500 })
      }
      await expect(choose).toPass({ timeout: 20000 })
      await p.getByRole('button', { name: 'Save profile', exact: true }).click()
      await expect(p.getByText('Profile saved.', { exact: true })).toBeVisible({ timeout: 30000 })
      await p.reload({ waitUntil: 'domcontentloaded' })
      await p.locator('html[data-app-ready="true"]').waitFor({ state: 'attached' })
      await expect(choose).toPass({ timeout: 20000 })
      await expect(p.getByText(/3 games today · 5 days running/)).toBeVisible()
    },
  )
  add(
    'student',
    external,
    'Replay the ' + label + ' example',
    'Choose ' +
      label +
      ', select Saved game history and open the first game. Advance one move, then go back.',
    'The ' + label + ' replay advances and returns to its starting position.',
    async (p) => {
      await p.getByLabel('Provider').selectOption(provider)
      await p.getByRole('button', { name: 'Saved game history' }).click()
      await p
        .getByRole('button', { name: /moves$/ })
        .first()
        .click()
      const previous = p.getByRole('button', { name: 'Previous move', exact: true })
      await expect(previous).toBeDisabled()
      await p.getByRole('button', { name: 'Next move', exact: true }).click()
      await expect(previous).toBeEnabled()
      await previous.click()
      await expect(previous).toBeDisabled()
    },
  )
}
add(
  'coach',
  '/coach',
  'Open Game Activity',
  'Use the coach menu to open Game Activity. Read the three summary cards.',
  'Three linked students, two who played today and one with no games in three days.',
  async (p) => {
    await p.locator('a[href="/coach/activity"]:visible').first().click()
    await expect(p.getByRole('heading', { name: 'Game activity' })).toBeVisible()
    for (const [name, total] of [
      ['Linked students', '3'],
      ['Played today', '2'],
      ['No games in 3 days', '1'],
    ]) {
      await expect(p.getByText(name, { exact: true }).locator('..').locator('strong')).toHaveText(
        total,
      )
    }
  },
)
add(
  'coach',
  dashboard,
  'Check the combined streak',
  'Locate Aarav Mehta and compare both profile names, today, seven days, streak, best and results with the student view.',
  'Aarav has 3 games today and a 5-day streak. A day played on both sites counts once.',
  async (p) => {
    const row = p.getByRole('row').filter({ hasText: 'Aarav Mehta' })
    await expect(row).toContainText('aarav_demo')
    await expect(row).toContainText('aarav_plays')
    const cells = row.locator('td')
    await expect(cells.nth(1)).toHaveText('3')
    await expect(cells.nth(2).locator('span')).toHaveText(['1', '0', '2', '3', '1', '2', '3'])
    await expect(cells.nth(3)).toHaveText('5d')
    await expect(cells.nth(4)).toHaveText('5d')
    await expect(cells.nth(5)).toHaveText('8 / 4 / 0')
  },
)
add(
  'coach',
  dashboard,
  'Separate a missed practice from an unlinked account',
  'Compare Diya Nair and Meera Iyer in the roster.',
  'Diya is inactive for three days. Meera needs a profile and has no inactivity flag.',
  async (p) => {
    await expect(p.getByRole('row').filter({ hasText: 'Diya Nair' })).toContainText(
      'Inactive for 3 days',
    )
    const meera = p.getByRole('row').filter({ hasText: 'Meera Iyer' })
    await expect(meera).toContainText('No profile saved')
    await expect(meera).not.toContainText('Inactive for 3 days')
  },
)
add(
  'student',
  external,
  'Protect the coach roster',
  'As the student, open /coach/activity directly.',
  'The student leaves the coach page without seeing another student’s activity.',
  async (p) => {
    await p.goto(new URL(dashboard, p.url()).href)
    await expect(p).toHaveURL(/\/(dashboard|login)(\?|$)/)
    await expect(p.getByText('Diya Nair', { exact: true })).toHaveCount(0)
  },
)
export const gameActivityModule = {
  number: 65,
  title: 'Daily game activity and playing streaks',
  category: 'coach',
  role: 'coach' as const,
  checks,
}
