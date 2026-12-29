import React from 'react'
import { describe, it, expect, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { HomeworkPuzzleBoard } from '@/components/homework/homework-puzzle-board'

const SCHOLAR_FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
const BLACK_TO_MOVE_FEN = '4k3/8/8/8/8/8/4Q3/4K3 b - - 0 1'

afterEach(() => {
  cleanup()
})

describe('HomeworkPuzzleBoard', () => {
  it('renders the FEN position and supports flipping orientation', () => {
    render(React.createElement(HomeworkPuzzleBoard, { fen: SCHOLAR_FEN }))

    const wrapper = screen.getByTestId('homework-puzzle-board')
    expect(wrapper.getAttribute('data-fen')).toBe(SCHOLAR_FEN)
    expect(screen.getByText('White to move')).toBeTruthy()

    const board = screen.getByTestId('chessboard')
    expect(board.getAttribute('data-position')).toBe(SCHOLAR_FEN)
    expect(board.getAttribute('data-orientation')).toBe('white')

    fireEvent.click(screen.getByRole('button', { name: /flip/i }))
    expect(screen.getByTestId('chessboard').getAttribute('data-orientation')).toBe('black')
  })

  it('defaults board orientation to Black when Black is to move', () => {
    render(React.createElement(HomeworkPuzzleBoard, { fen: BLACK_TO_MOVE_FEN }))

    expect(screen.getByText('Black to move')).toBeTruthy()
    expect(screen.getByTestId('chessboard').getAttribute('data-orientation')).toBe('black')
  })

  it('shows an error state instead of crashing on an invalid FEN', () => {
    render(React.createElement(HomeworkPuzzleBoard, { fen: 'invalid-fen' }))

    expect(screen.getByText(/Invalid puzzle FEN/i)).toBeTruthy()
    expect(screen.queryByTestId('chessboard')).toBeNull()
  })
})
