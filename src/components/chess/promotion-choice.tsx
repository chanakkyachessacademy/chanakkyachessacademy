export function PromotionChoice({
  fen,
  value,
  onChange,
}: {
  fen: string
  value: string
  onChange: (piece: string) => void
}) {
  const [position, turn] = fen.split(' ')
  const ranks = position.split('/')
  if (!(turn === 'w' ? ranks[1]?.includes('P') : ranks[6]?.includes('p'))) return null
  return (
    <label className="flex items-center gap-2 text-sm">
      Promote pawn to
      <select
        className="rounded border bg-background p-1"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="q">Queen</option>
        <option value="r">Rook</option>
        <option value="b">Bishop</option>
        <option value="n">Knight</option>
      </select>
    </label>
  )
}
