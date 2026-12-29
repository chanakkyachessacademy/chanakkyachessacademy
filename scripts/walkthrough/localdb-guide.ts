import { expect } from '@playwright/test'
import type { Locator, Page, Route } from 'playwright'
import type { GuideCheck } from './expanded-guide'
import { base, blocked, credentials, pass, verify, type Role, type Run } from './context'

type Observe = (page: Page, run: Run) => Promise<void>
const viewports = [1280, 390] as const
const demo = 'CLIENT_DEMO'
const authHeaders = { Origin: base }
const attendance = '/coach/attendance'
const studentAttendance = '/dashboard/attendance'
const roster = '/coach/students'
const checkout = '**/api/academy/checkout'
const homeworkRoute = '**/routes/homework'
const saveAttendance = '**/routes/attendance/mark-batch'
const summary = (kind: string) => `**/routes/portal-summary?kind=${kind}`
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).filter({ visible: true }).first()
const text = (page: Page, value: string | RegExp) => page.getByText(value).filter({ visible: true }).first()

function module(number: number, title: string, category: string, role: Role) {
  const checks: GuideCheck[] = []
  return {
    number, title, category, role, checks,
    check(route: string, title: string, action: string, expected: string, observe: Observe, options: { width?: number; role?: Role } = {}) {
      const activeRole = options.role ?? role
      const width = options.width ?? 1280
      checks.push({
        id: `${number}-${checks.length + 1}`, title, action: `At ${width}px, open ${route}. ${action}`, expected, route, role: activeRole,
        evidence: 'Record the device feedback, the affected record state, and whether the server acknowledged the change.',
        run: async run => {
          if (!run.fixtures.has(demo)) return blocked('Requires the isolated seeded client demo.')
          const page = await run.page(activeRole)
          await page.setViewportSize({ width, height: 900 })
          await run.visit(route, activeRole)
          await observe(page, run)
          return pass(`${expected} Verified in Chromium at ${width}px.`)
        },
      })
    },
  }
}

function entries(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('ChessAcademyLocalDB')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    try {
      if (!db.objectStoreNames.contains('portalEntries')) return []
      return await new Promise<Array<{ key: string; kind: string; owner: string; data: Record<string, unknown> }>>((resolve, reject) => {
        const request = db.transaction('portalEntries').objectStore('portalEntries').getAll()
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    } finally { db.close() }
  })
}

async function rejectRoute(page: Page, pattern: string, use: () => Promise<void>, error = 'Simulated connection failure') {
  const handler = (route: Route) => route.fulfill({ status: 503, json: { error } })
  await page.route(pattern, handler)
  try { await use() } finally { await page.unroute(pattern, handler) }
}

async function dateForRecord(page: Page, dayOffset = 0) {
  const date = new Date(Date.now() + (150 + dayOffset + Math.floor(Math.random() * 1800)) * 86400000).toISOString().slice(0, 10)
  await page.locator('#attendance-date').fill(date)
  return date
}
function saveButton(page: Page) {
  return button(page, /save.*attendance|save & finalize/i)
}
async function markAttendance(page: Page, marker: string, dateOffset: number) {
  const date = await dateForRecord(page, dateOffset)
  const topic = page.locator('#attendance-topic')
  await expect(topic).toBeEnabled({ timeout: 20000 })
  await topic.fill(marker)
  await expect(saveButton(page)).toBeEnabled({ timeout: 20000 })
  await saveButton(page).click()
  return date
}
async function queueReady(page: Page) {
  const result = await page.request.get('/routes/attendance/batches', { headers: authHeaders })
  const body = await result.json()
  verify(result.ok() && body.queueAvailable, `The demo attendance queue was unavailable (HTTP ${result.status()}).`)
  const batch = body.batches.find((item: { students?: unknown[] }) => item.students?.length)
  verify(batch, 'The demo coach needs a batch with an enrolled student.')
  await page.locator('#attendance-batch').selectOption(batch.id)
  await expect(saveButton(page)).toBeEnabled({ timeout: 20000 })
}

