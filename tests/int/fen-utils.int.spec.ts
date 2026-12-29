import { describe, it, expect } from 'vitest';
import {
  START_FEN,
  EMPTY_FEN,
  updateFenBoard,
  getPieceAtSquare,
  isPositionEvaluable,
  normalizeFen,
  toggleCastlingFlag,
  squareToIndices,
  indicesToSquare,
} from '@/lib/chess/fen-utils';

describe('Chess Studio & FEN Converter Utilities', () => {
  it('correctly maps squares to indices and vice versa', () => {
    expect(squareToIndices('a8')).toEqual([0, 0]);
    expect(squareToIndices('h8')).toEqual([0, 7]);
    expect(squareToIndices('a1')).toEqual([7, 0]);
    expect(squareToIndices('h1')).toEqual([7, 7]);
    expect(squareToIndices('e4')).toEqual([4, 4]);

    expect(indicesToSquare(0, 0)).toBe('a8');
    expect(indicesToSquare(7, 4)).toBe('e1');
  });

  it('allows setting up pieces on an empty board', () => {
    // 1. Start with completely empty board
    let fen = EMPTY_FEN;
    expect(fen).toBe('8/8/8/8/8/8/8/8 w - - 0 1');

    // 2. Place White King on e1
    fen = updateFenBoard(fen, 'spare', 'e1', 'wK', true);
    expect(fen).toBe('8/8/8/8/8/8/8/4K3 w - - 0 1');
    expect(getPieceAtSquare(fen, 'e1')).toBe('wK');

    // 3. Place Black King on e8
    fen = updateFenBoard(fen, 'spare', 'e8', 'bK', true);
    expect(fen).toBe('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
    expect(getPieceAtSquare(fen, 'e8')).toBe('bK');

    // 4. Place White Pawn on d4
    fen = updateFenBoard(fen, 'spare', 'd4', 'wP', true);
    expect(fen).toBe('4k3/8/8/8/3P4/8/8/4K3 w - - 0 1');
    expect(getPieceAtSquare(fen, 'd4')).toBe('wP');
  });

  it('handles moving pieces across the board in free mode', () => {
    let fen = '4k3/8/8/8/3P4/8/8/4K3 w - - 0 1';

    // Move Pawn from d4 to d5
    fen = updateFenBoard(fen, 'd4', 'd5', null, true);
    expect(fen).toBe('4k3/8/8/3P4/8/8/8/4K3 w - - 0 1');
    expect(getPieceAtSquare(fen, 'd4')).toBeNull();
    expect(getPieceAtSquare(fen, 'd5')).toBe('wP');
  });

  it('handles react-chessboard piece object format', () => {
    let fen = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';

    // react-chessboard passes piece as { pieceType: 'wK', position: 'e1', isSparePiece: false }
    fen = updateFenBoard(fen, 'e1', 'f2', { pieceType: 'wK', position: 'e1' }, true);
    expect(fen).toBe('4k3/8/8/8/8/8/5K2/8 w - - 0 1');
    expect(getPieceAtSquare(fen, 'f2')).toBe('wK');
    expect(getPieceAtSquare(fen, 'e1')).toBeNull();
  });

  it('removes pieces when dragged offboard or erased', () => {
    let fen = '4k3/8/8/8/3P4/8/8/4K3 w - - 0 1';

    // Drag Pawn offboard
    fen = updateFenBoard(fen, 'd4', 'offboard', null, true);
    expect(fen).toBe('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
    expect(getPieceAtSquare(fen, 'd4')).toBeNull();
  });

  it('correctly toggles castling availability flags', () => {
    expect(toggleCastlingFlag('KQkq', 'K')).toBe('Qkq');
    expect(toggleCastlingFlag('Qkq', 'K')).toBe('KQkq');
    expect(toggleCastlingFlag('Q', 'Q')).toBe('-');
    expect(toggleCastlingFlag('-', 'k')).toBe('k');
  });

  it('correctly determines evaluability of position for engines', () => {
    expect(isPositionEvaluable(EMPTY_FEN).evaluable).toBe(false);
    expect(isPositionEvaluable('8/8/8/8/8/8/8/4K3 w - - 0 1').evaluable).toBe(false);
    expect(isPositionEvaluable('4k3/8/8/8/8/8/8/4K3 w - - 0 1').evaluable).toBe(true);
    expect(isPositionEvaluable(START_FEN).evaluable).toBe(true);
  });

  it('normalizes partial or malformed FEN inputs', () => {
    // Input without trailing parts defaults to standard game suffix with no castling
    const partial = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
    expect(normalizeFen(partial)).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1');
  });
});
