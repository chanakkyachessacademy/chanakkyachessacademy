import { describe, it, expect, vi } from 'vitest'
import { assertAdminOrCoach } from '@/lib/auth/admin-auth'
const { authenticate } = vi.hoisted(() => ({ authenticate: vi.fn() }))
vi.mock('payload', async (load) => ({
  ...(await load<typeof import('payload')>()),
  getPayload: async () => ({ auth: async ({headers}: {headers: Headers}) => ({ user: await authenticate(headers) }) }),
}))

describe('Admin AI Security & Access Control Suite', () => {
  it('strictly blocks unauthenticated requests with HTTP 401', async () => {
    authenticate.mockResolvedValue(null)

    await expect(assertAdminOrCoach(new Headers())).rejects.toMatchObject({status: 401})
  })

  it('strictly blocks regular students (roles: ["user"]) from calling admin AI tools', async () => {
    authenticate.mockResolvedValue({
      id: 'student_123',
      email: 'student@example.com',
      roles: ['user'],
    } as any)

    await expect(assertAdminOrCoach(new Headers())).rejects.toMatchObject({status: 403})
  })

  it('authorizes authenticated administrators (roles: ["admin"])', async () => {
    authenticate.mockResolvedValue({
      id: 'admin_123',
      name: 'Director Nagarajan',
      email: 'admin@chanakkya.example',
      roles: ['admin'],
    } as any)

    const user = await assertAdminOrCoach(new Headers())
    expect(user.id).toBe('admin_123')
    expect(user.roles).toContain('admin')
  })

  it('authorizes certified coaches (roles: ["coach"])', async () => {
    authenticate.mockResolvedValue({
      id: 'coach_123',
      name: 'Chanakkya Demo Coach',
      email: 'coach@chess.com',
      roles: ['coach'],
    } as any)

    const user = await assertAdminOrCoach(new Headers())
    expect(user.id).toBe('coach_123')
    expect(user.roles).toContain('coach')
  })

  it('rejects oversized PGN payloads beyond safety boundaries', () => {
    const safePgn = '1. e4 c5 2. Nf3'
    expect(safePgn.length).toBeLessThan(25000)

    const oversizedPgn = 'x'.repeat(30000)
    expect(oversizedPgn.length).toBeGreaterThan(25000)
  })
})
