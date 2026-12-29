import { Chess } from 'chess.js';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const EMPTY_FEN = '8/8/8/8/8/8/8/8 w - - 0 1';

export interface EvaluableStatus {
  evaluable: boolean;
  reason?: string;
  whiteKingCount: number;
  blackKingCount: number;
}

export function validateFen(fen: string): boolean {
  try {
    new Chess(fen);
    return true;
  } catch (_error) {
    return false;
  }
}

export function validateClassroomFen(fen: string): boolean {
  if (fen.length > 150) return false;
  if (validateFen(fen)) return true;
  // Teaching diagrams may omit kings or show pieces outside a playable position.
  const [placement, ...fields] = fen.split(' ');
  if (!/^[wb] - - 0 1$/.test(fields.join(' '))) return false;
  const ranks = placement.split('/');
  return ranks.length === 8 && ranks.every((rank) =>
    /^[prnbqkPRNBQK1-8]+$/.test(rank) && !/[1-8]{2}/.test(rank) &&
    [...rank].reduce((width, char) => width + (Number(char) || 1), 0) === 8,
  );
}

export function isPositionEvaluable(fen: string): EvaluableStatus {
  try {
    const parts = fen.trim().split(/\s+/);
    const placement = parts[0] || '';
    let whiteKingCount = 0;
    let blackKingCount = 0;

    for (const char of placement) {
      if (char === 'K') whiteKingCount++;
      if (char === 'k') blackKingCount++;
    }

    if (whiteKingCount === 0 && blackKingCount === 0) {
      return { evaluable: false, reason: 'Add White and Black kings to analyze position', whiteKingCount, blackKingCount };
    }
    if (whiteKingCount === 0) {
      return { evaluable: false, reason: 'Add a White king to analyze position', whiteKingCount, blackKingCount };
    }
    if (blackKingCount === 0) {
      return { evaluable: false, reason: 'Add a Black king to analyze position', whiteKingCount, blackKingCount };
    }
    if (whiteKingCount > 1 || blackKingCount > 1) {
      return { evaluable: false, reason: 'Only one king per color is allowed for engine evaluation', whiteKingCount, blackKingCount };
    }

    return { evaluable: true, whiteKingCount, blackKingCount };
  } catch {
    return { evaluable: false, reason: 'Invalid board position', whiteKingCount: 0, blackKingCount: 0 };
  }
}

export function squareToIndices(sq: string): [number, number] | null {
  if (!sq || typeof sq !== 'string' || sq.length !== 2) return null;
  const file = sq[0].toLowerCase();
  const rank = sq[1];
  if (file < 'a' || file > 'h' || rank < '1' || rank > '8') return null;
  const col = file.charCodeAt(0) - 97;
  const row = 8 - parseInt(rank, 10);
  return [row, col];
}

export function indicesToSquare(row: number, col: number): string | null {
  if (row < 0 || row > 7 || col < 0 || col > 7) return null;
  const file = String.fromCharCode(97 + col);
  const rank = String(8 - row);
  return file + rank;
}

export function getPieceFenChar(pieceInput: any): string | null {
  if (!pieceInput || pieceInput === 'trash') return null;
  let code = '';
  if (typeof pieceInput === 'string') {
    code = pieceInput.trim();
  } else if (typeof pieceInput === 'object') {
    if (pieceInput.pieceType) {
      code = String(pieceInput.pieceType);
    } else if (pieceInput.type && pieceInput.color) {
      code = `${pieceInput.color}${String(pieceInput.type).toUpperCase()}`;
    }
  }

  if (code.length === 1 && 'pnbrqkPNBRQK'.includes(code)) {
    return code;
  }

  if (code.length === 2) {
    const color = code[0].toLowerCase();
    const type = code[1].toUpperCase();
    if ((color === 'w' || color === 'b') && 'PNBRQK'.includes(type)) {
      return color === 'w' ? type : type.toLowerCase();
    }
  }

  return null;
}

export function normalizeFen(fen: string): string {
  if (!fen || typeof fen !== 'string') return START_FEN;
  const parts = fen.trim().split(/\s+/);
  const placement = parts[0] || '8/8/8/8/8/8/8/8';
  const activeColor = parts[1] === 'b' ? 'b' : 'w';
  const castling = parts[2] || '-';
  const enPassant = parts[3] || '-';
  const halfmove = parts[4] && !isNaN(Number(parts[4])) ? parts[4] : '0';
  const fullmove = parts[5] && !isNaN(Number(parts[5])) ? parts[5] : '1';

  const ranks = placement.split('/');
  while (ranks.length < 8) ranks.push('8');
  const validRanks = ranks.slice(0, 8).map((r) => {
    let count = 0;
    for (const c of r) {
      if (/\d/.test(c)) count += parseInt(c, 10);
      else if ('pnbrqkPNBRQK'.includes(c)) count += 1;
    }
    return count === 8 ? r : '8';
  });

  return `${validRanks.join('/')} ${activeColor} ${castling} ${enPassant} ${halfmove} ${fullmove}`;
}

