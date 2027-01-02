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
