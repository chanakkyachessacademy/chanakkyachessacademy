import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { localTestPersonas } from '@/lib/qa-personas'

assert(/^mongodb:\/\/127\.0\.0\.1:\d+\/chess_qa_meet\d+$/.test(process.env.DATABASE_URL ?? ''))
const { getPayload } = await import('payload')
const { default: config } = await import('@payload-config')
const { POST } = await import('@/app/routes/homework/route')
const db = await getPayload({ config })
try {
  async function login(role: string) {
    const { email, password } = localTestPersonas.find((p) => p.role === role)!
    const { user, token } = await db.login({ collection: 'users', data: { email, password } })
    assert(user && token)
    return { user, token }
  }
  const coach = await login('coach')
  const student = await login('student')
  const admin = await login('admin')
  const id = student.user.id
  const password = randomUUID()
  for (const { user } of [coach, student]) {
    await assert.rejects(
      db.update({
        collection: 'users',
        id: user.id,
        user,
        overrideAccess: false,
        data: { password },
      }),
      /Contact an administrator/,
    )
  }
  await assert.rejects(
    db.forgotPassword({ collection: 'users', data: { email: student.user.email } }),
    /Contact an administrator/,
  )
  console.log('Self-service changes and recovery blocked')
  async function profile(token: string, target: string, extra = {}) {
    const body = new FormData()
    for (const [key, value] of Object.entries({
      action: 'profile',
      student: target,
      studentName: 'Demo student',
      rating: '1350',
      source: 'FIDE',
      ...extra,
    }))
      body.append(key, value)
    return (
      await POST(
        new Request('http://localhost/routes/homework', {
          method: 'POST',
          headers: { Authorization: 'JWT ' + token },
          body,
        }),
      )
    ).status
  }
  assert.equal(await profile(student.token!, id), 403)
  assert.equal(await profile(coach.token!, admin.user.id), 403)
  assert.equal(await profile(coach.token!, id, { password }), 403)
  assert.equal(await profile(coach.token!, id), 200)
  const access = { user: admin.user, overrideAccess: false, collection: 'users', id } as const
  const saved = await db.findByID(access)
  assert.equal(saved.name, 'Demo student')
  assert.equal(saved.chessProfile?.rating, 1350)
  console.log('Coach profile permissions passed')
  try {
    await db.update({ ...access, data: { password, sessions: [] } })
    assert.equal(
      (await db.auth({ headers: new Headers({ Authorization: 'JWT ' + student.token }) })).user,
      null,
    )
    assert.equal(
      (await db.login({ collection: 'users', data: { email: saved.email, password } })).user?.id,
      id,
    )
    console.log('Admin password change and session invalidation passed')
  } finally {
    await db.update({
      ...access,
      data: {
        password: localTestPersonas.find((p) => p.role === 'student')!.password,
        sessions: [],
      },
    })
  }
} finally {
  await db.destroy()
}
process.exit(0)