const coach = module(56, 'LocalDB Coach attendance and sync', 'coaching', 'coach')
coach.check(attendance, 'A warm attendance roster loads while the network is unavailable', 'Load attendance, block the batch request, and reload.', 'Assigned batch options still arrive from the cached roster.', async page => {
  await queueReady(page)
  await expect.poll(async () => (await entries(page)).some(row => row.key === 'attendance-rosters')).toBe(true)
  await rejectRoute(page, '**/routes/attendance/batches', async () => {
    await page.reload()
    await expect(page.locator('#attendance-date')).toBeVisible()
    await expect(page.locator('select').first().locator('option')).not.toHaveCount(0)
  })
})
coach.check(attendance, 'Cached rosters omit student email addresses', 'Open a roster and inspect its browser snapshot.', 'The roster snapshot contains display names and IDs without contact email.', async page => {
  await queueReady(page)
  await expect.poll(async () => (await entries(page)).some(row => row.key === 'attendance-rosters')).toBe(true)
  const cached = (await entries(page)).find(row => row.key === 'attendance-rosters')
  verify(cached && !JSON.stringify(cached.data).includes('"email"'), 'A roster snapshot includes contact email.')
})
for (const [index, width] of viewports.entries()) {
  coach.check(attendance, `Offline attendance remains queued at ${width}px`, 'Load an assigned roster, go offline, and save marks.', 'Attendance shows Pending sync and stores a queued operation for the coach.', async page => {
    await queueReady(page)
    await page.context().setOffline(true)
    try {
      await markAttendance(page, `Offline attendance ${width}`, index)
      await expect(text(page, 'Saved on this device. Pending sync.')).toBeVisible()
      await expect.poll(async () => (await entries(page)).some(row => row.kind === 'attendance' && row.data.topic === `Offline attendance ${width}`)).toBe(true)
    } finally {
      await page.context().setOffline(false)
      await expect.poll(async () => (await entries(page)).some(row => row.kind === 'attendance' && row.data.topic === `Offline attendance ${width}`), { timeout: 25000 }).toBe(false)
    }
  }, { width })
}
coach.check(attendance, 'A failed sync preserves the operation across a reload', 'Reject the attendance upload, capture its ID, and reload the page.', 'The same queued operation remains available after reload.', async page => {
  await queueReady(page)
  await rejectRoute(page, saveAttendance, async () => {
    await markAttendance(page, 'Reload pending attendance', 3)
    await expect.poll(async () => (await entries(page)).find(row => row.data.topic === 'Reload pending attendance')?.data.attempts).toBe(1)
    const operation = (await entries(page)).find(row => row.data.topic === 'Reload pending attendance')?.data.operationId
    await page.reload()
    await expect.poll(async () => (await entries(page)).find(row => row.data.topic === 'Reload pending attendance')?.data.operationId).toBe(operation)
  })
})
coach.check(attendance, 'Sync now retries after a temporary server failure', 'Capture a failed upload, release the network failure, and choose Sync now.', 'The queued operation is removed after the real server acknowledges it.', async page => {
  await queueReady(page)
  const marker = `Manual retry attendance ${crypto.randomUUID()}`
  const refuse = (route: Route) => route.request().postDataJSON()?.topic === marker
    ? route.fulfill({ status: 503, json: { error: 'Simulated temporary attendance outage' } })
    : route.continue()
  await page.route(saveAttendance, refuse)
  try {
    await markAttendance(page, marker, 4)
    await expect.poll(async () => (await entries(page)).find(row => row.data.topic === marker)?.data.attempts,
      { timeout: 20000 }).toBeGreaterThan(0)
    await expect(text(page, 'Simulated temporary attendance outage')).toBeVisible()
  } finally {
    await page.unroute(saveAttendance, refuse)
  }
  const acknowledged = page.waitForResponse(response => response.url().endsWith('/routes/attendance/mark-batch') &&
    response.request().postDataJSON()?.topic === marker && response.ok(), { timeout: 20000 })
  await button(page, /sync now/i).click()
  verify((await (await acknowledged).json()).success, 'The server did not acknowledge the retried operation.')
  await expect.poll(async () => (await entries(page)).some(row => row.data.topic === marker), { timeout: 20000 }).toBe(false)
})

async function sendFixture(page: Page, offset: number) {
  const data = await (await page.request.get('/routes/attendance/batches', { headers: authHeaders })).json()
  verify(data.queueAvailable, 'Attendance replay requires the isolated MongoDB replica set.')
  const batch = data.batches.find((item: { students?: { id: string }[] }) => item.students?.length)
  const who = await (await page.request.get('/api/users/me', { headers: authHeaders })).json()
  const sessionDate = new Date(Date.now() + (180 + offset + Math.floor(Math.random() * 1200)) * 86400000).toISOString().slice(0, 10)
  return {
    operationId: crypto.randomUUID(), owner: who.user.id, batchId: batch.id, sessionDate,
    expectedVersion: null, topic: `Guide replay ${offset}`, records: batch.students.map((student: { id: string }) => ({ studentId: student.id, status: 'present' })),
  }
}
const mark = (page: Page, data: unknown) => page.request.post('/routes/attendance/mark-batch', { headers: { Origin: base }, data })

coach.check(attendance, 'Replaying a confirmed attendance operation reuses its receipt', 'Submit the same queued operation twice in the coach browser session.', 'Both responses identify one session and the second identifies a replay.', async page => {
  const body = await sendFixture(page, 1)
  const first = await mark(page, body)
  verify(first.ok(), `First attendance write returned ${first.status()}.`)
  const second = await mark(page, body)
  const receipt = await second.json()
  verify(second.ok() && receipt.replayed && receipt.sessionId === (await first.json()).sessionId, 'The replay did not reuse the original session.')
})
coach.check(attendance, 'Two simultaneous attendance uploads converge on one session', 'Send a single operation from concurrent requests, then retry an interrupted request.', 'Reconciliation returns one session ID for both attempts.', async page => {
  const body = await sendFixture(page, 2)
  const results = await Promise.all([mark(page, body), mark(page, body)])
  const replay = await mark(page, body)
  verify(replay.ok() && (await replay.json()).replayed && results.some(result => result.ok()), 'Concurrent attendance did not converge.')
})
coach.check(attendance, 'A stale second edit is stopped before overwriting attendance', 'Save a session, then send a different operation based on the original empty version.', 'The second operation receives HTTP 409 and the confirmed topic remains.', async page => {
  const body = await sendFixture(page, 3)
  verify((await mark(page, body)).ok(), 'Could not create the attendance conflict fixture.')
  const stale = await mark(page, { ...body, operationId: crypto.randomUUID(), topic: 'Overwriting stale edit' })
  const current = await page.request.get('/routes/attendance/session', { headers: authHeaders, params: { batchId: body.batchId, date: body.sessionDate } })
  verify(stale.status() === 409 && (await current.json()).session?.topic === body.topic, 'The stale attendance did not preserve the confirmed version.')
})
coach.check(attendance, 'Queued operations from a different account are rejected', 'Send a queued operation with a different owner from the signed-in Coach session.', 'The server rejects the mismatched owner and creates no attendance.', async page => {
  const body = await sendFixture(page, 4)
  verify((await mark(page, { ...body, owner: 'different-device-account' })).status() === 403, 'A different owner was accepted.')
  const current = await page.request.get('/routes/attendance/session', { headers: authHeaders, params: { batchId: body.batchId, date: body.sessionDate } })
  verify((await current.json()).session === null, 'A mismatched account created attendance.')
})
coach.check(attendance, 'Attendance outside the assigned batch is rejected', 'Attempt to sync attendance for a batch outside the coach’s assignments.', 'The server returns Forbidden for the unavailable batch.', async page => {
  const body = await sendFixture(page, 5)
  const response = await mark(page, { ...body, batchId: '000000000000000000000001' })
  verify(response.status() === 403, 'The coach could sync attendance outside the assigned batch.')
})
coach.check(attendance, 'Synced attendance reaches the Student session', 'Save an assigned student’s attendance, then open Student Attendance in a separate browser session.', 'The Student attendance response includes the confirmed session date and mark.', async (page, run) => {
  const student = await run.page('student')
  const user = (await (await student.request.get('/api/users/me', { headers: authHeaders })).json()).user
  const body = await sendFixture(page, 6)
  const batches = (await (await page.request.get('/routes/attendance/batches', { headers: authHeaders })).json()).batches
  const batch = batches.find((item: { students: { id: string }[] }) => item.students?.some(member => member.id === user.id))
  verify(batch, 'The seeded Coach must be assigned to a batch containing the Student persona.')
  const response = await mark(page, { ...body, batchId: batch.id, records: [{ studentId: user.id, status: 'late' }] })
  verify(response.ok(), `The Coach save returned ${response.status()}.`)
  const observation = student.waitForResponse(response => response.url().endsWith('/routes/attendance/my-attendance') && response.ok())
  await run.visit(studentAttendance, 'student')
  const records: { status: string; sessionDate: string }[] = (await (await observation).json()).records
  const targetDay = new Date(body.sessionDate).toISOString()
  verify(records.some(row => row.sessionDate === targetDay && row.status === 'late'), 'The confirmed Coach mark did not reach the Student view.')
})

