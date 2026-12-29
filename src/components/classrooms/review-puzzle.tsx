'use client'
import ChessBoard from '@/components/chess/chess-board'
export function ReviewPuzzle({
  fen,
  prompt,
  solution,
}: {
  fen: string
  prompt?: string
  solution: string
}) {
  return (
    <details className="my-2">
      <summary className="cursor-pointer">Try again · {prompt || 'Find the best move'}</summary>
      <ChessBoard
        position={fen}
        className="max-w-[320px]"
        allowDragging={false}
        boardOrientation={fen.split(' ')[1] === 'b' ? 'black' : 'white'}
      />
      <details>
        <summary>Reveal solution</summary>
        {solution}
      </details>
    </details>
  )
}
