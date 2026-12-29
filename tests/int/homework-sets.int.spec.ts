// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { parsePuzzles } from '@/lib/homework-set'
import { mateExamples } from '@/lib/mate-examples'

function setForm(count: number) {
  const form = new FormData()
  for (const { fen, solution } of mateExamples.slice(0, count)) {
    form.append('puzzleFen', fen)
    form.append('puzzleLine', solution)
  }
  return form
}
describe('Homework puzzle sets', () => {
  it('supplies 20 distinct, unambiguous mates in one', () => {
    expect(new Set(mateExamples.map((row) => row.fen)).size).toBe(20)
    for (const { fen, solution } of mateExamples) {
      expect(new Chess(fen).moves().filter((move) => move.endsWith('#'))).toEqual([solution])
    }
  })
  it('requires coach approval, keeps the order and validates every line', () => {
    const form = setForm(20)
    expect(() => parsePuzzles(form, true)).toThrow(/approve/i)
    form.set('approveSet', 'on')
    expect(parsePuzzles(form, true)).toEqual(mateExamples)
    form.append('puzzleFen', mateExamples[0].fen)
    form.append('puzzleLine', 'illegal')
    expect(() => parsePuzzles(form, true)).toThrow(/21/)
  })
  it('allows independent sets without answers and rejects missing boards', () => {
    const form = setForm(10)
    form.delete('puzzleLine')
    expect(parsePuzzles(form, false)).toHaveLength(10)
    expect(() => parsePuzzles(setForm(1), false)).toThrow()
    form.append('puzzleFen', '')
    expect(() => parsePuzzles(form, false)).toThrow()
  })
})