type DraftTask = { title: string; role: Role; route: string; key: string; endpoint: string; open: (page: Page, run: Run) => Promise<Locator>; submit?: (page: Page) => Locator }
async function studentAnswer(page: Page) {
  const field = page.locator('textarea[name="submission"]').filter({ visible: true }).first()
  const controls = page.getByRole('button', { name: 'Open', exact: true }).filter({ visible: true })
  await expect(field.or(controls).first()).toBeVisible({ timeout: 15000 })
  if (!await field.isVisible()) {
    for (const open of await controls.all()) {
      if (await field.isVisible()) break
      await open.click()
    }
  }
  await expect(field).toBeVisible()
  return field
}

const draftTasks: DraftTask[] = [
  { title: 'Student homework answer', role: 'student', route: '/dashboard', key: 'homework-submission:', endpoint: homeworkRoute,
    open: studentAnswer, submit: page => button(page, /submit answer/i) },
  { title: 'Coach homework assignment', role: 'coach', route: roster, key: 'homework-assignment:', endpoint: homeworkRoute,
    open: async page => {
      const title = page.locator('input[name="title"]').filter({ visible: true }).first()
      if (!await title.isVisible()) {
        await button(page, /homework tracker/i).click()
        await button(page, /assign homework/i).click()
      }
      return title
    } },
  { title: 'Coach game review feedback', role: 'coach', route: '/coach/reviews', key: 'game-review:', endpoint: '**/routes/game-reviews/submit',
    open: async (page, run) => {
      if (new URL(page.url()).pathname === '/coach/reviews') {
        const link = page.getByRole('link', { name: /open review|view review/i }).first()
        const href = await link.getAttribute('href')
        verify(href?.startsWith('/coach/reviews/'), 'No review was available for the Coach persona.')
        await run.visit(href!, 'coach')
      }
      return page.locator('textarea').first()
    }, submit: page => button(page, /save.*progress|save as draft|save in review/i) },
]

