import { describe, it, expect } from 'vitest'
import { DEFAULT_POSITION } from 'chess.js'
import { answers, variation, diagram } from '../../src/lib/chess/class-questions'

describe('class questions', () => {
  it('normalises coordinates and accepts complete alternatives', () => {
    expect(answers(DEFAULT_POSITION, 'e4 e5 | d2d4 d5 | e4 e5')).toBe('e4 e5 | d4 d5')
    expect(variation(DEFAULT_POSITION, 'e2e4 e7e5')).toBe('e4 e5')
  })
  it('rejects illegal continuations, null moves and diagrams without kings', () => {
    for (const s of ['e4 e4', 'e4 |', '--', 'Qh5', 'e4 e5 | a9', 'e4 '.repeat(30)])
      expect(answers(DEFAULT_POSITION, s)).toBeUndefined()
    expect(answers('8/8/8/8/8/8/8/8 w - - 0 1', 'a4')).toBeUndefined()
  })
  it('hides pieces without changing the original board', () => {
    expect(diagram(DEFAULT_POSITION, 'pawns')).toBe('8/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1')
    expect(diagram(DEFAULT_POSITION, 'blind')).toBe('8/8/8/8/8/8/8/8 w - - 0 1')
    expect(diagram(DEFAULT_POSITION, 'normal')).toBe(DEFAULT_POSITION)
  })
})
