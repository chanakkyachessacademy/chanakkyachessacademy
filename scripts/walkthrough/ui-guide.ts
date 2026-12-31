import { expect } from '@playwright/test'
import type { Locator, Page } from 'playwright'
import { base, blocked, pass, verify, type Role, type Run } from './context'
import type { GuideCheck } from './expanded-guide'

type Target = (page: Page) => Locator
type Screen = readonly [route: string, area: string, anchor: Target, role?: Role]
type Group = { number: number; title: string; category: string; role: Role; checks: GuideCheck[] }
type Action = (page: Page, run: Run) => Promise<void>

const layouts = new WeakMap<Page, string>()
const desktop = { width: 1440, height: 900 }
export const uiModules: Group[] = []

const visible = (locator: Locator) => locator.filter({ visible: true }).first()
const literal = (name: string) => new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
const heading = (name: string): Target => page => visible(page.getByRole('heading', { name: literal(name) }))
const text = (name: string): Target => page => visible(page.getByText(literal(name)))
const button = (name: string | RegExp): Target => page => visible(page.getByRole('button', { name: typeof name === 'string' ? literal(name) : name }))
const label = (name: string): Target => page => visible(page.getByLabel(literal(name)))
const hint = (name: string): Target => page => visible(page.getByPlaceholder(literal(name)))
const field = (name: string): Target => page => visible(page.locator(`#field-${name}, [data-field-path="${name}"]`))
const link = (name: string): Target => page => visible(page.getByRole('link', { name: literal(name) }))
const dialog = (page: Page) => visible(page.getByRole('dialog'))

function module(number: number, title: string, category: string, role: Role) {
  const group = { number, title, category, role, checks: [] } satisfies Group as Group
  uiModules.push(group)
  return group
}

function add(group: Group, check: Omit<GuideCheck, 'id'>) {
  group.checks.push({ id: `${group.number}-${group.checks.length + 1}`, ...check })
}

async function shown(locator: Locator) {
  await expect(locator).toBeVisible({ timeout: 10000 })
}

function responsive(group: Group, screens: readonly Screen[]) {
  for (const [route, area, anchor, role = group.role] of screens) {
    for (const width of [360, 768, 1440]) {
      add(group, { role, route, title: `${area} keeps its primary content usable at ${width}px`,
        action: `Open ${route} at ${width}px. Bring the ${area.toLowerCase()} heading or primary control into view and check the page width.`,
        expected: `The primary element fits horizontally at ${width}px. The document fits the viewport, with any wide grid confined to its scroll area.`,
        evidence: 'Record viewport width, document width, and the primary element’s horizontal bounds.',
        run: async run => {
          const page = await run.page(role)
          await page.setViewportSize({ width, height: width === 360 ? 800 : 900 })
          if (layouts.get(page) !== route || page.url() !== new URL(route, base).href) {
            await run.visit(route, role)
            layouts.set(page, route)
          }
          const target = anchor(page)
          await shown(target)
          await target.scrollIntoViewIfNeeded()
          const size = await target.evaluate(node => {
            const rect = node.getBoundingClientRect()
            const viewport = document.documentElement.clientWidth
            return { viewport, document: document.documentElement.scrollWidth, left: Math.round(rect.left), right: Math.round(rect.right) }
          })
          verify(size.document <= width + 1 && size.left >= -2 && size.right <= width + 2,
            `${area} at ${width}px: document ${size.document}px, primary element ${(size.left)}–${size.right}px.`)
          return pass(`Chromium width ${width}px (content area ${size.viewport}px). Document ${size.document}px; primary element ${size.left}–${size.right}px.`)
        },
      })
    }
  }
}

function scenario(group: Group, route: string, title: string, action: string, expected: string, perform: Action,
  options: { role?: Role; width?: number; demo?: boolean } = {}) {
  const role = options.role ?? group.role
  add(group, { route, role, title, action, expected, evidence: `Record the resulting focus, control state or visible feedback for ${title.toLowerCase()}.`,
    run: async run => {
      if (options.demo && !run.fixtures.has('CLIENT_DEMO')) return blocked('This check needs the isolated client demo and its sample data or simulated provider.')
      const page = await run.page(role)
      layouts.delete(page)
      await page.setViewportSize({ ...desktop, width: options.width ?? desktop.width })
      await run.visit(route, role)
      await perform(page, run)
      return pass(`${expected} Observed in Chromium at ${options.width ?? desktop.width}px.`)
    },
  })
}

function enter(target: Target): Action {
  return async page => {
    const control = target(page)
    await expect(control).toBeEnabled({ timeout: 10000 })
    await control.focus()
    await expect(control).toBeFocused()
    await page.keyboard.press('Enter')
  }
}

function showAfter(group: Group, route: string, title: string, name: string, trigger: Target, result: Target,
  options: { role?: Role; width?: number; demo?: boolean; keyboard?: boolean } = {}) {
  scenario(group, route, title, `${options.keyboard ? 'Focus and press Enter on' : 'Activate'} ${name}.`,
    `${title}.`, async (page, run) => {
      if (options.keyboard) await enter(trigger)(page, run)
      else await trigger(page).click()
      await shown(result(page))
    }, options)
}

function tabOrder(group: Group, route: string, first: string, start: Target, next: string, finish: Target,
  options: { role?: Role; backward?: boolean; width?: number } = {}) {
  const key = options.backward ? 'Shift+Tab' : 'Tab'
  scenario(group, route, `Keyboard ${key} moves from ${first} to ${next}`, `Focus ${first}, then press ${key}.`,
    `Focus moves to ${next}.`, async page => {
      await start(page).focus()
      await expect(start(page)).toBeFocused()
      await page.keyboard.press(key)
      await expect(finish(page)).toBeFocused({ timeout: 7500 })
    }, options)
}

