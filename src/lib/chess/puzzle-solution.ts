export function puzzleSolutionMoves(pgn: string) {
  return pgn
    .replace(/\{[^}]*\}/g, '')
    .replace(/\d+\.+/g, '')
    .replace(/[!?]/g, '')
    .split(/\s+/)
    .filter(move => move && !['1-0', '0-1', '1/2-1/2', '*'].includes(move))
}
