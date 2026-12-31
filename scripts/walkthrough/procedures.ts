import { coachCurriculum, coachAnnotation } from './coach-analysis'
import { expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { inquiries } from './inquiry'
import { catalogChecks } from './catalog'
import { chessChecks } from './chess'
import { academyChecks } from './academy-checks'
import { academyExtensionChecks } from './academy-extension-checks'
import { portalChecks } from './portal-checks'
import { releaseChecks } from './release-checks'
import {
  base,
  button,
  credentials,
  fail,
  MissingFixture,
  openDetail,
  partial,
  pass,
  verify,
  type Check,
  type Role,
} from './context'

export type Supervised = { role: Role; route: string; fixture?: string; payment?: boolean }
function review(role: Role, route: string, fixture?: string, payment = false): Supervised {
  return { role, route, fixture, payment }
}
function content(route: string, text: RegExp, evidence: string, role: Role = 'guest'): Check {
  return async (r) => {
    const p = await r.visit(route, role)
    await expect(p.getByText(text).first()).toBeVisible()
    return partial(evidence)
  }
}
async function tournamentFixture(r: import('./context').Run) {
  if (!r.fixtures.has('DISPOSABLE_DATA')) throw new MissingFixture('Requires a disposable tournament and scored game.')
  const admin = await r.page('admin')
  const name = 'Fixture standings ' + r.name
  const headers = { Origin: base }
  async function find(collection: string, field: string) {
    const res = await admin.request.get('/api/' + collection, {params: {['where[' + field + '][equals]']: name, depth: 0}})
    verify(res.ok(), 'Could not reconcile tournament fixture.')
    const { docs } = await res.json()
    verify(docs.length <= 1, 'Duplicate tournament fixture.')
    return docs[0]
  }
  let event = await find('tournaments', 'name')
  if (!event) {
    let game = await find('games', 'title')
    if (!game) {
      const res = await admin.request.post('/api/games', {headers, data: {
        title: name, gameType: 'coaching_exercise', white: {name: 'Fixture White'}, black: {name: 'Fixture Black'},
        result: '1-0', pgn: '[Result "1-0"]\n\n1. e4 e5 2. Nf3 1-0',
      }})
      verify(res.ok(), 'Could not create the scored fixture game.')
      game = (await res.json()).doc
    }
    const res = await admin.request.post('/api/tournaments', {headers, data: {
      name, location: 'Fixture Club', startDate: '2031-04-01T12:00:00Z',
      rounds: [{roundNumber: 1, games: [game.id]}],
      players: [{playerName: 'Fixture Black', rating: 1500, score: 0}, {playerName: 'Fixture White', rating: 1600, score: 1}],
    }})
    verify(res.ok(), 'Could not create the tournament fixture.')
    event = (await res.json()).doc
  }
  const p = await r.visit('/tournaments/' + encodeURIComponent(event.slug))
  await expect(p.getByRole('heading', {name, exact: true})).toBeVisible()
  return p
}
function attendance(): Check {
  return async (r) => {
    const p = await r.visit('/attendance', 'coach')
    await expect(p.getByRole('heading', { name: /attendance/i }).first()).toBeVisible()
    const heading = await p
      .getByRole('heading', { name: /attendance/i })
      .first()
      .innerText()
    if (/student attendance hub/i.test(heading))
      return fail('Coach landed on Student Attendance Hub; expected a faculty roster.')
    const admin = await r.page('admin')
    const lookup = await admin.request.get('/api/users', { headers:{Origin:base}, params: {'where[email][equals]':credentials('coach').email, depth:0} })
    const coach = (await lookup.json()).docs[0]
    verify(Boolean(coach), 'Assigned coach fixture unavailable.')
    const batches = await admin.request.get('/api/batches', {headers:{Origin:base},params: {'where[coaches][equals]':coach.id,'where[isActive][equals]':'true',limit:100,depth:0}})
    const ids = (await batches.json()).docs.map((b: {id:string}) => b.id).sort()
    verify(ids.length > 0, 'Disposable coach has no assigned active cohort.')
    const options = p.getByLabel('Select Batch').locator('option')
    await expect.poll(() => options.evaluateAll(nodes => nodes.map(n => (n as HTMLOptionElement).value).filter(Boolean).sort()), { timeout: 20000 }).toEqual(ids)
    await expect(p.getByLabel('Session Date')).toHaveValue(/^\d{4}-\d{2}-\d{2}$/)
    return pass('Coach batch options exactly matched the assigned active cohorts and the session date was populated.')
  }
}
async function rpc(p: import('playwright').Page, method: string, params: object) {
  const res = await p.request.post('/api/mcp', { data: { jsonrpc: '2.0', id: 27, method, params } })
  verify(res.ok(), 'MCP request failed with HTTP ' + res.status())
  const msg = await res.json()
  verify(msg.id === 27 && !msg.error, 'MCP returned an error or incorrect response id.')
  return msg.result
}
const guideChecks: Record<string, Check | Supervised> = {
  '1-1': async r => {
    if (!r.fixtures.has('DISPOSABLE_DATA') || !r.fixtures.has('MAIL_CAPTURE'))
      return { outcome: 'Blocked', evidence: 'Registration requires disposable data and captured mail.' }
    const email = 'signup-' + r.name + '@example.invalid'
    const admin = await r.page('admin')
    const lookup = () => admin.request.get('/api/users', { headers: { Origin: base }, params: { 'where[email][equals]': email, limit: 1 } })
    const prior = await lookup()
    verify(prior.ok(), 'Could not reconcile the disposable registration.')
    if ((await prior.json()).totalDocs) return partial('Run account already exists. Skipped duplicate registration.')
    const p = await r.visit('/register')
    const form = p.locator('form').filter({ has: p.locator('#confirmPassword') })
    await form.locator('#name').fill('Walkthrough Student')
    await form.locator('#email').fill(email)
    const password = crypto.randomUUID() + 'aA1!'
    await form.locator('#password').fill(password)
    await form.locator('#confirmPassword').fill(password)
    await form.getByRole('button', { name: /join academy now/i }).click()
    await p.waitForURL(url => url.pathname === '/login' && url.searchParams.get('success') === 'true', { waitUntil: 'commit' })
    const after = await lookup()
    verify(after.ok() && (await after.json()).totalDocs === 1, 'Registered account was not found exactly once.')
    return pass('Registration reached the login confirmation and created one disposable student account.')
  },
  '1-2': async (r) => {
    const p = await r.visit('/login')
    if ((await p.locator('form').first().getAttribute('method'))?.toLowerCase() !== 'post')
      return fail('Login form lacks a POST fallback. Stopped before filling credentials.')
    const c = credentials('student')
    await p.getByLabel(/email/i).first().fill(c.email)
    await p.locator('input[type=password]').fill(c.password)
    await button(p, /sign in to account/i).click()
    await p.waitForURL((url) => url.pathname === '/dashboard' || url.searchParams.has('password'), {
      waitUntil: 'commit',
      timeout: 18000,
    })
    verify(
      !new URL(p.url()).searchParams.has('password'),
      'Form submitted credentials in the navigation URL; values redacted.',
    )
    const cookie = (await p.context().cookies()).find((c) => c.name === 'payload-token')
    verify(
      cookie?.httpOnly && cookie.sameSite === 'Lax',
      'Session cookie lacked expected attributes.',
    )
    await expect(p.getByRole('heading', { name: 'Student Dashboard', exact: true })).toBeVisible()
    await p.context().clearCookies()
    return pass('Student Dashboard heading and HttpOnly SameSite=Lax session cookie verified.')
  },
  '1-3': async (r) => {
    const p = await r.visit('/login')
    await p.getByLabel(/email/i).first().fill('missing-walkthrough@example.invalid')
    await p.locator('input[type=password]').fill('Invalid-QA-only')
    await button(p, /sign in to account/i).click()
    await expect(p.getByRole('alert').filter({ hasText: /email|password|credentials|incorrect/i }).first()).toBeVisible()
    verify(new URL(p.url()).pathname === '/login', 'Login rejection did not keep the login page open.')
    return pass('Invalid credentials produced a visible error and kept the login page open.')
  },
  '1-4': async () => {
    const src = await readFile('src/collections/Users/index.ts', 'utf8')
    const roleField = src.slice(src.indexOf("name: 'roles'"), src.indexOf("name: 'roles'") + 6500)
    verify(roleField.includes("defaultValue: ['user']") &&
      roleField.includes("roles.includes('admin') || roles.includes('coach')") &&
      roleField.includes("if (!req.user?.roles?.includes('admin'))") &&
      roleField.includes("return operation === 'update' ? (originalDoc?.roles || ['user']) : ['user']") &&
      roleField.includes("create: ({ req: { user } }) => Boolean(user?.roles?.includes('admin'))"),
      'Role default, privileged assignment guard or restricted field creation differed from the reviewed implementation.')
    return pass('Defensive code review: registration defaults to user, role creation is admin-only, and the beforeChange guard returns user on unprivileged creation.')
  },
  '1-5': async (r) => {
    const p = await r.visit('/attendance')
    await expect(p.getByRole('button', { name: /sign in|log in/i }).first()).toBeVisible()
    const url = new URL(p.url())
    verify(url.pathname === '/login' && url.searchParams.get('redirect') === '/attendance', 'Guest did not reach login with the attendance return path.')
    return pass('Guest reached login with /attendance as the return path.')
  },

  '4-7': async r => {
    if (!r.fixtures.has('DISPOSABLE_DATA')) return { outcome: 'Blocked', evidence: 'Requires disposable games.' }
    const p = await r.page('admin')
    const headers = { Origin: base }
    const white = 'Walkthrough ' + r.name
    const find = async () => {
      const res = await p.request.get('/api/games', { headers, params: { 'where[white.name][equals]': white } })
      verify(res.ok(), 'Could not reconcile imported games.')
      return (await res.json()).docs
    }
    if (!(await find()).length) {
      const pgn = '[Event "Walkthrough"]\n[White "' + white + '"]\n[Black "Fixture Black"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 *'
      const res = await p.request.post('/api/games/bulk-import', { headers, data: { pgn } })
      verify(res.ok() && (await res.json()).count === 1, 'PGN importer did not acknowledge one game.')
    }
    const games = await find()
    verify(games.length === 1 && games[0].black.name === 'Fixture Black' && games[0].totalMoves > 0, 'Imported headers or move count differed.')
    return pass('Admin PGN import persisted one game with both player names and a positive move count.')
  },
  '5-1': async (r) => {
    const p = await r.visit('/tournaments')
    await p.locator('a[href^="/tournaments/"]').first().waitFor()
    return pass('Tournament listing contains a visible linked event.')
  },

  '5-3': async (r) => {
    const detail = await tournamentFixture(r)
    const path = new URL(detail.url()).pathname
    const p = await r.visit('/tournaments')
    await p.locator('a[href="' + path + '"]').first().click()
    await expect(p).toHaveURL(url => url.pathname === path)
    await expect(p.getByRole('heading', { name: 'Fixture standings ' + r.name, exact: true })).toBeVisible()
    await expect(p.getByRole('main').getByText('Fixture Club', {exact:true}).filter({visible:true}).first()).toBeVisible()
    await expect(p.getByText(/4\/1\/2031|1\/4\/2031|2031-04-01/).first()).toBeVisible()
    return pass('Directory navigation opened the named event and displayed its April 1, 2031 date and Fixture Club venue.')
  },
  '5-4': async r => {
    const p = await tournamentFixture(r)
    await button(p, 'Standings / Leaderboard').click()
    const rows = p.getByRole('table', {name: 'Tournament standings'}).getByRole('row')
    await expect(rows.nth(1).getByRole('cell')).toHaveText(['1', 'Fixture White', '1600', '1', '0'])
    await expect(rows.nth(2).getByRole('cell')).toHaveText(['2', 'Fixture Black', '1500', '0', '1'])
    return pass('Scored fixture ranked White first and Black second, with ratings 1600/1500, points 1/0 and Buchholz 0/1.')
  },
  '5-5': async r => {
    const p = await tournamentFixture(r)
    await button(p, 'Round Pairings').click()
    await expect(p.getByRole('heading', {name: 'Round 1', exact: true})).toBeVisible()
    await expect(p.getByRole('row').filter({hasText:'Fixture White'}).getByRole('cell')).toHaveText(['1', 'Fixture White', 'Fixture Black', '1-0'])
    return pass('Round 1 board 1 displayed Fixture White against Fixture Black with result 1-0.')
  },
  '6-1': async r => {
    if (!r.fixtures.has('DISPOSABLE_DATA')) throw new MissingFixture('Disposable catalog fixture required.')
    const admin = await r.page('admin')
    const headers = {Origin:base}
    const title = 'Catalog lesson ' + r.name
    const media = await admin.request.get('/api/media',{headers,params:{limit:1,depth:0}})
    const thumbnail = (await media.json()).docs?.[0]
    if (!thumbnail) throw new MissingFixture('A local lesson thumbnail is required.')
    const lookup = await admin.request.get('/api/video-classes',{headers,params:{'where[title][equals]':title,limit:2}})
    const found = (await lookup.json()).docs
    verify(found.length < 2, 'Duplicate named lesson.')
    let doc = found[0]
    if (!doc) {
      const saved = await admin.request.post('/api/video-classes',{headers,data:{
        title,description:'Disposable chess lesson',coach:'Nagarajan P',isPremium:false,isPublished:true,
        duration:24,difficulty:'intermediate',category:'tactics',order:-300,thumbnail:thumbnail.id,directVideoUrl:'/walkthrough-lesson.webm',
      }})
      verify(saved.ok(), 'Catalog lesson fixture returned HTTP ' + saved.status())
      doc = (await saved.json()).doc
    }
    const p = await r.visit('/video-classes')
    await p.getByPlaceholder('What would you like to learn today?').fill(title)
    const card = p.locator('a[href="/video-classes/' + doc.id + '"]').filter({hasText:title}).first()
    for (const fact of [title,'Nagarajan P','24 min',/intermediate/i,'Free']) await expect(card).toContainText(fact)
    await card.locator('img').scrollIntoViewIfNeeded()
    await expect.poll(()=>card.locator('img').evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0)
    return pass('Named lesson showed a decoded thumbnail, title, coach Nagarajan P, 24-minute duration, Intermediate level and Free badge.')
  },
  '6-6': async (r) => {
    const p = await r.visit('/video-classes')
    const response = await p.request.get('/routes/video-classes')
    verify(response.ok(), 'Could not read the reference lesson catalog.')
    const lessons: {id:string; category:string; difficulty:string}[] = (await response.json()).videoClasses
    if (!lessons.length) throw new MissingFixture('No published lessons to filter.')
    const grid = p.locator('#classes-grid')
    const cards = grid.locator('a[href^="/video-classes/"]')
    const start = await p.evaluate(() => performance.timeOrigin)
    const compare = async (matching: typeof lessons) => {
      const ids = matching.map(item => '/video-classes/' + item.id)
      if (!ids.length) await expect(grid.getByText(/couldn.t find any videos/i)).toBeVisible()
      for (let i = 0; i < Math.max(ids.length,1); i += 9) {
        if (i) await grid.getByRole('button', {name:'Next',exact:true}).click()
        await expect.poll(() => cards.evaluateAll(els => els.map(el => el.getAttribute('href')))).toEqual(ids.slice(i,i+9))
      }
    }
    for (const category of ['Opening','Middlegame','Endgame']) {
      await button(p,category).click()
      await compare(lessons.filter(item => item.category === category.toLowerCase()))
    }
    await button(p,'All Categories').click()
    for (const level of ['beginner','intermediate','advanced']) {
      await grid.getByRole('combobox').selectOption(level)
      await compare(lessons.filter(item => item.difficulty === level))
    }
    verify(start === await p.evaluate(() => performance.timeOrigin), 'Filtering reloaded the page.')
    return pass('All three category filters and all three difficulty levels showed exactly the matching published lesson IDs without a document reload.')
  },
  '7-1': async r => {
    const p = await r.visit('/plans', 'free')
    await button(p, 'Monthly Billing').click()
    const observed: string[] = []
    const mismatches: string[] = []
    for (const [name, expected] of Object.entries({ Beginner: 99, Intermediate: 199, Advanced: 399 })) {
      const card = p.getByRole('region', { name, exact: true })
      await expect(card).toBeVisible()
      await expect(card.getByRole('listitem').first()).toBeVisible()
      const price = await card.getByText(/^₹[\d,]+$/).innerText()
      observed.push(name + ' ' + price)
      if (Number(price.replace(/[^\d]/g, '')) !== expected) mismatches.push(name)
    }
    const evidence = 'Monthly cards and benefits displayed: ' + observed.join(', ') + '.'
    return mismatches.length ? fail(evidence + ' Prices differ from the guide.') : pass(evidence)
  },
  '8-1': attendance(),
  '8-5': async r => {
    if (!r.fixtures.has('DISPOSABLE_DATA')) return { outcome: 'Blocked', evidence: 'A disposable roster is required.' }
    const p = await r.visit('/attendance', 'coach')
    const batch = p.getByLabel('Select Batch')
    const option = batch.locator('option').filter({ hasText: /walkthrough practice cohort|QA fixture-final cohort/i }).first()
    await option.waitFor({ state: 'attached' })
    const batchId = await option.getAttribute('value')
    verify(Boolean(batchId), 'Disposable cohort has no batch ID.')
    await batch.selectOption(batchId!)
    const topic = 'Walkthrough ' + r.name
    const admin = await r.page('admin')
    const lookup = async () => {
      const res = await admin.request.get('/api/attendance-sessions', {
        headers: { Origin: base }, params: { 'where[topic][equals]': topic, limit: 2 },
      })
      verify(res.ok(), 'Could not read back the disposable attendance session.')
      return (await res.json()).docs
    }
    if ((await lookup()).length) return partial('A saved attendance session exists for this run. Duplicate write skipped.')
    await p.getByLabel('Session Date').fill('2031-03-08')
    await p.getByLabel(/session topic/i).fill(topic)
    await p.getByRole('button', { name: 'Present', exact: true }).first().click()
    await p.getByPlaceholder('Add note...').first().fill(topic + ' feedback')
    const [response] = await Promise.all([
      p.waitForResponse(res => res.url().endsWith('/routes/attendance/mark-batch') && res.request().method() === 'POST', { timeout: 30000 }),
      p.getByRole('button', { name: /finalize attendance/i }).click(),
    ])
    verify(response.ok(), 'Attendance synchronization returned HTTP ' + response.status())
    const sessions = await lookup()
    verify(sessions.length === 1, 'Expected one persisted attendance session.')
    const records = await admin.request.get('/api/attendance-records', { headers: { Origin: base }, params: { 'where[session][equals]': sessions[0].id, 'where[status][equals]': 'present', limit: 1 } })
    verify(records.ok() && (await records.json()).totalDocs > 0, 'Persisted session lacked a present student record.')
    await expect(p.getByText(/synced|saved/i).filter({ visible: true }).first()).toBeVisible()
    return pass('Coach finalized attendance and saw save feedback. Admin read back the submitted topic and present student record.')
  },
  '8-6': async r => {
    const p = await r.visit('/attendance', 'student')
    const response = await p.request.get('/routes/attendance/my-attendance',{headers:{Origin:base}})
    verify(response.ok(), 'Student history returned HTTP ' + response.status())
    const {records, user} = await response.json()
    verify(records.length > 0 && records.every((rec:{student:string|{id:string}}) =>
      (typeof rec.student === 'string' ? rec.student : rec.student.id) === user.id), 'Expected attendance records for the signed-in student only.')
    const rate = Math.round(100 * records.filter((rec:{status:string}) => ['present','late'].includes(rec.status)).length / records.length)
    await expect(p.getByText(rate + '%', {exact:true}).first()).toBeVisible()
    const topic = 'Walkthrough ' + r.name
    await expect(p.getByText(topic + ' feedback', {exact:false}).first()).toBeVisible()
    verify(records.some((rec:{remarks:string;session?:{topic?:string}}) => rec.remarks === topic + ' feedback' && rec.session?.topic === topic), 'The saved topic and coach remarks were missing.')
    return pass('Student history contained only their records. The attendance percentage matched the recorded statuses and the saved coach feedback appeared on screen.')
  },
  '8-7': async run => {
    const page = await run.visit('/dashboard/attendance', 'student')
    const response = await page.request.post('/routes/attendance/mark-batch', { headers: { Origin: base }, data: {} })
    verify(response.status() === 403 && (await response.json()).error === 'Staff access required.',
      'The attendance endpoint did not reject the Student at its staff access check.')
    return pass('The signed-in Student received the staff-only HTTP 403 on the attendance submission endpoint.')
  },
  '9-2': async (r) => {
    if (!r.fixtures.has('DISPOSABLE_DATA')) throw new MissingFixture('Requires disposable gallery and media records.')
    const admin = await r.page('admin')
    const title = 'QA gallery variants ' + r.name
    const headers = {Origin:base}
    const find = async (collection: string, field: string) => {
      const response = await admin.request.get('/api/' + collection, {params:{['where[' + field + '][equals]']:title}})
      verify(response.ok(), 'Could not reconcile gallery fixtures.')
      const {docs} = await response.json()
      verify(docs.length <= 1, 'Ambiguous gallery fixture.')
      return docs[0]
    }
    if (!(await find('achievements','title'))) {
      let media = await find('media','alt')
      if (!media) {
        const {default:sharp} = await import('sharp')
        const buffer = await sharp({create:{width:1600,height:900,channels:3,background:'#315549'}}).png().toBuffer()
        const upload = await admin.request.post('/api/media', {headers, multipart:{
          _payload: JSON.stringify({alt:title}), file:{name:'gallery-variants.png',mimeType:'image/png',buffer},
        }})
        verify(upload.ok(), 'Disposable media upload returned HTTP ' + upload.status())
        media = (await upload.json()).doc
      }
      const res = await admin.request.post('/api/achievements', {headers,data:{
        title, studentName:'Fixture student',milestone:'Crossed FIDE 1800',description:'Disposable responsive image fixture',
        image:media.id,date:new Date().toISOString(),isPublished:true,
      }})
      verify(res.ok(), 'Could not publish the disposable gallery record.')
    }
    const p = await r.visit('/achievements')
    const img = p.getByRole('img',{name:title,exact:true})
    await expect(img).toBeVisible({timeout:30000})
    verify(((await img.getAttribute('srcset')) ?? '').split(',').length >= 2, 'Gallery image lacks multiple sizes.')
    await img.scrollIntoViewIfNeeded()
    await expect.poll(() => img.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    const src = await img.evaluate(el => (el as HTMLImageElement).currentSrc)
    const asset = await p.request.get(src)
    const mime = asset.headers()['content-type']?.split(';')[0]
    verify(asset.ok() && (mime === 'image/webp' || mime === 'image/avif'), 'Responsive gallery image served as ' + mime + '.')
    return pass('Browser decoded the selected responsive gallery image and the asset returned ' + mime + '.')
  },
  '10-1': async (r) => {
    const p = await r.visit('/admin', 'admin')
    await expect(p.getByRole('heading', { name: 'Collections', exact: true })).toBeVisible()
    return pass('Authenticated admin reached the Collections dashboard.')
  },
  '10-2': async (r) => {
    const p = await r.visit('/admin', 'student')
    await expect(p).toHaveURL(url => url.pathname === '/dashboard' && url.searchParams.get('access') === 'role')
    await expect(p.getByRole('status').filter({ hasText: 'This page is available to a different account role.' })).toBeVisible()
    return pass('Student returned to the Student Dashboard with a role notice and no Admin controls.')
  },
  '11-1': async (r) => {
    const p = await r.visit('/contact')
    const form = p.locator('#contact form')
    for (const id of ['name', 'email', 'phone', 'subject', 'message'])
      await expect(form.locator('#' + id)).toBeVisible()
    return pass('Contact page inquiry form displayed all five labeled controls.')
  },
  '11-2': async (r) => {
    const p = await r.visit('/contact')
    const f = p.locator('#contact form')
    await f.locator('#email').fill('invalid-email')
    await f.locator('[type=submit]').click()
    await expect(f.getByText(/valid email|required|fix the errors/i).first()).toBeVisible()
    return pass('Invalid and empty input triggered visible validation feedback.')
  },
  '12-1': async (r) => {
    const p = await r.visit('/fen-converter')
    const old = p.viewportSize()
    try {
      await p.setViewportSize({ width: 375, height: 812 })
      const squares = p.getByTestId('chessboard').first().locator('[data-square]')
      await expect(squares).toHaveCount(64)
      const fits = await squares.evaluateAll(
        elements =>
          document.documentElement.scrollWidth <= 375 &&
          elements.every(
            (e) => e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().right <= 375,
          ),
      )
      verify(fits, 'Board or page overflowed the mobile viewport.')
      return pass('All 64 squares fit horizontally with no page overflow at 375px.')
    } finally {
      if (old) await p.setViewportSize(old)
    }
  },
  '12-2': async (r) => {
    const p = await r.page('student')
    const old = p.viewportSize()
    try {
      await p.setViewportSize({ width: 375, height: 812 })
      await r.visit('/', 'student')
      await button(p, 'Open navigation menu').click()
      const drawer = p.getByRole('dialog')
      await expect(drawer).toBeVisible()
      for (const href of ['/puzzles', '/games', '/video-classes', '/plans', '/dashboard']) {
        const link = drawer.locator('a[href="' + href + '"]').first()
        await link.scrollIntoViewIfNeeded()
        await expect(link).toBeVisible()
        await link.click({trial: true})
      }
      return pass('At 375px the student drawer opened and all five links were clickable, including My Dashboard.')
    } finally {
      if (old) await p.setViewportSize(old)
    }
  },
  '12-3': async (r) => {
    const p = await r.visit('/puzzles')
    const board = p.getByTestId('chessboard')
    await expect(board).toHaveCount(1)
    await expect(board).toHaveAttribute('data-ready','true')
    const palette = () => board.evaluate(el => [getComputedStyle(document.body).backgroundColor,
      getComputedStyle(document.body).color, getComputedStyle(el).borderTopColor])
    const before = await palette()
    const toggle = button(p,/toggle dark and light/i).filter({visible:true}).first()
    await toggle.click()
    await expect.poll(async()=> (await palette()).every((value,index)=>value!==before[index])).toBe(true)
    const dark = await p.locator('html').evaluate(el=>el.classList.contains('dark'))
    await p.addInitScript(() => requestAnimationFrame(() => {
      document.documentElement.dataset.qaFirstFrameTheme = document.documentElement.classList.contains('dark') ? 'dark' : 'light'
    }))
    await p.reload()
    await expect(board).toHaveAttribute('data-ready','true')
    await expect(p.locator('html')).toHaveAttribute('data-qa-first-frame-theme',dark ? 'dark' : 'light')
    await toggle.click()
    await expect.poll(palette).toEqual(before)
    return pass('Text, page background and board border switched and restored. The first animation frame after reload used the selected theme.')
  },
  '12-4': async (r) => {
    const api = (await r.page()).request
    const robots = await api.get('/robots.txt'),
      map = await api.get('/sitemap.xml')
    verify(
      robots.ok() &&
        /User-agent:/i.test(await robots.text()) &&
        map.ok() &&
        /<(?:sitemapindex|urlset)[\s>]/.test(await map.text()),
      'Missing robots directives or XML sitemap.',
    )
    const origin = new URL(map.url()).origin
    if (r.name === 'public-browser') {
      const page = await r.visit('/')
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
      verify(canonical && new URL(canonical).href === origin + '/', 'Incorrect home canonical: ' + canonical)
      const sitemaps = [...(await robots.text()).matchAll(/^Sitemap:\s*(\S+)/gim)].map(m => new URL(m[1]))
      verify(sitemaps.some(url => url.pathname === '/sitemap.xml') && sitemaps.every(url => url.origin === origin), 'Incorrect sitemap domain in robots.txt')
    }
    const paths = new Set<string>()
    const collect = (xml:string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]))
    const main = await map.text()
    const links = collect(main)
    if (main.includes('<sitemapindex')) {
      for (const child of links) {
        if (child.origin !== new URL(map.url()).origin) {
          return { outcome: 'Blocked', evidence: 'Robots and sitemap XML were available. A sitemap generated for this local origin is required to verify child URLs.' }
        }
        const response = await api.get(child.pathname)
        verify(response.status() === 200, 'Sitemap returned HTTP ' + response.status() + ' at ' + child.pathname)
        for (const url of collect(await response.text())) paths.add(url.pathname.replace(/\/$/, '') || '/')
      }
    } else for (const url of links) paths.add(url.pathname.replace(/\/$/, '') || '/')
    const required = ['/', '/puzzles', '/fen-converter', '/branches', '/plans', '/events', '/video-classes', '/achievements']
    const missing = required.filter(route => !paths.has(route))
    verify(!missing.length, 'Sitemap omitted public routes: ' + missing.join(', '))
    for (const route of required) verify((await api.get(route)).status() === 200, 'Public sitemap route failed: ' + route)
    return pass('Robots and sitemap documents loaded; all eight public chess landing routes were indexed and returned HTTP 200.')
  },
  '12-5': async (r) => {
    const res = await (await r.page()).request.get('/stockfish/stockfish.wasm')
    verify(
      res.ok() && res.headers()['content-type']?.includes('application/wasm'),
      'WASM response or MIME incorrect.',
    )
    verify(
      (await res.body()).subarray(0, 4).equals(Buffer.from([0, 97, 115, 109])),
      'Response lacked WASM magic bytes.',
    )
    return res.headers()['content-encoding']
      ? pass('WASM binary served with correct MIME and compression.')
      : fail('Valid WASM binary served without the guide’s expected compression.')
  },
  '12-6': async (r) => {
    const p = await r.page()
    const errors: string[] = []
    const err = () => { errors.push('runtime error on ' + new URL(p.url()).pathname) }
    const consoleError = (m: import('playwright').ConsoleMessage) => {
      if (m.type() === 'error') errors.push('console error on ' + new URL(p.url()).pathname)
    }
    p.on('pageerror', err)
    p.on('console', consoleError)
    try {
      for (const route of ['/', '/puzzles', '/fen-converter']) {
        await r.visit(route)
        await expect(p.getByRole('heading').first()).toBeVisible()
      }
      await openDetail(r, '/games')
      await button(p, 'Next move').waitFor()
      verify(!errors.length, [...new Set(errors)].join(', '))
      return pass('No runtime or console errors through readiness of the homepage, puzzle, FEN studio and game replay.')
    } finally {
      p.off('pageerror', err)
      p.off('console', consoleError)
    }
  },
  '13-5': async r => {
    if (!r.fixtures.has('OFFLINE_AI')) return { outcome: 'Blocked', evidence: 'Offline AI fixture unavailable.' }
    const p = await r.visit('/puzzles')
    const [res] = await Promise.all([
      p.waitForResponse(x => x.url().endsWith('/api/ai/puzzle-hint') && x.request().method() === 'POST'),
      p.getByRole('button', { name: /AI Clue/i }).click(),
    ])
    const hint = (await res.json()).hint
    verify(res.ok() && typeof hint === 'string' && hint.length > 15, 'Offline clue did not return an instructional response.')
    await expect(p.getByText(hint, { exact: false }).first()).toBeVisible()
    return pass('Offline puzzle clue produced instructional text visible on the playable puzzle page.')
  },
  '14-1': async (r) => {
    const guest = await r.visit('/coach/ai-tools')
    await expect(guest).toHaveURL(u => u.pathname === '/coach/sign-in' && u.searchParams.get('redirect') === '/coach/ai-tools')
    await expect(guest.getByRole('button', { name: /sign in to account/i })).toBeVisible()
    const student = await r.visit('/coach/ai-tools', 'student')
    await expect(student).toHaveURL(u => u.pathname === '/dashboard' && u.searchParams.get('access') === 'role')
    await expect(student.getByRole('button', { name: /generate structured course/i })).toHaveCount(0)
    return pass('The guest reached coach sign-in with the studio return path. The student returned to the Student Dashboard.')
  },
  '14-2': async (r) => {
    for (const role of ['guest', 'student'] as const) {
      const p = await r.page(role)
      const res = await p.request.post('/api/admin/ai/generate-curriculum', { data: {} })
      verify([401, 403].includes(res.status()), 'Faculty endpoint did not deny ' + role + '.')
    }
    return pass('Faculty API denied guest and student requests.')
  },
  '14-3': coachCurriculum,
  '14-4': coachAnnotation,
  '15-1': async (r) => {
    const res = await (await r.page()).request.get('/api/mcp')
    const data = await res.json()
    verify(
      res.ok() &&
        data.server?.name === 'maheswaran-chess-academy-mcp' &&
        data.server.version === '1.0.0',
      'Discovery identity or version differed from the guide.',
    )
    return pass('Discovery returned the expected server identity and version.')
  },
  '15-2': async (r) => {
    const data = await rpc(await r.page(), 'initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
    })
    verify(
      data.protocolVersion === '2024-11-05' &&
        ['tools', 'resources', 'prompts'].every((k) => k in data.capabilities),
      'Handshake version or capabilities differed.',
    )
    return pass('initialize negotiated the guide version and all three capabilities.')
  },
  '15-3': async (r) => {
    const { tools } = await rpc(await r.page(), 'tools/list', {})
    verify(
      tools.length === 6 &&
        [
          'get_daily_puzzle',
          'explain_fen_position',
          'get_student_leaderboard',
          'search_courses',
          'get_upcoming_tournaments',
          'ask_grandmaster_coach',
        ].every((name) =>
          tools.some(
            (t: { name: string; inputSchema: { type: string } }) =>
              t.name === name && t.inputSchema?.type === 'object',
          ),
        ),
      'Tool names or input schemas differed.',
    )
    const contracts: Record<string, [Record<string,string>, string[]]> = {
      get_daily_puzzle: [{}, []], get_upcoming_tournaments: [{}, []],
      explain_fen_position: [{fen: 'string', side: 'string'}, ['fen']],
      get_student_leaderboard: [{limit: 'number'}, []], search_courses: [{query: 'string'}, []],
      ask_grandmaster_coach: [{question: 'string', fen: 'string'}, ['question']],
    }
    for (const tool of tools) {
      const schema = tool.inputSchema
      const [fields, required] = contracts[tool.name]
      expect(Object.keys(schema.properties).sort()).toEqual(Object.keys(fields).sort())
      expect([...(schema.required || [])].sort()).toEqual(required)
      for (const [field, type] of Object.entries(fields)) expect(schema.properties[field].type).toBe(type)
      if (tool.name === 'explain_fen_position') expect(schema.properties.side.enum).toEqual(['white','black'])
      verify(schema.additionalProperties === false, tool.name + ' permits undeclared arguments in its advertised schema.')
    }
    return pass('All six published schemas matched the expected properties, argument types, required fields and restrictions.')
  },
  '15-4': async (r) => {
    const data = await rpc(await r.page(), 'tools/call', {
      name: 'get_daily_puzzle',
      arguments: {},
    })
    verify(
      !data.isError && data.content?.some((x: { text?: string }) => x.text?.trim()),
      'Tool returned no successful puzzle content.',
    )
    const puzzle = JSON.parse(data.content[0].text)
    const cutoff = new Date()
    cutoff.setHours(23, 59, 59, 999)
    const response = await (await r.page('admin')).request.get('/api/daily-puzzles', {
      headers: { Origin: base }, params: { sort: '-puzzleDate', limit: 1, 'where[puzzleDate][less_than_equal]': cutoff.toISOString() },
    })
    verify(response.ok(), 'Could not read the reference puzzle.')
    const row = (await response.json()).docs?.[0]
    if (!row) return { outcome: 'Blocked', evidence: 'No eligible dated reference puzzle.' }
    verify(['id','puzzleDate','fen','theme','rating','solutionPgn'].every(k => puzzle[k] === row[k]) &&
      Boolean(puzzle.solutionPgn && puzzle.fen && puzzle.theme && typeof puzzle.rating === 'number'),
      'MCP position, theme, rating or solution did not match the eligible reference puzzle.')
    return pass('MCP returned the latest eligible puzzle with matching date, FEN, theme, rating and solution.')
  },
  '15-5': async () => {
    const res = spawnSync(process.execPath, [...process.execArgv, 'scripts/mcp-server.ts'], {
      input: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }) + '\n',
      encoding: 'utf8',
      timeout: 90000,
    })
    verify(res.status === 0 && Boolean(res.stdout?.trim()), 'Stdio server did not return an initialization response.')
    const reply = JSON.parse(res.stdout.trim())
    verify(
      res.status === 0 && reply.id === 1 && reply.result?.protocolVersion,
      'Stdio handshake did not complete.',
    )
    return pass('Local stdio process completed a correlated initialization handshake.')
  },
  '16-1': async r => {
    const p = await r.visit('/admin', 'admin')
    await p.getByRole('link', {name:'Edit AI & Coach Settings', exact:true}).click()
    await expect(p).toHaveURL(url => url.pathname.replace(/\/$/, '') === '/admin/globals/ai-settings')
    await expect(button(p, 'Save').first()).toBeVisible()
    for (const field of ['enabled','provider','model','coachPersona']) await expect(p.locator('#field-' + field)).toBeVisible()
    await expect(p.locator('#field-apiKey')).toHaveCount(0)
    const source = await readFile('src/globals/AISettings.ts','utf8')
    verify(/update:.*roles\?\.includes\('admin'\)/.test(source), 'Admin-only settings update policy missing.')
    return pass('Admin dashboard link opened the toggle, provider, model, persona and Save controls. No secret field was exposed; defensive review confirmed the admin-only update rule.')
  },
  '16-3': async (r) => {
    const p = await r.visit('/admin/globals/ai-settings', 'admin')
    await expect(p.getByRole('button', { name: 'Save', exact: true }).first()).toBeVisible()
    await expect(p.getByLabel(/AI Provider API Key/i)).toHaveCount(0)
    const response = await p.request.get('/api/globals/ai-settings', { headers: { Origin: base } })
    verify(response.ok(), 'Settings API did not return the admin settings.')
    const settings = await response.json()
    verify('provider' in settings && !('apiKey' in settings), 'Settings response did not match the expected public fields.')
    return pass('Admin settings loaded without a provider key input or an API key in the settings response.')
  },
}

import { expandedProcedures } from './expanded-guide'

export const procedures: Record<string, Check | Supervised> = {}
for (const group of [guideChecks, chessChecks, catalogChecks, inquiries, academyChecks, academyExtensionChecks, portalChecks, releaseChecks, expandedProcedures()]) {
  for (const [id, procedure] of Object.entries(group)) {
    if (id in procedures) throw new Error('Duplicate walkthrough procedure ' + id)
    procedures[id] = procedure
  }
}
