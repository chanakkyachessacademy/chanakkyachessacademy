import { createElement } from 'react'
import { Chess, DEFAULT_POSITION } from 'chess.js'
import { render, cleanup, screen, fireEvent, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { LessonQueue } from '@/components/classrooms/lesson-queue'
import { savePortalEntry } from '@/lib/db/portal'

vi.mock('@/lib/db/portal', () => ({
  getPortalEntry: vi.fn(async () => undefined),
  savePortalEntry: vi.fn(async () => {}),
}))
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})
function renderQueue() {
  const load = vi.fn()
  const show = (fen: string) =>
    createElement(LessonQueue, {
      userId: 'owner',
      position: { fen, arrows: [] },
      busy: false,
      endpoint: '/room',
      load,
    })
  const result = render(show(DEFAULT_POSITION))
  fireEvent.click(screen.getByText(/Lesson plans/))
  return { load, show: (fen: string) => result.rerender(show(fen)) }
}
const click = (text: string) => fireEvent.click(screen.getByRole('button', { name: text }))
it('reorders, duplicates and privately loads snapshots without passing notes to the board', async () => {
  const ui = renderQueue()
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Add current position' }).matches(':disabled')).toBe(
      false,
    ),
  )
  click('Add current position')
  fireEvent.change(screen.getByLabelText('Private notes'), { target: { value: 'Secret line' } })
  const game = new Chess()
  game.move('e4')
  ui.show(game.fen())
  click('Add current position')
  click('Move up 2')
  click('Duplicate')
  expect(ui.load).not.toHaveBeenCalled()
  click('First step')
  expect(ui.load).toHaveBeenLastCalledWith({ fen: game.fen(), arrows: [] })
  click('Next step')
  expect(ui.load).toHaveBeenLastCalledWith({ fen: DEFAULT_POSITION, arrows: [] })
  expect(savePortalEntry).toHaveBeenCalledWith(
    { owner: 'owner', portal: 'coach' },
    'class-plans:v1',
    'preference',
    expect.objectContaining({ current: 1 }),
  )
})
it('rejects a malicious plan with invalid arrows without changing the current lesson', async () => {
  renderQueue()
  const input = screen.getByLabelText('Import plan')
  await waitFor(() => expect(input.matches(':disabled')).toBe(false))
  const data = {
    version: 1,
    plan: {
      title: 'Invalid',
      steps: [
        { title: 'Diagram', notes: '', fen: DEFAULT_POSITION, arrows: [{ from: 'a1', to: 'a9' }] },
      ],
    },
  }
  fireEvent.change(input, {
    target: { files: [{ size: 444, text: async () => JSON.stringify(data) }] },
  })
  await screen.findByText(/Choose a valid exported lesson/)
  expect(savePortalEntry).not.toHaveBeenCalled()
})
