import test from 'node:test'
import assert from 'node:assert/strict'
import { weeklyClasses } from '../src/lib/weekly-classes'

test('includes both endpoints and maps local weekdays before converting IST to UTC', () => {
  const { dates } = weeklyClasses('2027-02-01', '2028-01-31', '00:15', ['1','3','5','5'])
  assert.equal(dates.length, 157)
  assert.equal(dates[0].toISOString(), '2027-01-31T18:45:00.000Z')
  assert.equal(dates.at(-1)?.toISOString(), '2028-01-30T18:45:00.000Z')
})

test('allows a leap year but never a second anniversary date', () => {
  const days = Array.from('0123456')
  assert.equal(weeklyClasses('2028-01-01','2028-12-31','18:00',days).dates.length,366)
  assert.ok(weeklyClasses('2028-01-01','2029-01-01','18:00',days).error)
})

test('rejects invalid dates, times and empty schedules', () => {
  for (const [start,end,time,days] of [
    ['2027-02-29','2027-03-01','09:00','1'],
    ['2027-02-01','2027-02-01','09:00','0'],
    ['2027-02-01','2027-02-10','24:00','1'],
    ['2027-02-01','2027-02-10','09:00',''],
    ['2027-02-01','2027-01-31','09:00','1'],
  ]) assert.ok(weeklyClasses(start,end,time,Array.from(days)).error)
})

test('weekly classes skip elapsed IST slots but keep the original end date', () => {
  const now = Date.parse('2027-02-01T12:30:00Z')
  const series = weeklyClasses('2027-02-01', '2027-02-08', '18:00', ['1'], now)
  assert.equal(series.skipped, 1)
  assert.deepEqual(series.dates.map(d => d.toISOString()), ['2027-02-08T12:30:00.000Z'])
  assert.equal(weeklyClasses('2027-02-01', '2027-02-01', '18:01', ['1'], now).dates.length, 1)
  const past = weeklyClasses('2027-02-01', '2027-02-01', '17:59', ['1'], now)
  assert.equal(past.dates.length, 0)
  assert.match(past.error, /No upcoming classes/)
})