async function fillDraft(task: DraftTask, page: Page, run: Run, value: string) {
  const field = await task.open(page, run)
  await field.fill(value)
  await expect.poll(async () => (await entries(page)).some(row => row.key.startsWith(task.key) && JSON.stringify(row.data).includes(value)), { timeout: 10000 }).toBe(true)
  return field
}
const drafts = module(57, 'LocalDB student and coach drafts', 'academy', 'student')
for (const task of draftTasks) {
  drafts.check(task.route, `${task.title} survives refresh`, 'Type a draft, reload the page, and reopen the same editor.', 'The draft text is restored to the same editor.', async (page, run) => {
    const value = `Guide refresh ${task.title}`
    await fillDraft(task, page, run, value)
    await page.reload()
    await expect(await task.open(page, run)).toHaveValue(value, { timeout: 12000 })
  }, { role: task.role })
  drafts.check(task.route, `${task.title} can be discarded`, 'Save a device draft and activate Discard device draft in its editor.', 'The saved copy is removed from device storage.', async (page, run) => {
    const value = `Guide discard ${task.title}`
    const field = await fillDraft(task, page, run, value)
    const discard = field.locator('xpath=ancestor::form[1]').getByRole('button', { name: 'Discard device draft' })
    if (await discard.count()) await discard.click()
    else await button(page, 'Discard device draft').click()
    await expect.poll(async () => (await entries(page)).some(row => JSON.stringify(row.data).includes(value))).toBe(false)
  }, { role: task.role, width: 390 })
  drafts.check(task.route, `${task.title} stays a draft while offline`, 'Disconnect the browser and enter text without submitting the editor.', 'The device stores the draft without sending a server write.', async (page, run) => {
    const field = await task.open(page, run)
    let writes = 0
    const count = (route: Route) => { writes++; return route.abort() }
    await page.route(task.endpoint, count)
    await page.context().setOffline(true)
    try {
      const value = `Guide offline ${task.title}`
      await field.fill(value)
      await expect.poll(async () => (await entries(page)).some(row => row.key.startsWith(task.key) && JSON.stringify(row.data).includes(value))).toBe(true)
      verify(writes === 0, 'Typing a draft triggered a server write.')
    } finally {
      await page.context().setOffline(false)
      await page.unroute(task.endpoint, count)
    }
  }, { role: task.role })
  if (task.role === 'student') {
    drafts.check(task.route, 'Submitted homework reaches the Coach and clears the device draft', 'Submit a disposable homework answer and open the Coach Homework Tracker in a separate session.', 'The Coach sees the confirmed answer and the Student draft is cleared.', async (page, run) => {
      const coachPage = await run.page('coach')
      const admin = await run.page('admin')
      const user = (await (await page.request.get('/api/users/me', { headers: authHeaders })).json()).user
      const coachUser = (await (await coachPage.request.get('/api/users/me', { headers: authHeaders })).json()).user
      const title = `LocalDB homework ${Date.now()}`
      const create = await admin.request.post('/api/homework', { headers: authHeaders, data: {
        title, student: user.id, coach: coachUser.id, instructions: 'Find a forcing move.', dueAt: new Date(Date.now() + 86400000).toISOString(),
      } })
      verify(create.ok(), `Could not seed homework for the handoff (HTTP ${create.status()}).`)
      const id = (await create.json()).doc.id
      try {
        await run.visit('/dashboard', 'student')
        const card = page.locator('li').filter({ has: page.getByText(title, { exact: true }) }).first()
        const open = card.getByRole('button', { name: 'Open', exact: true })
        if (await open.count()) await open.click()
        await card.locator('textarea[name="submission"]').fill('The forcing move is a knight fork.')
        await expect.poll(async () => (await entries(page)).some(row => row.key === `homework-submission:${id}`)).toBe(true)
        await card.getByRole('button', { name: 'Submit answer' }).click()
        await expect.poll(async () => (await entries(page)).some(row => row.key === `homework-submission:${id}`)).toBe(false)
        await run.visit(roster, 'coach')
        await button(coachPage, /Homework Tracker/i).click()
        await expect(text(coachPage, 'The forcing move is a knight fork.')).toBeVisible()
      } finally { await admin.request.delete(`/api/homework/${id}`, { headers: authHeaders }) }
    })
  } else if (task.key === 'game-review:') {
    drafts.check(task.route, 'Published game feedback reaches the Student and clears the device draft', 'Publish a disposable review and open the Student dashboard in a separate session.', 'The Student can read the confirmed Coach feedback and the device draft is cleared.', async (page, run) => {
      const student = await run.page('student')
      const admin = await run.page('admin')
      const who = async (work: Page) => (await (await work.request.get('/api/users/me', { headers: authHeaders })).json()).user
      const games = await admin.request.get('/api/games', { headers: authHeaders, params: { limit: '1' } })
      const game = (await games.json()).docs[0]
      verify(game, 'The demo needs a chess game for the review fixture.')
      const create = await admin.request.post('/api/game-reviews', { headers: authHeaders, data: {
        student: (await who(student)).id, assignedCoach: (await who(page)).id, game: game.id, status: 'in-review',
      } })
      verify(create.ok(), `Could not seed the review (HTTP ${create.status()}).`)
      const id = (await create.json()).doc.id
      try {
        await run.visit(`/coach/reviews/${id}`, 'coach')
        const marker = `LocalDB review handoff ${Date.now()}`
        await page.getByPlaceholder(/Summarize the student/).fill(marker)
        await expect(text(page, 'Draft saved on this device.')).toBeVisible()
        await button(page, /Publish Review/).click()
        await expect(text(page, /Review published\. Feedback is available/)).toBeVisible()
        await expect.poll(async () => (await entries(page)).some(row => row.key === `game-review:${id}`)).toBe(false)
        await run.visit('/dashboard', 'student')
        const review = student.locator('details').filter({ hasText: marker })
        await review.locator('summary').click()
        await expect(text(student, marker)).toBeVisible()
      } finally { await admin.request.delete(`/api/game-reviews/${id}`, { headers: authHeaders }) }
    }, { role: 'coach' })
  } else {
    drafts.check(task.route, 'Coach homework assignment has an owner-scoped draft key', 'Save an assignment draft and inspect the storage key and owner.', 'One private record belongs to the current Coach and the assignment editor.', async (page, run) => {
      const value = 'Guide draft identity for a coaching assignment'
      await fillDraft(task, page, run, value)
      const matches = (await entries(page)).filter(row => JSON.stringify(row.data).includes(value))
      const user = (await (await page.request.get('/api/users/me', { headers: authHeaders })).json()).user
      verify(matches.length === 1 && matches[0].owner === user.id && matches[0].key.startsWith(task.key), 'The draft key or owner did not match the active editor.')
    }, { role: 'coach' })
  }

}

async function login(page: Page, role: Exclude<Role, 'guest'>) {
  const response = await page.request.post('/api/users/login', { headers: { Origin: base }, data: credentials(role) })
  verify(response.ok(), `Could not restore the ${role} demo session.`)
}

