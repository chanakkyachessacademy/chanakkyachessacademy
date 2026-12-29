const categories = {
  Checkmate:
    'mateIn1 mateIn2 mateIn3 mateIn4 mateIn5 mate backRankMate smotheredMate anastasiaMate arabianMate bodenMate doubleBishopMate dovetailMate hookMate',
  Tactics:
    'fork pin skewer discoveredAttack doubleCheck hangingPiece trappedPiece sacrifice deflection attraction clearance interference intermezzo xRayAttack capturingDefender defensiveMove quietMove zugzwang advancedPawn promotion underPromotion enPassant castling',
  Attack: 'kingsideAttack queensideAttack attackingF2F7 exposedKing',
  'Game stage':
    'opening middlegame endgame pawnEndgame knightEndgame bishopEndgame rookEndgame queenEndgame queenRookEndgame',
  Practice: 'oneMove short long veryLong advantage crushing equality master masterVsMaster superGM',
}
export function themeName(t: string) {
  const title = t.replace(/([A-Z0-9]+)/g, ' $1').replace(/^./, (x) => x.toUpperCase())
  return (
    (
      {
        mate: 'Checkmate',
        mateIn5: 'Mate in 5 or more',
        attackingF2F7: 'Attack on f2 or f7',
        xRayAttack: 'X-ray attack',
        oneMove: 'One move',
      } as Record<string, string>
    )[t] || title
  )
}
export function ThemeMenu({
  value,
  onChange,
  className,
}: {
  value: string
  onChange: (v: string) => void
  className: string
}) {
  return (
    <select className={className} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">All themes</option>
      {Object.entries(categories).map(([group, tags]) => (
        <optgroup key={group} label={group}>
          {tags.split(' ').map((t) => (
            <option key={t} value={t}>
              {themeName(t)}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}