export function parseFen(fen: string) {
  const normalized = normalizeFen(fen);
  const parts = normalized.split(' ');
  const rows = parts[0].split('/');
  const board: (string | null)[][] = [];

  for (let r = 0; r < 8; r++) {
    const rowStr = rows[r] || '8';
    const rowArr: (string | null)[] = [];
    for (const char of rowStr) {
      if (/\d/.test(char)) {
        const count = parseInt(char, 10);
        for (let i = 0; i < count; i++) rowArr.push(null);
      } else if ('pnbrqkPNBRQK'.includes(char)) {
        rowArr.push(char);
      }
    }
    while (rowArr.length < 8) rowArr.push(null);
    board.push(rowArr.slice(0, 8));
  }

  return {
    board,
    activeColor: parts[1] || 'w',
    castling: parts[2] || '-',
    enPassant: parts[3] || '-',
    halfmove: parts[4] || '0',
    fullmove: parts[5] || '1',
  };
}

export function buildFen(parsed: ReturnType<typeof parseFen>): string {
  const rowStrings = parsed.board.map((row) => {
    let result = '';
    let emptyCount = 0;
    for (const cell of row) {
      if (!cell) {
        emptyCount++;
      } else {
        if (emptyCount > 0) {
          result += emptyCount;
          emptyCount = 0;
        }
        result += cell;
      }
    }
    if (emptyCount > 0) result += emptyCount;
    return result || '8';
  });

  const placement = rowStrings.join('/');
  return `${placement} ${parsed.activeColor} ${parsed.castling} ${parsed.enPassant} ${parsed.halfmove} ${parsed.fullmove}`;
}

export function getPieceAtSquare(fen: string, square: string): string | null {
  const idx = squareToIndices(square);
  if (!idx) return null;
  const parsed = parseFen(fen);
  const char = parsed.board[idx[0]][idx[1]];
  if (!char) return null;
  const isWhite = char === char.toUpperCase();
  return `${isWhite ? 'w' : 'b'}${char.toUpperCase()}`;
}

export function toggleCastlingFlag(currentCastling: string, flag: 'K' | 'Q' | 'k' | 'q'): string {
  let c = currentCastling === '-' ? '' : currentCastling;
  if (c.includes(flag)) {
    c = c.replace(flag, '');
  } else {
    c += flag;
  }
  let sorted = '';
  for (const ch of ['K', 'Q', 'k', 'q'] as const) {
    if (c.includes(ch)) sorted += ch;
  }
  return sorted || '-';
}

export function updateCastlingRights(fen: string, castling: string): string {
  const parsed = parseFen(fen);
  parsed.castling = castling || '-';
  return buildFen(parsed);
}

export function updateActiveColor(fen: string, color: 'w' | 'b'): string {
  const parsed = parseFen(fen);
  parsed.activeColor = color;
  return buildFen(parsed);
}

export function updateFenBoard(
  currentFen: string,
  source: string,
  target: string,
  piece?: any,
  allowIllegal: boolean = true,
): string {
  // 1. Strict Game Mode: Enforce legal chess moves
  if (!allowIllegal) {
    if (source !== 'spare' && target !== 'offboard') {
      try {
        const game = new Chess(currentFen);
        const move = game.move({ from: source, to: target, promotion: 'q' });
        if (move) return game.fen();
      } catch {
        return currentFen;
      }
    }
    return currentFen;
  }

  // 2. Free Setup Mode: Direct board manipulation
  try {
    const parsed = parseFen(currentFen);
    let pieceChar = getPieceFenChar(piece);

    // If source is a board square, extract piece if not explicitly provided
    if (source !== 'spare' && source !== 'offboard') {
      const srcIdx = squareToIndices(source);
      if (srcIdx) {
        const existingAtSource = parsed.board[srcIdx[0]][srcIdx[1]];
        if (!pieceChar && existingAtSource) {
          pieceChar = existingAtSource;
        }
        // Clear source square
        parsed.board[srcIdx[0]][srcIdx[1]] = null;
      }
    }

    // If target is a board square, place piece
    if (target !== 'offboard' && target !== 'trash') {
      const tgtIdx = squareToIndices(target);
      if (tgtIdx && pieceChar) {
        parsed.board[tgtIdx[0]][tgtIdx[1]] = pieceChar;
      }
    }

    // Auto-sanitize castling rights if King or Rooks are missing from home squares
    let castling = parsed.castling;
    if (castling !== '-') {
      if (parsed.board[7][4] !== 'K') castling = castling.replace(/[KQ]/g, '');
      if (parsed.board[7][7] !== 'R') castling = castling.replace('K', '');
      if (parsed.board[7][0] !== 'R') castling = castling.replace('Q', '');
      if (parsed.board[0][4] !== 'k') castling = castling.replace(/[kq]/g, '');
      if (parsed.board[0][7] !== 'r') castling = castling.replace('k', '');
      if (parsed.board[0][0] !== 'r') castling = castling.replace('q', '');
      parsed.castling = castling || '-';
    }

    return buildFen(parsed);
  } catch (err) {
    console.error('Error updating board position:', err);
    return currentFen;
  }
}
