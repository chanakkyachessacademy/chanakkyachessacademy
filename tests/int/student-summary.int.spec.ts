import { describe, expect, it, vi } from 'vitest'
import type { Payload } from 'payload'
import type { User } from '@/payload-types'
import { academyToday, studentSummary } from '@/lib/student-summary'
import { coachRosterSummaries } from '@/lib/coach-roster'

describe('coach student summaries', () => {
  it('updates age at midnight in India and retains the coach’s group', () => {
    const profile = { birthDate: '2015-05-01', ageGroup: 'U11', rating: 1450, source: 'FIDE' }
    const midnight = Date.parse('2026-05-01T00:00:00+05:30')
    expect(studentSummary(profile, academyToday(midnight - 1))).toBe('10 yrs · U11 · FIDE 1450')
    expect(studentSummary(profile, academyToday(midnight))).toBe('11 yrs · U11 · FIDE 1450')
  })

  it('omits missing values and keeps zero', () => {
    expect(studentSummary(undefined)).toBe('')
    expect(studentSummary({ ageGroup: ' ', source: 'FIDE' })).toBe('')
    expect(studentSummary({ rating: 0 })).toBe('0')
    expect(studentSummary({ ageGroup: ' U19 ', rating: null })).toBe('U19')
    expect(studentSummary({ birthDate: '2030-10-01' }, '2026-01-01')).toBe('')
  })

  it('only resolves assigned students and leaves birth dates out of the result', async () => {
    const find = vi
      .fn()
      .mockResolvedValueOnce({ docs: [{ students: ['assigned', 'other'] }] })
      .mockResolvedValueOnce({
        docs: [{ id: 'assigned', name: 'A', chessProfile: { birthDate: '2015-01-01' } }],
      })
    const user = { id: 'coach', roles: ['coach'] } as User
    const result = await coachRosterSummaries({ find } as unknown as Payload, user, {
      ids: ['assigned', 'outside'],
    })
    expect(find.mock.calls[0][0]).toMatchObject({
      user,
      overrideAccess: false,
      where: { coaches: { equals: user.id } },
    })
    expect(find.mock.calls[1][0].where.id.in).toEqual(['assigned'])
    expect(result).toEqual([{ id: 'assigned', name: 'A', summary: expect.stringContaining('yrs') }])
  })
})
