import { Chess } from 'chess.js'

export interface ParsedPgnHeader {
  event?: string
  site?: string
  date?: string
  round?: string
  white?: string
  black?: string
  result?: string
  whiteElo?: number
  blackElo?: number
  whiteTitle?: string
  blackTitle?: string
  eco?: string
  opening?: string
  variation?: string
  fen?: string
}

export interface ParsedPgnGame {
  headers: ParsedPgnHeader
  movesText: string
  rawPgn: string
  totalMoves: number
}

/**
 * Extracts standard PGN tag pairs from PGN string
 */
export function extractPgnHeaders(pgn: string): ParsedPgnHeader {
  const headers: ParsedPgnHeader = {}
  const tagRegex = /\[\s*([A-Za-z0-9_]+)\s+"([^"]*)"\s*\]/g
  let match: RegExpExecArray | null

  while ((match = tagRegex.exec(pgn)) !== null) {
    const key = match[1].toLowerCase()
    const val = match[2].trim()

    switch (key) {
      case 'event':
        headers.event = val
        break
      case 'site':
        headers.site = val
        break
      case 'date':
        headers.date = val
        break
      case 'round':
        headers.round = val
        break
      case 'white':
        headers.white = val
        break
      case 'black':
        headers.black = val
        break
      case 'result':
        headers.result = val
        break
      case 'whiteelo':
        headers.whiteElo = parseInt(val, 10) || undefined
        break
      case 'blackelo':
        headers.blackElo = parseInt(val, 10) || undefined
        break
      case 'whitetitle':
        headers.whiteTitle = val
        break
      case 'blacktitle':
        headers.blackTitle = val
        break
      case 'eco':
        headers.eco = val
        break
      case 'opening':
        headers.opening = val
        break
      case 'variation':
        headers.variation = val
        break
      case 'fen':
        headers.fen = val
        break
    }
  }

  return headers
}

/**
 * Splits a multi-game PGN string into individual raw game strings
 */
export function splitMultiGamePgn(multiPgn: string): string[] {
  const games: string[] = []
  const trimmed = multiPgn.trim()
  if (!trimmed) return games

  // Match the start of each game: a line starting with [Event
  const gameChunks = trimmed.split(/(?=\[Event\s+)/gi)

  for (const chunk of gameChunks) {
    const game = chunk.trim()
    if (game.length > 0) {
      games.push(game)
    }
  }

  return games
}

/**
 * Parses a single game PGN, validates moves with chess.js, and computes move count
 */
export function parseSinglePgn(rawPgn: string): ParsedPgnGame {
  const headers = extractPgnHeaders(rawPgn)

  // Strip headers to isolate move text
  const movesText = rawPgn.replace(/\[\s*[A-Za-z0-9_]+\s+"[^"]*"\s*\]/g, '').trim()

  let totalMoves = 0
  try {
    const chess = new Chess()
    chess.loadPgn(rawPgn)
    const history = chess.history()
    totalMoves = Math.ceil(history.length / 2)
  } catch (_e) {
    // If chess.js fails on complex annotations or comments, estimate moves from text
    const moveNumbers = movesText.match(/\b\d+\./g)
    totalMoves = moveNumbers ? moveNumbers.length : 0
  }

  return {
    headers,
    movesText,
    rawPgn,
    totalMoves,
  }
}
