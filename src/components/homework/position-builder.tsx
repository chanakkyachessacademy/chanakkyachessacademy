'use client'
import { useState } from 'react'
import { Chess } from 'chess.js'
import { Dialog, DialogTitle, DialogContent, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
const names = ['King', 'Queen', 'Rook', 'Bishop', 'Knight', 'Pawn']
const codes = 'KQRBNPkqrbnp'
const squares = Array.from({ length: 64 }, (_, i) => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8)))
function piece(p: string) {
  const i = codes.indexOf(p)
  return p ? (i < 6 ? 'White ' : 'Black ') + names[i % 6] : 'Empty'
}
function icon(p: string) {
  return p ? String.fromCodePoint(9812 + codes.indexOf(p)) : ''
}
type Board = Record<string, string>
export function PositionBuilder({
  close,
  apply,
}: {
  close: () => void
  apply: (fen: string) => void
}) {
  const [board, set] = useState<Board>({}),
    [tool, pick] = useState('K'),
    [turn, move] = useState('w'),
    [error, warn] = useState('')
  function place(s: string) {
    const next = { ...board }
    if (tool === 'K' || tool === 'k') for (const k in next) if (next[k] === tool) delete next[k]
    next[s] = tool
    set(next)
    warn('')
  }
  function ready() {
    const rows = Array.from({ length: 8 }, (_, r) =>
      squares
        .slice(8 * r, 8 * r + 8)
        .map((s) => board[s] || '1')
        .join('')
        .replace(/1+/g, (x) => String(x.length)),
    ).join('/')
    if (!rows.includes('k') || !rows.includes('K')) return warn('Place one king of each colour.')
    const fen = rows + ' ' + turn + ' - - 0 1'
    try {
      const game = new Chess(fen)
      if (new Chess(rows + (turn === 'w' ? ' b' : ' w') + ' - - 0 1').isCheck())
        return warn('The king waiting to move is in check. Change the turn or move a piece.')
      if (game.isGameOver())
        return warn('This game has already ended. Give the student a move to find.')
      apply(fen)
    } catch {
      warn('Check the position. Pawns cannot stand on the first or last rank.')
    }
  }
  const option =
    'rounded-lg border px-3 py-2 text-sm aria-pressed:bg-emerald-800 aria-pressed:text-white'
  return (
    <Dialog open onOpenChange={close}>
      <DialogContent className="w-[96vw] sm:max-w-3xl max-h-[94dvh] overflow-auto">
        <DialogTitle>Set up a position</DialogTitle>
        <DialogDescription>
          Choose a piece, then tap a square. Place both kings first.
        </DialogDescription>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid grid-cols-8 aspect-square self-start rounded-lg overflow-hidden">
            {squares.map((s, i) => (
              <button
                key={s}
                aria-label={s + ' ' + piece(board[s])}
                onClick={() => place(s)}
                className="relative flex aspect-square items-center justify-center text-3xl leading-none text-black hover:ring-2 hover:ring-inset hover:ring-teal-500"
                style={{
                  backgroundColor: (i + Math.floor(i / 8)) % 2 ? '#84ae98' : '#edf3dc',
                  fontFamily: 'Segoe UI Symbol, sans-serif',
                }}
              >
                {icon(board[s])}
                <small className="absolute bottom-0.5 left-0.5 text-[9px]">{s}</small>
              </button>
            ))}
          </div>
          <div className="space-y-3">
            {['White', 'Black'].map((label, i) => (
              <div key={label}>
                <strong className="text-sm">{label}</strong>
                <div className="grid grid-cols-6 gap-1">
                  {codes
                    .slice(i * 6, i * 6 + 6)
                    .split('')
                    .map((p) => (
                      <button
                        key={p}
                        aria-label={piece(p)}
                        title={piece(p)}
                        aria-pressed={tool === p}
                        onClick={() => pick(p)}
                        className="rounded-lg border py-1 text-3xl aria-pressed:bg-emerald-800 aria-pressed:text-white"
                        style={{ fontFamily: 'Segoe UI Symbol, sans-serif' }}
                      >
                        {icon(p)}
                      </button>
                    ))}
                </div>
              </div>
            ))}
            <div className="flex gap-2">
              <button className={option} aria-pressed={!tool} onClick={() => pick('')}>
                Eraser
              </button>
              <button
                className={option}
                onClick={() => {
                  set({})
                  warn('')
                }}
              >
                Clear board
              </button>
            </div>
            <div className="flex gap-2">
              {['White', 'Black'].map((l, i) => (
                <button
                  key={l}
                  aria-pressed={turn === 'wb'[i]}
                  className={option}
                  onClick={() => {
                    move('wb'[i])
                    warn('')
                  }}
                >
                  {l} to move
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Simple positions only. Castling and en passant are off.
            </p>
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
            <Button onClick={ready}>Use this position</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