const shared = module(58, 'LocalDB shared devices and confirmations', 'auth', 'student')
shared.check('/dashboard/book-session', 'Keep working preserves a draft before sign-out', 'Type coaching goals, open Sign out, then choose Keep working.', 'Sign out warns about the draft and Keep working preserves it.', async page => {
    const field = page.locator('#booking-goals')
    await field.fill('Keep working on these goals')
    await expect(text(page, 'Draft saved on this device.')).toBeVisible()
    await button(page, 'Sign out').click()
    await expect(page.getByRole('dialog', { name: 'Work saved on this device' })).toBeVisible()
    await button(page, 'Keep working').click()
    await expect(field).toHaveValue('Keep working on these goals')
})
shared.check('/dashboard/classrooms', 'An expired private snapshot is hidden during a network failure', 'Age a loaded classroom snapshot beyond 24 hours, then block refresh and reload.', 'The classroom page shows a refresh error and does not display the expired snapshot.', async page => {
  await expect.poll(async () => (await entries(page)).some(row => row.key === 'classrooms'), { timeout: 18000 }).toBe(true)
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('ChessAcademyLocalDB')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const transaction = db.transaction('portalEntries', 'readwrite')
      const cursor = transaction.objectStore('portalEntries').openCursor()
      cursor.onsuccess = () => {
        const entry = cursor.result
        if (!entry) return
        if (entry.value.key === 'classrooms') entry.update({ ...entry.value, savedAt: Date.now() - 25 * 3600000 })
        entry.continue()
      }
      transaction.oncomplete = () => { db.close(); resolve() }
      transaction.onerror = () => { db.close(); reject(transaction.error) }
    }
  }))
  await rejectRoute(page, summary('classrooms'), async () => {
    await page.reload()
    await expect(text(page, /could not be refreshed/)).toBeVisible({ timeout: 15000 })
    await expect(text(page, /Last updated/)).toBeHidden()
  })
}, { width: 390 })

shared.check('/dashboard/book-session', 'Discard and sign out clears private work', 'Create a booking draft, then choose Discard and sign out.', 'The browser opens sign-in and clears the account’s private draft.', async page => {
  await page.locator('#booking-goals').fill('Discard during sign-out')
  await expect(text(page, 'Draft saved on this device.')).toBeVisible()
  try {
    await button(page, 'Sign out').click()
    await button(page, 'Discard and sign out').click()
    await expect(page).toHaveURL(/\/login/)
    verify(!(await entries(page)).some(row => row.key === 'booking-goals'), 'The draft remained after sign-out.')
  } finally { await login(page, 'student') }
})
shared.check('/dashboard/book-session', 'Failed sign-out keeps recoverable device work', 'Reject the logout request and confirm discard.', 'The failed logout leaves the draft accessible in the current session.', async page => {
  await page.locator('#booking-goals').fill('Keep this after a failed logout')
  await expect(text(page, 'Draft saved on this device.')).toBeVisible()
  await rejectRoute(page, '**/api/users/logout', async () => {
    await button(page, 'Sign out').click()
    await button(page, 'Discard and sign out').click()
    await expect(text(page, /Sign-out could not be completed/)).toBeVisible()
    verify((await entries(page)).some(row => row.key === 'booking-goals'), 'Failed sign-out erased the draft.')
  })
})
shared.check('/dashboard/book-session', 'Sign-out also leaves the dashboard in a second tab', 'Open two tabs in the same account, then confirm sign-out from the first tab.', 'The second tab returns to sign-in too.', async page => {
  const second = await page.context().newPage()
  try {
    await second.goto(new URL('/dashboard/book-session', base).href)
    await expect(second.locator('#booking-goals')).toBeVisible()
    await page.locator('#booking-goals').fill('Two browser tabs')
    await expect(text(page, 'Draft saved on this device.')).toBeVisible()
    await button(page, 'Sign out').click()
    await button(page, 'Discard and sign out').click()
    await expect(second).toHaveURL(/\/login/, { timeout: 20000 })
  } finally { await second.close(); await login(page, 'student') }
})
shared.check('/dashboard/book-session', 'A second student does not recover the first student’s draft', 'Save coaching goals, switch to the free account in the same browser, and open the editor.', 'The second student never sees the original goals.', async page => {
  const first = 'First account only'
  await page.locator('#booking-goals').fill(first)
  await expect(text(page, 'Draft saved on this device.')).toBeVisible()
  try {
    await login(page, 'free')
    await page.reload()
    const field = page.locator('#booking-goals')
    await expect(field).toBeVisible()
    await expect(field).not.toHaveValue(first)
  } finally { await login(page, 'student') }
})
shared.check('/dashboard/book-session', 'Unavailable storage leaves the booking editor usable', 'Disable IndexedDB for a fresh tab and enter goals in the booking form.', 'The form displays a device-storage notice and keeps the in-memory text.', async page => {
  const fresh = await page.context().newPage()
  try {
    await fresh.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { get() { throw new Error('Disabled for test') } }) })
    await fresh.goto(new URL('/dashboard/book-session', base).href)
    const field = fresh.locator('#booking-goals')
    await field.fill('Even without storage')
    await expect(text(fresh, /Device draft storage is unavailable/)).toBeVisible()
    await expect(field).toHaveValue('Even without storage')
  } finally { await fresh.close() }
})
shared.check('/dashboard/fees', 'Fee checkout shows pending until the server responds', 'Pause the fee checkout response after Pay fee, then release a simulated error.', 'The UI shows Opening checkout, then the server error and an enabled Pay fee action.', async page => {
  let release!: () => void
  const pending = new Promise<void>(done => { release = done })
  const handler = async (route: Route) => { await pending; await route.fulfill({ status: 503, json: { error: 'Demo fee checkout unavailable' } }) }
  await page.route(checkout, handler)
  try {
    await button(page, 'Pay fee').click()
    await expect(button(page, 'Opening checkout…')).toBeDisabled()
    release()
    await expect(text(page, 'Demo fee checkout unavailable')).toBeVisible()
    await expect(button(page, 'Pay fee')).toBeEnabled()
  } finally { release(); await page.unroute(checkout, handler) }
})
shared.check('/dashboard/book-session?payment=cancelled', 'Booking cancellation restores goals without confirming a booking', 'Save goals, reopen the cancelled checkout return, and inspect its status.', 'The draft is still available and the page indicates checkout cancellation.', async page => {
  await page.locator('#booking-goals').fill('Recover cancelled checkout goals')
  await expect(text(page, 'Draft saved on this device.')).toBeVisible()
  await page.reload()
  await expect(page.locator('#booking-goals')).toHaveValue('Recover cancelled checkout goals')
  await expect(text(page, /checkout cancelled|payment cancelled/i)).toBeVisible()
})
shared.check('/dashboard', 'A Student cannot open Coach schedule summaries', 'Request the Coach schedule summary while signed in as a Student.', 'The server returns Forbidden and supplies no roster data.', async page => {
  const response = await page.request.get('/routes/portal-summary?kind=schedule', { headers: authHeaders })
  verify(response.status() === 403 && !(await response.json()).batches, 'The Student received a Coach-only summary.')
})

