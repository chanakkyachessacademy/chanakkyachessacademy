import { expect } from '@playwright/test'
import type { Page } from 'playwright'
import { createHash } from 'node:crypto'
import { academySamples } from './academy-fixtures'
import { base, credentials, MissingFixture, pass, verify, type Check } from './context'

const headers = { Origin: base }

async function find(page: Page, collection: string, field: string, value: string) {
  const response = await page.request.get('/api/' + collection, {
    headers, params: { ['where[' + field + '][equals]']: value, depth: 0, limit: 2 },
  })
  verify(response.ok(), `Could not read the ${collection} journey fixture.`)
  const { docs } = await response.json()
  verify(docs.length <= 1, `More than one matching fixture in ${collection}.`)
  return docs[0]
}

async function chooseRelationship(page: Page, field: string, label: string) {
  const control = page.locator(`#field-${field}`).getByRole('combobox')
  await control.fill(label)
  await page.getByRole('option', { name: label, exact: true }).click()
}

export const connectedAcademyJourney: Check = async (run) => {
  if (!run.fixtures.has('DISPOSABLE_DATA') || !run.fixtures.has('MAIL_CAPTURE'))
    throw new MissingFixture('The connected journey needs disposable data and local mail capture.')
  const name = run.name + '-journey'
  const studentName = 'Journey student ' + run.name
  const email = 'walkthrough-' + name + '@example.invalid'
  const title = 'CMS academy enrollment ' + run.name
  const admin = await run.page('admin')
  const browser = admin.context().browser()
  verify(browser, 'No browser is available for the academy journey.')
  const context = await browser.newContext({ baseURL: base })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  const password = createHash('sha256').update(email + ':academy disposable QA').digest('hex').slice(0, 24) + 'aA1!'
  try {
    let student = await find(admin, 'users', 'email', email)
    if (!student) {
      await page.goto('/register', { waitUntil: 'domcontentloaded' })
      const form = page.locator('form').filter({ has: page.locator('#confirmPassword') })
      await form.locator('#name').fill(studentName)
      await form.locator('#email').fill(email)
      await form.locator('#password').fill(password)
      await form.locator('#confirmPassword').fill(password)
      await form.getByRole('button', { name: /join academy now/i }).click()
      await page.waitForURL(url => url.pathname === '/login' && url.searchParams.get('success') === 'true')
      student = await find(admin, 'users', 'email', email)
    }
    verify(student?.roles.length === 1 && student.roles[0] === 'user', 'The new account did not have the Student role.')
    const coach = await find(admin, 'users', 'email', credentials('coach').email)
    const branch = await find(admin, 'branches', 'name', academySamples.branch)
    if (!coach || !branch) throw new MissingFixture('Seed the coach and academy branch.')
    await run.visit('/admin/collections/branches/' + branch.id, 'admin')
    await expect(admin.locator('#field-name')).toHaveValue(branch.name)

    let batch = await find(admin, 'batches', 'name', title)
    await run.visit('/admin/collections/batches/' + (batch?.id ?? 'create'), 'admin')
    const unchanged = batch?.branch === branch.id && batch.coaches?.includes(coach.id) && batch.students?.includes(student.id)
    if (!unchanged) {
      await admin.locator('#field-name').fill(title)
      if (batch?.branch !== branch.id) await chooseRelationship(admin, 'branch', branch.name)
      if (!batch?.coaches?.includes(coach.id)) await chooseRelationship(admin, 'coaches', coach.name)
      if (!batch?.students?.includes(student.id)) await chooseRelationship(admin, 'students', studentName)
      await admin.getByRole('button', { name: 'Save', exact: true }).click()
    }
    await expect.poll(async () => {
      batch = await find(admin, 'batches', 'name', title)
      return batch?.isActive && batch.branch === branch.id && batch.coaches?.includes(coach.id) && batch.students?.includes(student.id)
    }).toBe(true)
    await run.visit('/admin/collections/batches/' + batch.id, 'admin')
    await expect(admin.locator('#field-students')).toContainText(studentName)
    await page.goto('/login', { waitUntil: 'domcontentloaded' })
    await page.locator('input[type="email"]').first().fill(email)
    await page.locator('input[type=password]').fill(password)
    await page.getByRole('button', { name: /sign in to account/i }).click()
    await expect(page).toHaveURL(base + '/dashboard')
    const batches = page.locator('section').filter({ has: page.getByRole('heading', { name: 'My Batches', exact: true }) })
    await expect(batches.getByRole('heading', { name: title, exact: false })).toBeVisible()
    const coachPage = await run.visit('/coach/schedule', 'coach')
    await coachPage.getByRole('button', { name: /^By Branch/ }).click()
    const branchSchedule = coachPage.locator('section').filter({ has: coachPage.getByRole('heading', { name: branch.name, exact: true }) })
    await expect(branchSchedule.getByText(title, { exact: true })).toBeVisible()
    return pass(`Admin saved batch ${batch.id} for ${branch.name} through the CMS, assigned its coach, and enrolled the registered Student. The Student saw the batch in My Batches and the assigned Coach saw it under the same branch.`)
  } finally {
    await context.close()
  }
}
