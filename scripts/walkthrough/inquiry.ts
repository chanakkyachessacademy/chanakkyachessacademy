import { expect } from '@playwright/test'
import { base, blocked, partial, pass, verify, type Check, type Run } from './context'

// The run tag is stable across restarts. Read through an authenticated admin context
// before posting so an interrupted acknowledgment cannot cause a duplicate inquiry.
async function findRecord(run: Run) {
  const admin = await run.page('admin')
  const email = 'walkthrough-' + run.name + '@example.invalid'
  const response = await admin.request.get('/api/contact', {
    headers: { Origin: base },
    params: { 'where[email][equals]': email, depth: 0, limit: 2 },
  })
  verify(response.ok(), 'Could not reconcile the disposable inquiry through the admin API.')
  const result = await response.json()
  verify(
    Array.isArray(result.docs) && result.docs.length <= 1,
    'Unexpected duplicate inquiry records.',
  )
  return { email, record: result.docs[0] }
}

export const inquiries: Record<string, Check> = {
  '11-3': async (run) => {
    if (!run.fixtures.has('MAIL_CAPTURE'))
      return blocked('Local development mail capture is unavailable.')
    const { email, record } = await findRecord(run)
    if (record) return partial('A prior inquiry for this run exists. Skipped duplicate submission.')
    const p = await run.visit('/#contact')
    const form = p.locator('#contact form')
    await form.locator('#name').fill('Walkthrough QA')
    await form.locator('#email').fill(email)
    await form.locator('#subject').fill('Walkthrough ' + run.name)
    await form.locator('#message').fill('Disposable local QA inquiry for the academy walkthrough.')
    const [response] = await Promise.all([
      p.waitForResponse((r) => r.url().endsWith('/api/contact') && r.request().method() === 'POST'),
      form.locator('button[type=submit]').click(),
    ])
    verify(response.ok(), 'Contact submission did not succeed.')
    await expect.poll(async () => Boolean((await findRecord(run)).record)).toBe(true)
    return pass(
      'Submitted the disposable inquiry through the homepage and verified one persisted record.',
    )
  },
  '11-4': async (run) => {
    if (!run.fixtures.has('MAIL_CAPTURE'))
      return blocked('Requires a captured inquiry in the current browser session.')
    const p = await run.page()
    if (!(await p.locator('#contact').count()))
      return blocked('Original post-submission work tab is unavailable after resume.')
    await expect(
      p
        .locator('#contact')
        .getByText(/thank you/i)
        .first(),
    ).toBeVisible()
    await p.getByRole('button', { name: /send another message/i }).click()
    for (const id of ['name', 'email', 'phone', 'subject', 'message']) {
      await expect(p.locator('#contact #' + id)).toHaveValue('')
    }
    return pass('Confirmation appeared and Send Another Message reopened an empty form.')
  },
  '11-5': async (run) => {
    if (!run.fixtures.has('MAIL_CAPTURE'))
      return blocked('Requires a disposable inquiry from the mail-capture flow.')
    const { record } = await findRecord(run)
    if (!record) return blocked('This run has no disposable inquiry to review.')
    const p = await run.visit(
      '/admin/collections/contact/' + encodeURIComponent(record.id),
      'admin',
    )
    await expect(p.getByLabel(/subject/i).first()).toHaveValue('Walkthrough ' + run.name)
    return pass(
      'Admin opened the disposable inquiry in Payload and verified the submitted subject.',
    )
  },
}
