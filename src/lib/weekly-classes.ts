const day = 86400000
const offset = 330 * 60000

export function weeklyClasses(start: string, end: string, time: string, days: string[], now = -Infinity) {
  const dates: Date[] = []
  const fail = (error: string) => ({ dates, error, skipped: 0 })
  const valid = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s)
  if (!valid(start) || !valid(end) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    return fail('Choose a start date, end date and class time.')
  if (end < start) return fail('End date must be on or after the start date.')
  const anniversary = new Date(start)
  anniversary.setUTCFullYear(anniversary.getUTCFullYear() + 1)
  if (Date.parse(end) >= anniversary.getTime())
    return fail('Choose up to one year, including both dates.')
  if (!days.length || days.some(d => !/^[0-6]$/.test(d))) return fail('Select at least one weekday.')
  const [hour, minute] = time.split(':').map(Number)
  for (let date = Date.parse(start); date <= Date.parse(end); date += day) {
    if (days.includes(String(new Date(date).getUTCDay()))) {
      dates.push(new Date(date + (hour * 60 + minute) * 60000 - offset))
    }
  }
  if (!dates.length) return fail('No selected weekdays fall within these dates.')
  const upcoming = dates.filter(date => date.getTime() > now)
  if (!upcoming.length) {
    return { dates: upcoming, skipped: dates.length, error: 'No upcoming classes. Choose a later time in IST or extend the end date.' }
  }
  return { dates: upcoming, error: '', skipped: dates.length - upcoming.length }
}
