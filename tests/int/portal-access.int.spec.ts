import { describe, expect, it } from 'vitest'
import { getPortal, signInDestination } from '@/lib/portal'

describe('portal access', () => {
  it('assigns exactly one portal to accounts with multiple roles', () => {
    expect(getPortal({ roles: ['user', 'coach', 'admin'] })).toBe('admin')
    expect(getPortal({ roles: ['user', 'coach'] })).toBe('coach')
    expect(getPortal({ roles: ['user'] })).toBe('student')
    expect(signInDestination({ roles: [] }, '/dashboard')).toBe('/no-access')
  })

  it('resumes authorized deep links, including checkout and exhibition returns', () => {
    expect(signInDestination({ roles: ['admin'] }, '/admin/collections/users')).toBe('/admin/collections/users')
    expect(signInDestination({ roles: ['admin'] }, '/management/fees')).toBe('/management/fees')
    const student = { roles: ['user'] }
    expect(signInDestination(student, '/dashboard/fees?payment=processing')).toBe('/dashboard/fees?payment=processing')
    expect(signInDestination(student, '/quizzes/123')).toBe('/dashboard/quizzes/123')
    expect(signInDestination(student, '/resources')).toBe('/resources')
    const invitation = '/play/simuls/521000000000000000000001/521000000000000000000002'
    expect(signInDestination(student, invitation)).toBe(invitation)
    expect(signInDestination({ roles: ['coach'] }, '/coach/schedule/branches')).toBe('/coach/schedule/branches')
  })

  it('rejects cross-role and unsafe login redirects', () => {
    const admin = { roles: ['admin', 'coach', 'user'] }
    expect(signInDestination(admin, '/coach/students')).toBe('/management?access=role')
    expect(signInDestination(admin, '/dashboard/fees')).toBe('/management?access=role')
    for (const path of ['//example.org', '/\\example.org', '/%2fexample.org', '/login/continue', '/api/users/logout']) {
      expect(signInDestination(admin, path)).toBe('/management')
    }
  })
})
