/**
 * Security utility to sanitize chess notation, PGNs, notes, and user-provided inputs
 * against Stored Cross-Site Scripting (XSS), script injection, and payload tampering.
 */

/**
 * Strips all HTML tags, script blocks, event handlers, and pseudo-protocols from text.
 */
export function sanitizeText(input: unknown): string {
  if (typeof input !== 'string') return ''
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove <script> blocks
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')   // Remove <style> blocks
    .replace(/<[^>]+>/g, '')                                          // Strip HTML tags
    .replace(/javascript:/gi, '')                                      // Strip javascript: pseudo-protocol
    .replace(/data:\s*text\/html/gi, '')                              // Strip data:text/html
    .replace(/on\w+\s*=/gi, '')                                       // Strip inline event handlers (onload=, onerror=)
    .trim()
}

/**
 * Sanitizes a PGN (Portable Game Notation) string while preserving standard
 * PGN headers, move numbers, comments, and annotations.
 */
export function sanitizePGN(pgn: unknown): string {
  if (typeof pgn !== 'string') return ''
  // 1. Strip dangerous tags and scripts
  let cleaned = sanitizeText(pgn)
  
  // 2. Limit excessive whitespace
  cleaned = cleaned.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n')
  
  // 3. Cap max length to prevent database buffer bloat (max 50,000 chars per game)
  if (cleaned.length > 50000) {
    cleaned = cleaned.slice(0, 50000)
  }
  
  return cleaned.trim()
}

/**
 * Validates whether a given string adheres to standard 6-field chess FEN notation.
 */
export function isValidFEN(fen: unknown): boolean {
  if (typeof fen !== 'string') return false
  const trimmed = fen.trim()
  const parts = trimmed.split(/\s+/)
  if (parts.length !== 6) return false

  const [board, turn, castling, ep, halfmove, fullmove] = parts

  // 1. Board rank validation (8 ranks separated by '/')
  const ranks = board.split('/')
  if (ranks.length !== 8) return false

  // 2. Turn validation ('w' or 'b')
  if (turn !== 'w' && turn !== 'b') return false

  // 3. Castling availability ('-' or combinations of K, Q, k, q)
  if (!/^(-|[KQkq]{1,4})$/.test(castling)) return false

  // 4. En-passant target square ('-' or valid algebraic square on rank 3 or 6)
  if (!/^(-|[a-h][36])$/.test(ep)) return false

  // 5. Halfmove clock and fullmove number (non-negative integers)
  const half = Number(halfmove)
  const full = Number(fullmove)
  if (isNaN(half) || half < 0 || isNaN(full) || full < 1) return false

  return true
}
