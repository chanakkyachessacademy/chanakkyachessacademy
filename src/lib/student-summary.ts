import type { User } from '@/payload-types'

export function years(birth: string, date: string) {
  if (!birth || !date || birth > date) return null
  return (
    Number(date.slice(0, 4)) - Number(birth.slice(0, 4)) - Number(date.slice(5) < birth.slice(5))
  )
}

export function academyToday(now = Date.now()) {
  return new Date(now + 330 * 60_000).toISOString().slice(0, 10)
}

export function studentSummary(profile: User['chessProfile'], today = academyToday()) {
  if (!profile) return ''
  const age = years(profile.birthDate?.slice(0, 10) ?? '', today)
  const rating =
    profile.rating == null
      ? ''
      : [profile.source?.trim(), String(profile.rating)].filter(Boolean).join(' ')
  return [age == null ? '' : age + (age === 1 ? ' yr' : ' yrs'), profile.ageGroup?.trim(), rating]
    .filter(Boolean)
    .join(' · ')
}