const snapshots = module(59, 'Cached dashboard, schedule and classroom views', 'academy', 'student')
for (const item of [
  { role: 'student', route: '/dashboard/classrooms', kind: 'classrooms', key: 'classrooms', label: 'Student classrooms', empty: 'No class is live right now' },
  { role: 'coach', route: '/coach/classrooms', kind: 'classrooms', key: 'classrooms', label: 'Coach classrooms', empty: 'No classrooms scheduled yet' },
  { role: 'coach', route: '/coach/schedule', kind: 'schedule', key: 'coach-schedule', label: 'Coach schedule', empty: 'No active batches assigned' },
] as const) {
  async function warm(page: Page) {
    await expect.poll(async () => (await entries(page)).some(row => row.key === item.key && row.kind === 'snapshot'), { timeout: 20000 }).toBe(true)
  }

  snapshots.check(item.route, `${item.label} displays the last update while refresh is unavailable`, 'Load the view, block the summary request, and reload.', 'The cached view shows Last updated without losing its authorized summary.', async page => {
    await warm(page)
    await rejectRoute(page, summary(item.kind), async () => {
      await page.reload()
      await expect(text(page, /Last updated/)).toBeVisible({ timeout: 12000 })
    })
  }, { role: item.role, width: 390 })

  snapshots.check(item.route, `${item.label} replaces cached rows with an empty successful refresh`, 'Warm the cache, then return an empty authorized response.', 'The empty state replaces cached rows and becomes the current snapshot.', async (page, run) => {
    await warm(page)
    const pattern = summary(item.kind)
    const handler = (route: Route) => route.fulfill({ json: [] })
    await page.route(pattern, handler)
    try {
      await page.reload({ waitUntil: 'domcontentloaded' })
      await expect(text(page, item.empty)).toBeVisible({ timeout: 15000 })
      await expect.poll(async () => {
        const entry = (await entries(page)).find(row => row.key === item.key)
        return Array.isArray(entry?.data) && entry.data.length === 0
      }).toBe(true)
    } finally { await page.unroute(pattern, handler); await run.visit(item.route, item.role) }
  }, { role: item.role })

  snapshots.check(item.route, `${item.label} clears a cache after loss of access`, 'Warm the cache and return Forbidden for the refreshed view.', 'The dashboard removes the previous snapshot and shows the refresh error.', async (page, run) => {
    await warm(page)
    const pattern = summary(item.kind)
    const handler = (route: Route) => route.fulfill({ status: 403, json: {} })
    await page.route(pattern, handler)
    try {
      await page.reload()
      await expect(text(page, /could not be refreshed/)).toBeVisible({ timeout: 15000 })
      await expect.poll(async () => (await entries(page)).some(row => row.key === item.key)).toBe(false)
    } finally { await page.unroute(pattern, handler); await run.visit(item.route, item.role) }
  }, { role: item.role })

  snapshots.check(item.route, `${item.label} cache excludes connection details`, 'Load a current view and inspect the stored summary.', 'No meeting URL, access token, or email appears in the browser snapshot.', async page => {
    await warm(page)
    const data = JSON.stringify((await entries(page)).find(row => row.key === item.key)?.data)
    verify(!/meetLink|joinUrl|token|email/i.test(data), 'The summary contains a sensitive field.')
  }, { role: item.role })
}

