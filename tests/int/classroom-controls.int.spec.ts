import { createElement } from 'react'
import { DEFAULT_POSITION } from 'chess.js'
import { render, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { ClassroomBoard } from '@/components/classrooms/classroom-board'

vi.mock('@/hooks/useActiveSessionGuard', () => ({ useActiveSessionGuard: () => {} }))
vi.mock('@/lib/supabase/realtime', () => ({ getSupabaseRealtimeClient: () => null }))
vi.mock('@/components/chess/chess-board', () => ({
  default: ({ onPieceDrop }: { onPieceDrop: (move: {sourceSquare: string; targetSquare: string}) => boolean }) =>
    createElement('button', { onClick: () => onPieceDrop({ sourceSquare: 'e2', targetSquare: 'e4' }) }, 'Play e4'),
}))
vi.mock('@/components/classrooms/lesson-library', () => ({
  LessonLibrary: ({ load }: { load: (fen: string, replay?: boolean) => void }) =>
    createElement('button', { onClick: () => load(DEFAULT_POSITION) }, 'New lesson'),
}))

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

function openBoard(fail = false, canTeach = true) {
  const board = { fen: DEFAULT_POSITION, arrows: [], updatedAt: '2026-01-01T00:00:00Z', active: true }
  const patches: typeof board[] = []
  vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
    if (init.method !== 'PATCH') return Response.json(board)
    const next = JSON.parse(String(init.body))
    patches.push(next)
    return fail ? Response.json({ error: 'Offline' }, { status: 503 }) : Response.json({ ...next, active: true })
  })
  render(createElement(ClassroomBoard, { id: 'room', userId: 'coach', canTeach, active: true, initial: board, header: null }))
  return patches
}

it('keeps previews private and allows returning to the shared position', async () => {
  const patches = openBoard()
  fireEvent.click(screen.getByText('Play e4'))
  fireEvent.click(screen.getByText('Return to student board'))
  expect(screen.getByText('Board matches the shared position')).toBeTruthy()
  fireEvent.click(screen.getByText('Undo'))
  expect(patches).toHaveLength(0)
  fireEvent.click(screen.getByText('Share board'))
  await screen.findByText('Board shared.')
  expect(patches).toHaveLength(1)
})

it('sends the new move once and pauses before a new lesson', async () => {
  const patches = openBoard()
  const toggle = screen.getByLabelText('Share moves automatically') as HTMLInputElement
  fireEvent.click(toggle)
  fireEvent.click(screen.getByText('Play e4'))
  await screen.findByText('Board shared.')
  expect(patches[0].fen).toContain(' b ')
  fireEvent.click(screen.getByText('New lesson'))
  expect(toggle.checked).toBe(false)
  expect(patches).toHaveLength(1)
})

it('keeps a retryable preview after a failed share', async () => {
  openBoard(true)
  const toggle = screen.getByLabelText('Share moves automatically') as HTMLInputElement
  fireEvent.click(toggle)
  fireEvent.click(screen.getByText('Play e4'))
  await screen.findByText('Offline')
  expect(toggle.checked).toBe(false)
  expect((screen.getByText('Share board') as HTMLButtonElement).disabled).toBe(false)
})

it('hides teaching controls for students', async () => {
  openBoard(false, false)
  await waitFor(() => expect(screen.getByText('Shared board')).toBeTruthy())
  expect(screen.queryByText('Share moves automatically')).toBeNull()
  expect(screen.queryByText('Share board')).toBeNull()
})
