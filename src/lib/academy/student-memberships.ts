import type { PayloadRequest, Where } from 'payload'
import { getPortal } from '@/lib/portal'
import { academyDate } from '@/lib/academy/calendar'
import type { User } from '@/payload-types'

type StudentMembership = 'active' | 'expired' | 'free' | 'discontinued'

export function studentMembership(student: Pick<User, 'academyEnrollmentStatus' | 'plan' | 'isPremium' | 'subscriptionExpiresAt'>, now: Date): StudentMembership {
  if (student.academyEnrollmentStatus === 'discontinued') return 'discontinued'
  if (student.subscriptionExpiresAt && Date.parse(student.subscriptionExpiresAt) <= now.getTime()) return 'expired'
  if ((student.plan && student.plan !== 'none') || student.isPremium) return 'active'
  return 'free'
}

const idOf = (value: string | { id: string }) => typeof value === 'string' ? value : value.id

export async function studentMembershipReport(req: PayloadRequest, search: string, now = new Date()) {
  const { user, payload } = req
  if (!user || getPortal(user) !== 'admin') throw new Error('Admin access required.')
  const options = { req, user, overrideAccess: false as const, depth: 0, pagination: false as const }
  const where: Where = { roles: { in: ['user'] } }
  if (search) where.or = [{ name: { contains: search } }, { email: { contains: search } }]
  const students = (await payload.find({
    ...options, collection: 'users', where, sort: ['name', 'email'],
    select: { name: true, email: true, roles: true, plan: true, isPremium: true, subscriptionExpiresAt: true, academyEnrollmentStatus: true },
  })).docs.filter(student => getPortal(student) === 'student')
  const rows = students.map(student => ({
    student,
    membership: studentMembership(student, now),
    paidFees: 0,
    outstanding: 0,
    overdue: 0,
    lastFee: null as { id: string; title: string; amount: number; currency: string } | null,
    lastMembershipPayment: null as { id: string; amount: number; currency: string; createdAt: string } | null,
  }))
  if (!rows.length) return rows

  const byId = new Map(rows.map(row => [row.student.id, row]))
  const ids = [...byId.keys()]
  const today = academyDate(now)
  const [fees, payments] = await Promise.all([
    payload.find({
      ...options, collection: 'academy-fees', sort: ['-updatedAt', '-id'],
      where: { student: { in: ids }, status: { in: ['paid', 'outstanding'] } },
      select: { student: true, status: true, title: true, dueOn: true, amount: true, currency: true },
    }),
    payload.find({
      ...options, collection: 'payments', sort: ['-createdAt', '-id'],
      where: { user: { in: ids }, bookingType: { equals: 'subscription' }, status: { equals: 'successful' } },
      select: { user: true, amount: true, currency: true, createdAt: true },
    }),
  ])
  for (const fee of fees.docs) {
    const row = byId.get(idOf(fee.student))
    if (!row) continue
    if (fee.status === 'paid') {
      row.paidFees++
      row.lastFee ??= fee
    } else if (fee.status === 'outstanding') {
      row.outstanding++
      if (fee.dueOn < today) row.overdue++
    }
  }
  for (const payment of payments.docs) {
    const row = byId.get(idOf(payment.user))
    if (row) row.lastMembershipPayment ??= payment
  }
  return rows
}