const learning = module(60, 'Lesson resume and additional LocalDB forms', 'content', 'student')
async function openLesson(page: Page, name = 'Board setup · Playback demo') {
  await page.getByPlaceholder('What would you like to learn today?').fill(name)
  const link = page.getByRole('link', { name }).first()
  const href = await link.getAttribute('href', { timeout: 15000 })
  verify(href?.startsWith('/video-classes/'), 'The playback lesson did not have an authorized detail link.')
  await page.goto(new URL(href!, base).href, { waitUntil: 'domcontentloaded' })
  await expect(page).toHaveURL(/\/video-classes\/[^/?]+/, { timeout: 15000 })
}
for (const width of viewports) {
  learning.check('/dashboard/book-session', `Coaching goals survive refresh at ${width}px`, 'Type goals and reload without booking.', 'Coaching goals are restored without a reserved time.', async page => {
    const value = `Goal on ${width}px`
    await page.locator('#booking-goals').fill(value)
    await expect(text(page, 'Draft saved on this device.')).toBeVisible()
    await page.reload()
    await expect(page.locator('#booking-goals')).toHaveValue(value)
  }, { width })
  learning.check(studentAttendance, `Leave reason survives refresh at ${width}px`, 'Open Request leave, enter a reason, close the page, then reopen the form.', 'The leave reason is restored as a draft.', async page => {
    await button(page, 'Request leave').click()
    const value = `Leave draft ${width}px`
    await page.getByLabel('Reason for absence').fill(value)
    await expect(text(page, 'Draft saved on this device.')).toBeVisible()
    await page.reload()
    await button(page, 'Request leave').click()
    await expect(page.getByLabel('Reason for absence')).toHaveValue(value)
  }, { width })
  learning.check('/video-classes', `An authorized lesson appears on Student home at ${width}px`, 'Open the published playback demo, then return to Student home.', 'The dashboard offers to resume the exact lesson.', async (page, run) => {
    await openLesson(page)
    await expect.poll(async () => (await entries(page)).some(row => row.key === 'last-lesson'), { timeout: 18000 }).toBe(true)
    await run.visit('/dashboard', 'student')
    await expect(page.getByRole('link', { name: /Resume lesson:.*Board setup/i })).toBeVisible()
  }, { width })
}
learning.check('/dashboard/book-session', 'Discard coaching goals leaves a fresh form', 'Save and discard a booking draft, then reload.', 'The coaching goals field is empty after reload.', async page => {
  const field = page.locator('#booking-goals')
  await field.fill('Discard these goals')
  await expect(text(page, 'Draft saved on this device.')).toBeVisible()
  await button(page, 'Discard device draft').click()
  await page.reload()
  await expect(field).toHaveValue('')
})
learning.check(studentAttendance, 'Leave request failure preserves reason and date', 'Enter a valid leave date and reason, then simulate the server rejecting the request.', 'The form displays the error and keeps the unfinished draft.', async page => {
  await button(page, 'Request leave').click()
  const batch = page.locator('#leave-batch')
  const options = await batch.locator('option:not([disabled])').evaluateAll(nodes => nodes.map(node => (node as HTMLOptionElement).value).filter(Boolean))
  verify(options[0], 'The Student fixture has no enrolled batch.')
  await batch.selectOption(options[0])
  await page.locator('#leave-date').fill(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10))
  await page.getByLabel('Reason for absence').fill('School tournament')
  await rejectRoute(page, '**/api/attendance-leave-requests', async () => {
    await button(page, 'Submit request').click()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByLabel('Reason for absence')).toHaveValue('School tournament')
  })
})
learning.check('/video-classes', 'The native player offers the last playback position', 'Seek in the authorized demo clip, reload the lesson, and inspect Resume.', 'The video player offers to resume at the saved timestamp.', async page => {
  await openLesson(page)
  const player = page.locator('video').first()
  await expect(player).toBeVisible()
  await expect.poll(() => player.evaluate(node => (node as HTMLVideoElement).duration), { timeout: 20000 }).toBeGreaterThan(2)
  await player.evaluate(node => { const video = node as HTMLVideoElement; video.pause(); video.currentTime = 2 })
  await expect.poll(async () => (await entries(page)).some(row => row.key.startsWith('video-position:') && Number(row.data) >= 2)).toBe(true)
  await page.reload()
  await expect(button(page, /Resume at 0:02/)).toBeVisible()
})
learning.check('/video-classes', 'A locked lesson never offers a stored playback position', 'Open the advanced playback demo as a free learner.', 'The locked lesson offers no resume action or full native player.', async page => {
  await openLesson(page, 'Rapid endgame decisions · Advanced demo')
  await expect(text(page, /upgrade|unlock/i)).toBeVisible()
  await expect(button(page, /resume at/i)).toBeHidden()
  await expect(page.locator('video')).toHaveCount(0)
}, { role: 'free' })
learning.check('/video-classes', 'Guest playback does not create Student resume data', 'Open the free playback demo as a guest and inspect device storage.', 'No private last-lesson or position keys are created.', async page => {
  await openLesson(page)
  await expect(page.locator('video')).toBeVisible()
  verify(!(await entries(page)).some(row => row.key === 'last-lesson' || row.key.startsWith('video-position:')), 'Guest playback wrote a private resume entry.')
}, { role: 'guest' })
learning.check('/dashboard/book-session', 'Optional game notes resume without saving booking details', 'Enter the optional PGN, reload, and inspect the device draft fields.', 'The PGN is restored without writing a time, payment details, or slot selection.', async page => {
  const toggle = button(page, /PGN/i)
  if (!await page.getByPlaceholder(/Tournament.*e4/i).isVisible()) await toggle.click()
  const pgn = page.getByPlaceholder(/Tournament.*e4/i)
  await pgn.fill('1. e4 e5 2. Nf3 Nc6')
  await expect(text(page, 'Draft saved on this device.')).toBeVisible()
  await page.reload()
  await expect(pgn).toHaveValue('1. e4 e5 2. Nf3 Nc6')
  const value = JSON.stringify((await entries(page)).find(row => row.key === 'booking-goals')?.data)
  verify(!/slot|payment|provider/i.test(value), 'Booking draft includes slot or payment details.')
})