function fillResult(group: Group, route: string, title: string, target: Target, value: string, expected: Target,
  options: { role?: Role; demo?: boolean } = {}) {
  scenario(group, route, title, `Enter “${value}” in the search field and wait for the result region to update.`,
    `${title}.`, async page => {
      await target(page).fill(value)
      await expect(target(page)).toHaveValue(value)
      await shown(expected(page))
    }, options)
}

function attributeAfter(group: Group, route: string, title: string, action: string, target: Target, attribute: string, value: string, perform: Action, role = group.role) {
  scenario(group, route, title, action, `${title}.`, async (page, run) => {
    await perform(page, run)
    await expect(target(page)).toHaveAttribute(attribute, value)
  }, { role })
}

const click = (target: Target): Action => page => target(page).click()
const fieldID = (id: string): Target => page => page.locator(`#${id}`)

const publicUI = module(46, 'Public website responsive and keyboard UI', 'content', 'guest')
responsive(publicUI, [
  ['/', 'Academy homepage', heading('Chanakkya Chess Academy')], ['/login', 'Public sign-in', heading('Welcome Back')],
  ['/register', 'Learner registration', heading('Create an Account')], ['/contact', 'Admission inquiry', heading('Send us an Inquiry')],
  ['/plans', 'Pricing selection', heading('Coaching fees')], ['/courses', 'Course library', heading('Chess Courses')],
  ['/video-classes', 'Video catalog', heading('Master Chess with Video Lessons')], ['/events', 'Events calendar', heading('Upcoming Tournaments & Events')],
  ['/puzzles', 'Puzzle archive', heading('Puzzle Archive')], ['/resources', 'Worksheets', heading('Practice worksheets')],
  ['/fen-converter', 'FEN position editor', heading('Board Editor & Position Analysis')], ['/coaches', 'Coaches', heading('Meet the coaching team')],
])
tabOrder(publicUI, '/login', 'email', fieldID('email'), 'password', fieldID('password'))
tabOrder(publicUI, '/login', 'password', fieldID('password'), 'email', fieldID('email'), { backward: true })
tabOrder(publicUI, '/register', 'full name', fieldID('name'), 'email', fieldID('email'))
tabOrder(publicUI, '/register', 'email', fieldID('email'), 'password', fieldID('password'))
attributeAfter(publicUI, '/login', 'The password reveal control changes the input to text', 'Focus Show password and press Enter.', fieldID('password'), 'type', 'text', enter(button('Show password')))
attributeAfter(publicUI, '/login', 'The password reveal control can mask the password again', 'Reveal the password, then focus Hide password and press Enter.', fieldID('password'), 'type', 'password', async (page, run) => {
  await click(button('Show password'))(page, run)
  await enter(button('Hide password'))(page, run)
})
for (const topic of ['Book Free Assessment', 'Beginner Foundation Course', '1-on-1 Masterclass', 'Tournament Prep']) {
  scenario(publicUI, '/contact', `Keyboard selection copies ${topic} into the inquiry subject`, `Focus ${topic}, press Enter, and check Subject.`,
    `Subject contains ${topic}.`, async (page, run) => {
      await enter(button(topic))(page, run)
      await expect(fieldID('subject')(page)).toHaveValue(topic)
    })
}
tabOrder(publicUI, '/contact', 'inquirer name', label('Your Name'), 'inquirer email', label('Email Address'))
tabOrder(publicUI, '/contact', 'inquirer email', label('Email Address'), 'optional phone', label('Phone / WhatsApp'))
scenario(publicUI, '/contact', 'Malformed email raises inline feedback before sending', 'Type an invalid address and press Tab to leave the email field.',
  'The email field displays a validation message without submitting the inquiry.', async page => {
    await label('Email Address')(page).fill('not-an-address')
    await page.keyboard.press('Tab')
    await shown(page.getByText(/valid email address/i).first())
  })
for(const [label,href] of [['Arrange payment on WhatsApp','https://wa.me/919629223331'],['Call +91 96292 23331','tel:+919629223331']]){
 scenario(publicUI,'/plans',label+' keyboard access','Focus '+label+' and check its address.', 'The link receives focus and targets '+href,async page=>{
 const target=page.locator('main').getByRole('link',{name:label,exact:true})
 await target.focus()
 await expect(target).toBeFocused()
 await expect(target).toHaveAttribute('href',href)
 })
}
scenario(publicUI,'/plans','Monthly coaching only','Inspect the coaching fees section.','Two monthly choices with no class packs or prepaid tiers.',async page=>{
 await expect(page.locator('#pricing h3')).toHaveCount(2)
 await expect(page.locator('#pricing')).not.toContainText(/annual|membership|class pack/i)
})
fillResult(publicUI, '/video-classes', 'Unmatched video search shows the empty-state message', hint('What would you like to learn today'), 'qa-no-such-chess-lesson', heading('No lessons found'))
scenario(publicUI, '/video-classes', 'Clearing the lesson search removes the query from the address bar', 'Search for an unmatched phrase, then clear the input.', 'The search field and the q URL parameter are both cleared.', async page => {
  const input = hint('What would you like to learn today')(page)
  await input.fill('qa-no-such-chess-lesson')
  await shown(heading('No lessons found')(page))
  await expect.poll(() => new URL(page.url()).searchParams.get('q')).toBe('qa-no-such-chess-lesson')
  await input.clear()
  await expect(input).toHaveValue('')
  await expect.poll(() => new URL(page.url()).searchParams.has('q')).toBe(false)
})
showAfter(publicUI, '/fen-converter', 'Keyboard board flip announces the Black orientation', 'Flip (White)', button('Flip (White)'), button('Flip (Black)'), { keyboard: true })
showAfter(publicUI, '/puzzles', 'Keyboard sound toggle offers to restore sound', 'Mute board sound effects', button('Mute board sound effects'), button('Enable board sound effects'), { keyboard: true })

