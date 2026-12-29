import React from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { PuzzleLibrary } from '@/components/homework/puzzle-library'
import { decodePuzzle } from '@/lib/chess/lichess'
import { browse } from '@/lib/chess/library-db'
import { publishPuzzle } from '@/app/(frontend)/puzzle-library/publish'

vi.mock('@/app/(frontend)/puzzle-library/publish', () => ({ publishPuzzle: vi.fn() }))
vi.mock('@/lib/chess/library-db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/chess/library-db')>()),
  browse: vi.fn(),
}))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})
it.each([10000, 10001])('requests confirmation only above 10,000 (%i)', (count) => {
  const postMessage = vi.fn()
  vi.stubGlobal(
    'Worker',
    class {
      postMessage = postMessage
    },
  )
  const confirm = vi.fn(() => false)
  vi.stubGlobal('confirm', confirm)
  vi.mocked(browse).mockResolvedValue({ count: 0, rows: [] })
  render(React.createElement(PuzzleLibrary, { user: 'test' }))
  fireEvent.change(screen.getByLabelText('Lichess file'), {
    target: { files: [new File(['test'], 'test.csv')] },
  })
  fireEvent.change(screen.getByLabelText('New puzzles'), { target: { value: String(count) } })
  fireEvent.click(screen.getByText('Import'))
  expect(confirm).toHaveBeenCalledTimes(count > 10000 ? 1 : 0)
  expect(postMessage).toHaveBeenCalledTimes(count > 10000 ? 0 : 1)
})
it('appends another full batch to 50,000 local puzzles', async () => {
  const postMessage = vi.fn()
  vi.stubGlobal(
    'Worker',
    class {
      postMessage = postMessage
    },
  )
  vi.stubGlobal('confirm', () => true)
  vi.mocked(browse).mockResolvedValue({ count: 50000, rows: [] })
  render(React.createElement(PuzzleLibrary, { user: 'test' }))
  await screen.findByText(/50,000 local puzzles/)
  fireEvent.change(screen.getByLabelText('Lichess file'), {
    target: { files: [new File(['test'], 'test.csv')] },
  })
  fireEvent.click(screen.getByText('+50,000'))
  expect(screen.getByText(/after import/).textContent).toContain((100000).toLocaleString())
  fireEvent.change(screen.getByLabelText('Minimum plays'), { target: { value: '50' } })
  fireEvent.change(screen.getByLabelText('Student moves'), { target: { value: '2' } })
  fireEvent.click(screen.getByText('Import'))
  expect(postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ limit: 50000, minPlays: 50, moves: 2 }),
  )
})
it('limits balanced batches and rejects too many new puzzles', () => {
  vi.mocked(browse).mockResolvedValue({ count: 0, rows: [] })
  render(React.createElement(PuzzleLibrary, { user: 'test' }))
  fireEvent.change(screen.getByLabelText('Lichess file'), {
    target: { files: [new File(['test'], 'test.csv')] },
  })
  fireEvent.click(screen.getByText('+50,000'))
  fireEvent.change(screen.getByLabelText('Selection'), { target: { value: 'balanced' } })
  const input = screen.getByLabelText('New puzzles') as HTMLInputElement
  expect(input.value).toBe('10000')
  fireEvent.change(input, { target: { value: '10001' } })
  fireEvent.click(screen.getByText('Import'))
  expect(screen.getByText(/Choose between 1 and 10,000/)).toBeTruthy()
})
it('passes the solution to homework and respects a cancelled replacement', async () => {
  const p = decodePuzzle(
    '00sHx,q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17,e8d7 a2e6 d7d8 f7f8,1760,80,83,72,mate mateIn2 middlegame short,https://lichess.org/yyznGmXs/black#34,Italian_Game,'.split(
      ',',
    ),
  )
  vi.mocked(browse).mockResolvedValue({ count: 1, rows: [p] })
  vi.mocked(publishPuzzle).mockResolvedValue({ confirm: 'original', title: 'Existing' })
  const confirm = vi.fn(() => false)
  vi.stubGlobal('confirm', confirm)
  const onAdd = vi.fn()
  render(React.createElement(PuzzleLibrary, { user: 'test', onAdd }))
  fireEvent.click(await screen.findByLabelText('Select 00sHx'))
  fireEvent.click(screen.getByText(/Add selected/))
  expect(onAdd).toHaveBeenCalledWith([p])
  fireEvent.click(screen.getByText('Set Puzzle of the Day'))
  await vi.waitFor(() => expect(confirm).toHaveBeenCalledOnce())
  expect(publishPuzzle).toHaveBeenCalledOnce()
})