const integration = module(61, 'Notifications, public chess and returning to lists', 'content', 'guest')
for (const [role, route] of [['student', '/dashboard'], ['coach', '/coach']] as const) {
  async function notifications(page: Page, observe: (badge: Locator, reply: (status: number) => void) => Promise<void>) {
    const list = '**/api/notifications?*'
    const patch = '**/api/notifications/ux-sample'
    const listHandler = (request: Route) => request.fulfill({ json: { docs: [{ id: 'ux-sample', type: 'general', message: 'Device notification sample', isRead: false, createdAt: new Date().toISOString() }] } })
    let complete!: (status: number) => void
    const pending = new Promise<number>(done => { complete = done })
    let tries = 0
    const patchHandler = async (request: Route) => request.fulfill({ status: ++tries === 1 ? await pending : 200, json: {} })
    await page.route(list, listHandler)
    await page.route(patch, patchHandler)
    try {
      await page.reload()
      const bell = button(page, /^Notifications$/)
      await bell.click()
      await expect(text(page, 'Device notification sample')).toBeVisible()
      await button(page, 'Mark all read').click()
      await observe(bell, complete)
    } finally {
      complete(200)
      await page.unroute(list, listHandler)
      await page.unroute(patch, patchHandler)
    }
  }
  integration.check(route, `${role} notification count updates before acknowledgement`, 'Delay the mark-read response and select Mark all read.', 'The unread badge clears while the request is pending.', async page => {
    await notifications(page, async (badge, reply) => {
      await expect(badge).not.toHaveText('1')
      reply(200)
    })
  }, { role })
  integration.check(route, `${role} notification count rolls back after failure`, 'Mark a sample notification read and simulate a failed response.', 'The unread count returns and the panel offers Retry.', async page => {
    await notifications(page, async (badge, reply) => {
      reply(503)
      await expect(badge).toHaveText('1')
      await expect(button(page, 'Retry')).toBeVisible()
    })
  }, { role, width: 390 })
  integration.check(route, `${role} notification Retry reconciles the badge`, 'Simulate a failed mark-read request and activate Retry.', 'A successful retry clears the badge and failure message.', async page => {
    await notifications(page, async (badge, reply) => {
      reply(503)
      await button(page, 'Retry').click()
      await expect(badge).not.toHaveText('1')
      await expect(text(page, 'Could not mark some notifications as read.')).toBeHidden()
    })
  }, { role })
}

integration.check('/video-classes', 'Video search stays in the URL and restores on reload', 'Search for Endgame in the public video list, then reload.', 'The query appears in the URL and repopulates the field.', async page => {
  const field = page.getByRole('textbox', { name: 'Search video lessons' })
  await field.fill('Endgame')
  await expect(page).toHaveURL(/q=Endgame/)
  await page.reload()
  await expect(field).toHaveValue('Endgame')
})
integration.check('/video-classes', 'Video category is restored from a shareable URL', 'Select Tactics, reload, and inspect the search URL.', 'The Tactics selection remains in the page URL after reload.', async page => {
  await button(page, /^Tactics$/i).click()
  await expect(page).toHaveURL(/category=tactics/)
  await page.reload()
  await expect(page).toHaveURL(/category=tactics/)
}, { width: 390 })
integration.check('/admin/collections/users', 'Admin sorting survives navigation and Back', 'Sort the user list by Name, open a user, and use browser Back.', 'The browser returns to the sorted Users URL.', async page => {
  await button(page, 'Sort by Name Ascending').click()
  await expect(page).toHaveURL(url => url.searchParams.get('sort') === 'name')
  await page.locator('tbody a').first().click()
  await expect(page).toHaveURL(/\/admin\/collections\/users\/[^/?]+/, { timeout: 20000 })
  await page.goBack()
  await expect(page).toHaveURL(url => url.searchParams.get('sort') === 'name', { timeout: 15000 })
}, { role: 'admin' })
integration.check('/games', 'Previously loaded public games remain visible offline', 'Load the Games archive and disconnect this tab.', 'The archive identifies its previously loaded games and still lists tournament games.', async page => {
  await page.context().setOffline(true)
  try {
    await expect(text(page, 'Offline. Showing previously loaded games.')).toBeVisible()
    await expect(page.getByRole('link', { name: /View game|Opening|Move/i }).first()).toBeVisible()
  } finally { await page.context().setOffline(false) }
})
integration.check('/puzzles', 'A previously loaded puzzle date has an offline preview', 'Load a published puzzle, disconnect, select another date, then return to the original date.', 'The original date shows a saved board preview.', async page => {
  const date = page.locator('input[type="date"]').first()
  const initial = await date.inputValue()
  const cached = await page.evaluate(async () => {
    const request = indexedDB.open('ChessAcademyLocalDB')
    return new Promise<number>((resolve, reject) => {
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        if (!db.objectStoreNames.contains('cachedPuzzles')) { db.close(); return resolve(0) }
        const count = db.transaction('cachedPuzzles').objectStore('cachedPuzzles').count()
        count.onsuccess = () => { db.close(); resolve(count.result) }
        count.onerror = () => { db.close(); reject(count.error) }
      }
    })
  })
  verify(cached > 0, 'The seeded public puzzle must be loaded before going offline.')
  await page.context().setOffline(true)
  try {
    await date.fill(new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10))
    await date.fill(initial)
    await expect(text(page, /Saved puzzle preview/)).toBeVisible()
  } finally { await page.context().setOffline(false) }
})
integration.check('/puzzles', 'An uncached puzzle date explains the offline limit', 'Disconnect and choose an old puzzle date that was never loaded.', 'The interface shows that this date has no saved preview.', async page => {
  await page.context().setOffline(true)
  try {
    await page.waitForFunction(() => !navigator.onLine)
    await page.locator('input[type="date"]').first().fill('2000-01-01')
    await expect(text(page, /no saved puzzle preview/i)).toBeVisible()
  } finally { await page.context().setOffline(false) }
}, { width: 390 })

export const localDBModules = [coach, drafts, shared, snapshots, learning, integration]
