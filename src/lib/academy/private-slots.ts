import type { CoachAvailability } from '@/payload-types'

export type PrivateAvailability = Pick<CoachAvailability, 'coach' | 'scheduleDays' | 'startTime' | 'endTime' | 'slotDurationMins' | 'bufferMins'>

export function bookingDay(date: Date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date)
}

export function privateSlotStarts(availability: PrivateAvailability[], coachId: string, date: string, duration: number) {
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'Asia/Kolkata' })
    .format(new Date(date + 'T12:00:00+05:30')).toLowerCase()
  const starts = new Set<string>()
  for (const schedule of availability) {
    const id = typeof schedule.coach === 'string' ? schedule.coach : schedule.coach.id
    if (id !== coachId || !schedule.scheduleDays.some(day => day === weekday)) continue
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(schedule.startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(schedule.endTime)) continue
    const [startHour, startMinute] = schedule.startTime.split(':').map(Number)
    const [endHour, endMinute] = schedule.endTime.split(':').map(Number)
    const end = endHour * 60 + endMinute
    const step = Math.max(1, schedule.slotDurationMins || 60) + Math.max(0, schedule.bufferMins ?? 0)
    for (let start = startHour * 60 + startMinute; start + duration <= end; start += step) {
      starts.add(String(Math.floor(start / 60)).padStart(2, '0') + ':' + String(start % 60).padStart(2, '0'))
    }
  }
  return [...starts].sort()
}