function closeWithEscape(group: Group, route: string, title: string, triggerName: string, trigger: Target, options: { role?: Role; width?: number } = {}) {
  scenario(group, route, title, `Open ${triggerName} with the keyboard, press Escape, and inspect focus.`,
    `The dialog closes and focus returns to ${triggerName}.`, async (page, run) => {
      await enter(trigger)(page, run)
      await shown(dialog(page))
      await page.keyboard.press('Escape')
      await expect(dialog(page)).toBeHidden()
      await expect(trigger(page)).toBeFocused()
    }, options)
}

const studentUI = module(47, 'Student and Guardian responsive and interaction UI', 'academy', 'student')
responsive(studentUI, [
  ['/dashboard', 'Student overview', heading('Student Dashboard')], ['/dashboard/attendance', 'Student attendance', button('Request leave')],
  ['/dashboard/classrooms', 'Student classroom directory', heading('Live classrooms')], ['/dashboard/quizzes', 'Student quizzes', heading('Academy quizzes')],
  ['/dashboard/book-session', 'Private coaching booking', heading('Book Your 1-on-1 Chess Class')], ['/dashboard/fees', 'Student fees', heading('Academy fees')],
  ['/dashboard/guardian', 'Guardian learner reports', heading('Guardian progress reports'), 'guardian'],
  ['/dashboard', 'Guardian workspace', heading('Student Dashboard'), 'guardian'],
  ['/dashboard', 'Free learner overview', heading('Student Dashboard'), 'free'],
  ['/dashboard/fees', 'Free learner fee page', heading('Academy fees'), 'free'],
])
const studentMenu = button('Student menu')
const leave = button('Request leave')
const reason = fieldID('leave-reason')
showAfter(studentUI, '/dashboard', 'Keyboard opens the mobile Student navigation drawer', 'Student menu', studentMenu, dialog, { width: 360, keyboard: true })
closeWithEscape(studentUI, '/dashboard', 'Escape closes the Student drawer and restores focus', 'Student menu', studentMenu, { width: 360 })
scenario(studentUI, '/dashboard', 'Mobile Student drawer closes when a destination is chosen', 'Open the Student menu and select Academy Fees.', 'Student fees open and the navigation dialog closes.', async page => {
  await studentMenu(page).click()
  await visible(dialog(page).getByRole('link', { name: /Academy Fees/i })).click()
  await expect(page).toHaveURL(url => url.pathname === '/dashboard/fees')
  await expect(dialog(page)).toBeHidden()
}, { width: 360 })
scenario(studentUI, '/dashboard/fees', 'Desktop Student navigation identifies the current fees page', 'Open Academy Fees and inspect its sidebar link.', 'The sidebar fees link exposes aria-current=page.', async page => {
  await expect(page.getByRole('navigation', { name: 'Student dashboard' }).getByRole('link', { name: /Academy Fees/ })).toHaveAttribute('aria-current', 'page')
})
scenario(studentUI, '/dashboard/attendance', 'Mobile Student bottom bar identifies Attendance', 'Open Student Attendance on a phone and inspect the quick attendance link.', 'The quick Attendance link is current and visible.', async page => {
  const quick = page.getByLabel('Quick mobile tabs').getByRole('link', { name: 'Attendance', exact: true })
  await shown(quick)
  await expect(quick).toHaveAttribute('aria-current', 'page')
}, { width: 360 })
closeWithEscape(studentUI, '/dashboard/attendance', 'Escape restores focus after the Student leave form', 'Request leave', leave)
scenario(studentUI, '/dashboard/attendance', 'Blank leave reason disables the submit action', 'Open Request leave and leave the reason blank.', 'Submit request is disabled.', async page => {
  await leave(page).click()
  await expect(reason(page)).toHaveValue('')
  await expect(dialog(page).getByRole('button', { name: 'Submit request' })).toBeDisabled({ timeout: 10000 })
}, { demo: true })
scenario(studentUI, '/dashboard/attendance', 'A leave reason enables the form action', 'Open Request leave and type a reason without sending it.', 'The reason is retained in the form and Submit request activates.', async page => {
  await leave(page).click()
  await reason(page).fill('School chess tournament')
  await expect(reason(page)).toHaveValue('School chess tournament')
  await expect(button('Submit request')(page)).toBeEnabled()
}, { demo: true })
scenario(studentUI, '/dashboard/attendance', 'The leave form Tab order reaches the date from Batch', 'Open Request leave, focus the Batch field, and press Tab.', 'Focus moves to Leave date.', async page => {
  await leave(page).click()
  await fieldID('leave-batch')(page).focus()
  await page.keyboard.press('Tab')
  await expect(fieldID('leave-date')(page)).toBeFocused()
}, { demo: true })
scenario(studentUI, '/dashboard/attendance', 'A saved leave request announces success and appears in history', 'Enter an enrolled batch, future date and a distinct reason, then submit the request.', 'Leave request saved is announced and the new reason appears in history.', async (page, run) => {
  const marker = `UI test leave ${Date.now()}`
  let recordId: string | undefined
  const admin = await run.page('admin')
  const headers = { Origin: base }
  const findNotices = async (message: string) => {
    const response = await admin.request.get('/api/notifications', { headers, params: { 'where[message][equals]': message, limit: '100' } })
    verify(response.ok(), 'Could not identify the disposable coach notification.')
    return (await response.json()).docs as { id: string }[]
  }
  let coachNotice = ''
  let preexisting = new Set<string>()
  try {
    await leave(page).click()
    const batch = fieldID('leave-batch')(page)
    const choice = await batch.locator('option:not([disabled])').first().innerText()
    await batch.selectOption({ label: choice })
    const date = new Date(Date.now() + (60 + Math.floor(Math.random() * 200)) * 86400000).toISOString().slice(0, 10)
    coachNotice = `A student requested leave for ${choice} on ${date}.`
    preexisting = new Set((await findNotices(coachNotice)).map(notice => notice.id))
    await fieldID('leave-date')(page).fill(date)
    await reason(page).fill(marker)
    const [response] = await Promise.all([
      page.waitForResponse(response => response.url().endsWith('/api/attendance-leave-requests') && response.request().method() === 'POST'),
      button('Submit request')(page).click(),
    ])
    const body = await response.json()
    recordId = body.doc?.id
    verify(response.ok() && recordId, 'The demo leave request was rejected.')
    await shown(text('Leave request saved')(page))
    await shown(text(marker)(page))
  } finally {
    if (recordId) {
      verify((await admin.request.delete(`/api/attendance-leave-requests/${recordId}`, { headers })).ok(), 'Could not remove the disposable leave request.')
      for (const notice of await findNotices(coachNotice)) {
        if (preexisting.has(notice.id)) continue
        verify((await admin.request.delete(`/api/notifications/${notice.id}`, { headers })).ok(), 'Could not remove the disposable coach notification.')
      }
    }
  }
}, { demo: true })
scenario(studentUI, '/dashboard/attendance', 'Attendance calendar can return from the next month', 'Record the displayed month, press Next month, then Previous month.', 'The month changes and then returns to the original value.', async page => {
  const month = button('Next month')(page).locator('..').locator('span').first()
  const original = await month.innerText()
  await button('Next month')(page).click()
  await expect(month).not.toHaveText(original)
  await button('Previous month')(page).click()
  await expect(month).toHaveText(original)
})
scenario(studentUI, '/dashboard/classrooms', 'Keyboard switching to Past Sessions updates the selected classroom state', 'Focus Past Sessions and press Enter.', 'Past Sessions is selected and Upcoming & Live is deselected.', async (page, run) => {
  await enter(button('Past Sessions'))(page, run)
  await expect(button('Past Sessions')(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(button('Upcoming & Live')(page)).toHaveAttribute('aria-pressed', 'false')
}, { demo: true })
scenario(studentUI, '/dashboard/quizzes', 'An assigned quiz opens with its title after keyboard activation', 'Focus the Calculate under the rapid clock quiz link and press Enter.', 'The quiz detail opens and shows its title.', async (page, run) => {
  const quiz = link('Calculate under the rapid clock quiz')
  const href = await quiz(page).getAttribute('href')
  verify(href?.startsWith('/dashboard/quizzes/'), 'The quiz link does not point to a Student quiz detail page.')
  await enter(quiz)(page, run)
  await expect(page).toHaveURL(new URL(href!, base).href, { timeout: 20000 })
  await shown(heading('Calculate under the rapid clock quiz')(page))
}, { demo: true })
scenario(studentUI, '/dashboard', 'Keyboard expansion announces the homework card state', 'Focus the first Open homework button and press Enter.', 'The same homework control is expanded.', async page => {
  const control = button(/^Open$/)(page)
  await control.focus()
  await page.keyboard.press('Enter')
  await expect(visible(page.getByRole('button', { name: 'Hide', exact: true }))).toHaveAttribute('aria-expanded', 'true')
}, { demo: true })
scenario(studentUI, '/dashboard/fees', 'Payment region survives a browser reload', 'Choose Outside India in Preferred payment region and reload.', 'The international preference persists, then the prior preference is restored.', async page => {
  const select = label('Preferred payment region')(page)
  const original = await select.inputValue()
  try {
    await select.selectOption('international')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(select).toHaveValue('international')
  } finally { await select.selectOption(original) }
})
showAfter(studentUI, '/dashboard/guardian', 'Keyboard tab switch shows Aarav’s report', 'Aarav Mehta', button('Aarav Mehta'), heading('Aarav Mehta'), { keyboard: true, role: 'guardian', demo: true })
scenario(studentUI, '/dashboard/book-session?payment=cancelled', 'Booking return announces a cancelled payment', 'Open the cancelled-payment return for private coaching.', 'A status message reports that the payment was cancelled.', async page => {
  await shown(visible(page.getByRole('status').filter({ hasText: /cancelled/i })))
})
scenario(studentUI, '/dashboard/fees', 'Free learner gets an empty fee history instead of a pay action', 'Open Academy fees as the free demo student and inspect the fee list.', 'The empty fee message is visible and there is no Pay fee action.', async page => {
  await shown(heading('No academy fee records yet')(page))
  await expect(button('Pay fee')(page)).toBeHidden()
}, { role: 'free', demo: true })

const coachUI = module(48, 'Coach workspace responsive and keyboard UI', 'coaching', 'coach')
responsive(coachUI, [
  ['/coach', 'Coach overview', heading('Coach Dashboard')], ['/coach/students', 'Coach roster', heading('My students')],
  ['/coach/attendance', 'Coach attendance', heading('Attendance Hub')], ['/coach/classrooms', 'Coach classrooms', heading('Live classrooms')],
  ['/coach/reviews', 'Game review queue', heading('Game Review Queue')], ['/coach/schedule', 'Coach timetable', heading('Academy schedule')],
  ['/coach/tournaments', 'Coach tournament workspace', heading('Tournament pairings')], ['/coach/exhibitions', 'Coach exhibitions', heading('Host an exhibition')],
  ['/coach/ai-tools', 'Coach AI workspace', heading('Coaching AI Tools')], ['/coach/sign-in', 'Coach sign-in', heading('Coach Panel'), 'guest'],
])
const coachMenu = button('Coach menu')
showAfter(coachUI, '/coach', 'Keyboard opens the mobile Coach navigation drawer', 'Coach menu', coachMenu, dialog, { width: 360, keyboard: true })
closeWithEscape(coachUI, '/coach', 'Escape closes the Coach drawer and restores focus', 'Coach menu', coachMenu, { width: 360 })
scenario(coachUI, '/coach/reviews', 'Mobile Coach bottom bar identifies Reviews as current', 'Open the Coach review queue on a phone and inspect the quick Reviews link.', 'The Reviews link is current and visible.', async page => {
  const quick = page.getByLabel('Quick mobile tabs').getByRole('link', { name: 'Reviews', exact: true })
  await shown(quick)
  await expect(quick).toHaveAttribute('aria-current', 'page')
}, { width: 360 })
fillResult(coachUI, '/coach/students', 'An unmatched roster query displays the Coach roster empty state', hint('Search students or groups'), 'qa-no-such-learner', heading('No students found'))
scenario(coachUI, '/coach/students', 'Coach batch filter narrows the roster to Riverside learners', 'Select Riverside Foundations from Filter by batch.', 'Meera Iyer is visible and Arjun Varma is outside the filtered roster.', async page => {
  await label('Filter by batch')(page).selectOption({ label: 'Riverside Foundations' })
  await shown(text('Meera Iyer')(page))
  await expect(text('Arjun Varma')(page)).toBeHidden()
}, { demo: true })
scenario(coachUI, '/coach/students', 'Clearing a roster query restores the learner list', 'Search for an unmatched name, then clear the query.', 'The empty state disappears and Meera Iyer is visible again.', async page => {
  const search = hint('Search students or groups')(page)
  await search.fill('qa-roster-empty')
  await shown(heading('No students found')(page))
  await search.clear()
  await shown(text('Meera Iyer')(page))
}, { demo: true })
scenario(coachUI, '/coach/students', 'Coach can close an unsubmitted homework assignment form', 'Open Homework Tracker, open Assign homework, then use Close form.', 'The assignment form closes before anything is saved.', async page => {
  await button('Homework Tracker')(page).click()
  await button('Assign homework')(page).click()
  const input = hint('Lucena Position Drill')(page)
  await shown(input)
  await button('Close form')(page).click()
  await expect(input).toBeHidden()
}, { demo: true })
fillResult(coachUI, '/coach/reviews', 'An unmatched review query displays a clear empty state', hint('Search by student, game title, or note'), 'qa-review-no-results', heading('No game reviews match your filter'))
showAfter(coachUI, '/coach/reviews', 'The Coach review sort button toggles to oldest first', 'Sort: Newest', button('Sort: Newest'), button('Sort: Oldest first'), { keyboard: true })
scenario(coachUI, '/coach/reviews', 'Selecting Completed filters the review list to completed items', 'Activate the Completed filter and inspect the displayed review controls.', 'Completed reviews show View Review and pending review actions are hidden.', async (page, run) => {
  await enter(button(/^Completed \(/))(page, run)
  await shown(link('View Review')(page))
  await expect(link('Open Review')(page)).toBeHidden()
}, { demo: true })
showAfter(coachUI, '/coach/schedule', 'Keyboard switches the schedule to branch groups', 'By Branch', button('By Branch'), text('Riverside Chess Centre'), { keyboard: true, demo: true })
scenario(coachUI, '/coach/attendance', 'Typing a session topic retains the coach’s input', 'Enter a sample topic in the attendance form without saving.', 'The session topic field retains the typed text.', async page => {
  const topic = label('Session Topic')(page)
  await topic.fill('Queen-and-pawn endgame dry run')
  await expect(topic).toHaveValue('Queen-and-pawn endgame dry run')
})
scenario(coachUI, '/coach/attendance', 'Keyboard selects an attendance status for a learner', 'Choose Riverside Foundations, focus a learner’s Absent button, and press Space.', 'The learner’s Absent button exposes aria-pressed=true.', async page => {
  const batch = label('Select Batch')(page)
  const option = await batch.getByRole('option', { name: /Riverside Foundations/ }).first().getAttribute('value')
  verify(option, 'The Riverside batch is missing.')
  await batch.selectOption(option)
  const absent = button(/^Absent$/)(page)
  await absent.focus()
  await page.keyboard.press('Space')
  await expect(absent).toHaveAttribute('aria-pressed', 'true')
}, { demo: true })
scenario(coachUI, '/coach/attendance', 'Bulk attendance updates the visible learner status controls', 'Choose Riverside Foundations, mark everyone present, and inspect the learner buttons.', 'The visible learner Present controls are pressed without finalizing attendance.', async page => {
  const batch = label('Select Batch')(page)
  const option = await batch.getByRole('option', { name: /Riverside Foundations/ }).first().getAttribute('value')
  verify(option, 'The Riverside batch is missing.')
  await batch.selectOption(option)
  await shown(button(/^Present$/)(page))
  await button('Mark All Present')(page).click()
  expect(await page.getByRole('button', { name: 'Present', exact: true }).filter({ visible: true }).count()).toBeGreaterThan(0)
  await expect(page.getByRole('button', { name: 'Present', exact: true, pressed: false })).toHaveCount(0)
}, { demo: true })
attributeAfter(coachUI, '/coach/classrooms', 'The Coach upcoming classroom toggle reports its selected state', 'Focus Upcoming & Live and press Enter.', button('Upcoming & Live'), 'aria-pressed', 'true', enter(button('Upcoming & Live')))
scenario(coachUI, '/coach/exhibitions', 'The exhibition form rejects an oversized board count before posting', 'Enter an exhibition name and set the number of boards to nine.', 'The board-count input reports range overflow.', async page => {
  await label('Exhibition name')(page).fill('UI test exhibition draft')
  const boards = label('Number of boards')(page)
  await boards.fill('9')
  expect(await boards.evaluate((node: HTMLInputElement) => node.validity.rangeOverflow)).toBe(true)
})
showAfter(coachUI, '/coach/ai-tools', 'Keyboard switching shows the game annotation workspace', 'PGN Annotator & Auditor', button('PGN Annotator & Auditor'), page => visible(page.locator('textarea')), { keyboard: true })
scenario(coachUI, '/coach/ai-tools', 'The sample curriculum can be loaded without calling the AI provider', 'Open the curriculum tab and activate Load Sample with the keyboard.', 'The example levels and chess topic are filled in locally.', async (page, run) => {
  await enter(button('Load Sample'))(page, run)
  await expect(label('Target Level')(page)).not.toHaveValue('')
  await expect(label('Core Chess Topic')(page)).not.toHaveValue('')
})

const adminUI = module(49, 'Admin management responsive and keyboard UI', 'admin', 'admin')
const reminders = '/admin/whatsapp-fee-reminders'
const users = '/admin/collections/users'
const payment = '/admin/globals/payment-settings'
responsive(adminUI, [
  ['/admin', 'Admin overview', heading('Admin Dashboard')], [users, 'Admin user directory', heading('Users')],
  ['/admin/collections/batches', 'Admin batch list', heading('Batches')], ['/admin/collections/academy-fees', 'Admin fee ledger', heading('Academy Fees')],
  ['/admin/collections/academy-fees/create', 'Admin fee editor', field('title')], [payment, 'Admin payment settings', button('Fee Structure & Model')],
  ['/admin/globals/academy-branding', 'Admin branding settings', field('displayName')], ['/admin/globals/ai-settings', 'Admin AI settings', field('enabled')],
  [reminders, 'Admin WhatsApp reminder workspace', heading('WhatsApp Fee Reminders')], ['/admin/branch-schedules', 'Admin branch schedules', heading('Manage branch schedules')],
])
const nameSearch = hint('Search by Name')
fillResult(adminUI, users, 'Admin search finds Isha Menon by name', nameSearch, 'Isha Menon', link('Isha Menon'), { demo: true })
scenario(adminUI, users, 'Admin search shows feedback for an unmatched name', 'Enter an unmatched name and wait for the Users search to update.',
  'The Users list displays No Results.', async page => {
    const query = 'qa-no-user-by-this-name'
    await expect(page.locator('.list-controls__toggle-columns')).toBeEnabled({ timeout: 10000 })
    await nameSearch(page).fill(query)
    await expect(page).toHaveURL(url => url.searchParams.get('search') === query, { timeout: 15000 })
    await shown(text('No Results.')(page))
  })
scenario(adminUI, users, 'The Admin name column can be sorted with the keyboard', 'Focus Sort by Name Ascending and activate it.', 'The collection URL records the chosen name sort.', async (page, run) => {
  await enter(button('Sort by Name Ascending'))(page, run)
  await expect(page).toHaveURL(url => url.searchParams.get('sort') === 'name', { timeout: 15000 })
})
showAfter(adminUI, users, 'The Admin columns menu offers user email as a column', 'Columns',
  page => page.locator('.list-controls__toggle-columns'), page => page.locator('.pill-selector__pill').filter({ hasText: /^Email$/ }), { keyboard: true })
showAfter(adminUI, users, 'The Admin filters menu explains that no filters are set', 'Filters',
  page => page.locator('.list-controls__toggle-where'), text('No filters set'), { keyboard: true })
scenario(adminUI, '/admin/collections/academy-fees/create', 'The fee editor preserves an unsaved amount', 'Type a sample amount in the Admin fee editor and move focus to the next control.', 'The editor retains the exact amount without creating a fee.', async page => {
  const amount = field('amount')(page)
  await amount.fill('1250')
  await page.keyboard.press('Tab')
  await expect(amount).toHaveValue('1250')
})
scenario(adminUI, '/admin/globals/academy-branding', 'The branding name editor accepts text without a save', 'Replace the local display-name input with a preview value and leave the field.', 'The unsaved preview name remains in the field.', async page => {
  const name = field('displayName')(page)
  await name.fill('Sample brand preview')
  await page.keyboard.press('Tab')
  await expect(name).toHaveValue('Sample brand preview')
})
scenario(adminUI, '/admin/globals/ai-settings', 'Space toggles the AI availability checkbox without saving', 'Focus Enable AI Coaching Ecosystem and press Space twice.', 'The checkbox changes state and returns to its original state.', async page => {
  const enabled = field('enabled')(page)
  await expect(enabled).toBeEnabled({ timeout: 10000 })
  const original = await enabled.isChecked()
  await enabled.focus()
  await page.keyboard.press('Space')
  await expect(enabled).toBeChecked({ checked: !original })
  await page.keyboard.press('Space')
  await expect(enabled).toBeChecked({ checked: original })
})
showAfter(adminUI, payment, 'Keyboard switching exposes the bank account form', 'Bank & WhatsApp Transfer', button('Bank & WhatsApp Transfer'), field('bankDetails__accountName'), { keyboard: true })
showAfter(adminUI, payment, 'Keyboard switching exposes the Stripe publishable-key input', 'Stripe Config', button('Stripe Config'), field('stripePublishableKey'), { keyboard: true })
scenario(adminUI, reminders, 'An unmatched reminder history search shows an empty result', 'Type an unmatched fee name and submit the History search with Enter.', 'The delivery history reports that no reminders match.', async page => {
  const search = label('Search by student or fee')(page)
  await search.fill('qa-no-such-reminder')
  await search.press('Enter')
  await shown(text('No reminders match this search')(page))
}, { demo: true })
showAfter(adminUI, reminders, 'Keyboard connection check reports that simulation is ready', 'Check connection', button('Check connection'), text('Simulation is ready'), { keyboard: true, demo: true })
scenario(adminUI, reminders, 'Invalid WhatsApp template characters are rejected in the form', 'Enter spaces and capital letters into Template name and inspect its validation state.', 'The template input reports a pattern mismatch.', async page => {
  const name = label('Template name')(page)
  await name.fill('Bad Template Name')
  expect(await name.evaluate((node: HTMLInputElement) => node.validity.patternMismatch)).toBe(true)
})
scenario(adminUI, reminders, 'An unsaved reminder template change disables test delivery', 'Change Template name and inspect the test-send button without saving.', 'Send test message is disabled while the template is unsaved.', async page => {
  const name = label('Template name')(page)
  await name.fill('academy_ui_draft')
  await expect(button('Send test message')(page)).toBeDisabled()
})
scenario(adminUI, reminders, 'Keyboard expansion reveals the provider template setup instructions', 'Focus the WhatsApp template setup summary and press Enter.', 'The instructions expand and show the template-variable guidance.', async (page, run) => {
  const summary: Target = p => visible(p.locator('summary').filter({ hasText: 'Template setup' }))
  await enter(summary)(page, run)
  await expect(summary(page).locator('..')).toHaveAttribute('open', '')
})
scenario(adminUI, reminders, 'A reminder schedule edit is saved and persists across a reload', 'Toggle the first reminder stage and save, reload to verify the new state, then restore the original choice.',
  'The settings status announces the save, the changed stage persists, and the prior setting is restored.', async page => {
    const stage = label('3 days before')(page)
    const original = await stage.isChecked()
    try {
      await stage.setChecked(!original)
      await button('Save settings')(page).click()
      await shown(text('Reminder settings saved')(page))
      await page.reload({ waitUntil: 'domcontentloaded' })
      await expect(stage).toBeChecked({ checked: !original })
    } finally {
      await stage.setChecked(original)
      await button('Save settings')(page).click()
      await shown(text('Reminder settings saved')(page))
    }
  }, { demo: true })
scenario(adminUI, reminders, 'The reminders switch exposes its keyboard state before saving', 'Focus Enable automatic reminders and press Space twice without saving.', 'The switch changes state and then returns to its original state.', async page => {
  const toggle = visible(page.getByRole('switch', { name: 'Enable automatic reminders' }))
  const original = await toggle.isChecked()
  await toggle.focus()
  await page.keyboard.press('Space')
  await expect(toggle).toBeChecked({ checked: !original })
  await page.keyboard.press('Space')
  await expect(toggle).toBeChecked({ checked: original })
})
scenario(adminUI, reminders, 'A pending connection request prevents duplicate clicks and then announces results', 'Pause Check connection in the browser, inspect the disabled control, and release the response.', 'Check connection disables while the simulated request is pending and becomes available after status appears.', async page => {
  let release!: () => void
  const pending = new Promise<void>(resolve => { release = resolve })
  const handler = async (route: import('playwright').Route) => {
    if (route.request().method() !== 'POST') return route.continue()
    await pending
    return route.fulfill({ json: { message: 'UI connection check completed.' } })
  }
  await page.route('**/api/academy/whatsapp-fees', handler)
  try {
    const check = button('Check connection')(page)
    await check.click()
    await expect(check).toBeDisabled()
    release()
    await shown(text('UI connection check completed')(page))
    await expect(check).toBeEnabled()
  } finally { release(); await page.unroute('**/api/academy/whatsapp-fees', handler) }
}, { demo: true })

const sharedUI = module(50, 'Shared navigation, focus and feedback UI', 'auth', 'guest')
const publicMenu = button('Open navigation menu')
const command = button('Open command search')
const commandInput = hint('Type a command')
const theme = button('Toggle Dark and Light Mode')
const bell = button(/^Notifications$/i)
const closeBell = button('Close notifications')

closeWithEscape(sharedUI, '/', 'Escape restores focus to the public navigation menu', 'Open navigation menu', publicMenu, { width: 360 })
for (const [route, area, trigger, role] of [
  ['/dashboard', 'Student', studentMenu, 'student'],
  ['/coach', 'Coach', coachMenu, 'coach'],
] as const) {
  scenario(sharedUI, route, `Keyboard activation of Close collapses the ${area} menu`, 'Open the mobile menu, focus its Close button, and press Enter.',
    'The drawer disappears and the menu trigger announces aria-expanded=false.', async (page, run) => {
      await trigger(page).click()
      await shown(dialog(page))
      await enter(page => dialog(page).getByRole('button', { name: 'Close', exact: true }))(page, run)
      await expect(dialog(page)).toBeHidden()
      await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false')
    }, { role, width: 360 })
}
for (const [route, area, trigger, role] of [
  ['/', 'public navigation', publicMenu, 'guest'],
  ['/dashboard', 'Student navigation', studentMenu, 'student'],
  ['/coach', 'Coach navigation', coachMenu, 'coach'],
] as const) {
  scenario(sharedUI, route, `Reverse Tab wraps focus within the ${area} drawer`, 'Open the drawer, focus its first control, and press Shift+Tab.',
    'Focus moves to the last control inside the drawer.', async page => {
      await trigger(page).click()
      const controls = dialog(page).locator('button:not([disabled]), a[href]').filter({ visible: true })
      await controls.first().focus()
      await page.keyboard.press('Shift+Tab')
      await expect(controls.last()).toBeFocused()
    }, { role, width: 360 })
}

scenario(sharedUI, '/', 'Command search transfers focus to the query', 'Open command search and inspect focus before typing.',
  'The search input receives focus automatically.', async page => {
    await command(page).click()
    await expect(commandInput(page)).toBeFocused()
  }, { width: 360 })
scenario(sharedUI, '/', 'Escape closes the command palette', 'Open command search, type a query, then press Escape.',
  'The command input disappears.', async page => {
    await command(page).click()
    await commandInput(page).fill('chess')
    await page.keyboard.press('Escape')
    await expect(commandInput(page)).toBeHidden()
  }, { width: 360 })

for (const [route, area, role] of [
  ['/', 'public site', 'guest'],
  ['/dashboard', 'Student dashboard', 'student'],
  ['/coach', 'Coach dashboard', 'coach'],
] as const) {
  scenario(sharedUI, route, `The ${area} remembers a keyboard-selected theme`, 'Focus the theme control, press Enter, and reload the page.',
    'The selected color mode survives reload and can be switched back.', async (page, run) => {
      const html = page.locator('html')
      await expect(html).toHaveAttribute('data-theme', /^(light|dark)$/)
      const original = await html.getAttribute('data-theme')
      const selected = original === 'dark' ? 'light' : 'dark'
      await enter(theme)(page, run)
      await expect(html).toHaveAttribute('data-theme', selected)
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 })
      if (role === 'guest') await page.locator('header[data-interactive="true"]').waitFor({ timeout: 45000 })
      await expect(html).toHaveAttribute('data-theme', selected)
      await enter(theme)(page, run)
      await expect(html).toHaveAttribute('data-theme', original!)
    }, { role })
}

for (const [route, area, role] of [
  ['/dashboard', 'Student', 'student'],
  ['/coach', 'Coach', 'coach'],
] as const) {
  scenario(sharedUI, route, `${area} notification button announces expanded and collapsed states`, 'Open Notifications with Enter and close the panel with its labeled shortcut.',
    'The bell exposes aria-expanded=true while open and false after closing.', async (page, run) => {
      await expect(bell(page)).toHaveAttribute('aria-expanded', 'false')
      await enter(bell)(page, run)
      await expect(bell(page)).toHaveAttribute('aria-expanded', 'true')
      await closeBell(page).click()
      await expect(bell(page)).toHaveAttribute('aria-expanded', 'false')
      await expect(closeBell(page)).toBeHidden()
    }, { role })
}

scenario(sharedUI, '/dashboard', 'Notification loading gives way to an explicit empty state', 'Delay the demo notification response, open the panel, then release an empty response.',
  'The panel displays Loading and then No notifications yet.', async page => {
    let release!: () => void
    const pending = new Promise<void>(resolve => { release = resolve })
    const pattern = '**/api/notifications?*'
    const handler = async (route: import('playwright').Route) => {
      await pending
      await route.fulfill({ json: { docs: [] } })
    }
    await page.route(pattern, handler)
    try {
      await page.reload()
      await bell(page).click()
      await shown(text('Loading...')(page))
      release()
      await shown(text('No notifications yet')(page))
    } finally { release(); await page.unroute(pattern, handler) }
  }, { role: 'student' })

attributeAfter(sharedUI, '/coach/schedule', 'Desktop Coach navigation announces the current Schedule page',
  'Open Schedule and inspect its sidebar link.', page => page.getByRole('navigation', { name: 'Coach dashboard', exact: true }).getByRole('link', { name: 'Schedule', exact: true }),
  'aria-current', 'page', async () => {}, 'coach')
scenario(sharedUI, reminders, 'Tab displays a visible focus indicator on the reminder Save settings action', 'Tab forward from the last preceding control until Save settings has focus.',
  'Save settings matches the browser’s keyboard focus state and has a visible outline or ring.', async page => {
    const save = button('Save settings')(page)
    const preceding = label('Template language code')(page)
    await preceding.focus()
    await page.keyboard.press('Tab')
    await expect(save).toBeFocused()
    const indicator = await save.evaluate(node => {
      const style = getComputedStyle(node)
      return node.matches(':focus-visible') && (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0 || style.boxShadow !== 'none')
    })
    verify(indicator, 'Save settings has no visible keyboard focus indicator.')
  }, { role: 'admin' })
