'use client';

import React from 'react';
import { cn } from '@/utilities/ui';
import { Trash2, X, Check } from 'lucide-react';
import { playMoveSound, playCaptureSound } from '@/lib/chess/sound';
import { defaultPieces } from 'react-chessboard';

export interface PiecePaletteProps {
  onSelect: (piece: string | null) => void;
  selectedPiece?: string | null;
}

interface PieceDef {
  id: string;
  name: string;
  short: string;
  color: 'white' | 'black';
}

const WHITE_PIECES: PieceDef[] = [
  { id: 'wK', name: 'King', short: 'K', color: 'white' },
  { id: 'wQ', name: 'Queen', short: 'Q', color: 'white' },
  { id: 'wR', name: 'Rook', short: 'R', color: 'white' },
  { id: 'wB', name: 'Bishop', short: 'B', color: 'white' },
  { id: 'wN', name: 'Knight', short: 'N', color: 'white' },
  { id: 'wP', name: 'Pawn', short: 'P', color: 'white' },
];

const BLACK_PIECES: PieceDef[] = [
  { id: 'bK', name: 'King', short: 'K', color: 'black' },
  { id: 'bQ', name: 'Queen', short: 'Q', color: 'black' },
  { id: 'bR', name: 'Rook', short: 'R', color: 'black' },
  { id: 'bB', name: 'Bishop', short: 'B', color: 'black' },
  { id: 'bN', name: 'Knight', short: 'N', color: 'black' },
  { id: 'bP', name: 'Pawn', short: 'P', color: 'black' },
];

function PieceSvgIcon({ pieceId, color }: { pieceId: string; color: 'white' | 'black' }) {
  const PieceComponent = defaultPieces[pieceId];
  if (!PieceComponent) return null;

  return (
    <div
      className={cn(
        "w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center pointer-events-none select-none transition-transform",
        color === 'white'
          ? "drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.35)]"
          : "drop-shadow-[0_1.5px_2px_rgba(255,255,255,0.25)]"
      )}
    >
      <PieceComponent fill={color === 'white' ? '#ffffff' : '#18181b'} />
    </div>
  );
}

export default function PiecePalette({ onSelect, selectedPiece: externalSelected }: PiecePaletteProps) {
  const [internalSelected, setInternalSelected] = React.useState<string | null>(null);
  const selected = externalSelected !== undefined ? externalSelected : internalSelected;

  const handleSelect = (id: string) => {
    if (selected === id) {
      setInternalSelected(null);
      onSelect(null);
    } else {
      setInternalSelected(id);
      onSelect(id);
      if (id === 'trash') {
        playCaptureSound();
      } else {
        playMoveSound();
      }
    }
  };

  const getSelectedLabel = () => {
    if (!selected) return null;
    if (selected === 'trash') {
      return { name: 'Eraser Tool', detail: 'Click any piece on board to remove it' };
    }
    const all = [...WHITE_PIECES, ...BLACK_PIECES];
    const match = all.find((p) => p.id === selected);
    if (!match) return null;
    return {
      name: `${match.color === 'white' ? 'White' : 'Black'} ${match.name}`,
      detail: 'Click any board square to place this piece',
    };
  };

  const activeInfo = getSelectedLabel();

  return (
    <div className="w-full bg-card border border-border/80 rounded-2xl p-3.5 sm:p-4 shadow-sm space-y-3.5">
      {/* Header and Active Status */}
      <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-border/50">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Piece Placement Palette
          </span>
          <p className="text-[11px] sm:text-xs text-muted-foreground/80">
            Select a coin below, then tap any board square to place it.
          </p>
        </div>

        {selected && (
          <button
            type="button"
            onClick={() => handleSelect(selected)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted hover:bg-muted/80 text-foreground border border-border transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Clear Selection
          </button>
        )}
      </div>

      {/* Two Divided Decks: White & Black */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
        {/* WHITE PIECES DECK */}
        <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-amber-950 dark:text-amber-200">
              <span className="w-3 h-3 rounded-full bg-white border border-zinc-400 shadow-xs ring-1 ring-amber-300" />
              White Coins (Light)
            </span>
            <span className="text-[10px] font-mono text-amber-800/80 dark:text-amber-300/70 font-semibold px-2 py-0.5 rounded-md bg-amber-100/80 dark:bg-amber-900/40">
              White Color
            </span>
          </div>

          <div className="grid grid-cols-6 gap-1 sm:gap-1.5">
            {WHITE_PIECES.map((piece) => {
              const isSelected = selected === piece.id;
              return (
                <button
                  key={piece.id}
                  type="button"
                  onClick={() => handleSelect(piece.id)}
                  className={cn(
                    "relative min-h-[54px] sm:min-h-[58px] flex flex-col items-center justify-between p-1 rounded-lg transition-all duration-150 select-none cursor-pointer",
                    "bg-gradient-to-b from-white to-amber-50/90 dark:from-zinc-800 dark:to-zinc-850 border border-amber-200 dark:border-zinc-700 shadow-xs",
                    "hover:scale-105 hover:shadow-md hover:border-amber-400 active:scale-95",
                    isSelected && "ring-2 ring-primary border-primary bg-primary/10 shadow-md scale-105"
                  )}
                  title={`White ${piece.name} (${piece.id})`}
                >
                  <PieceSvgIcon pieceId={piece.id} color="white" />
                  <span className="text-[10px] font-bold font-mono text-zinc-700 dark:text-zinc-200 leading-none">
                    {piece.short}
                  </span>
                  {isSelected && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-[9px] shadow-xs">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* BLACK PIECES DECK */}
        <div className="p-3 rounded-xl bg-zinc-900/90 text-zinc-100 border border-zinc-700/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-zinc-100">
              <span className="w-3 h-3 rounded-full bg-zinc-950 border border-zinc-500 shadow-xs ring-1 ring-zinc-700" />
              Black Coins (Dark)
            </span>
            <span className="text-[10px] font-mono text-zinc-300 font-semibold px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700">
              Black Color
            </span>
          </div>

          <div className="grid grid-cols-6 gap-1 sm:gap-1.5">
            {BLACK_PIECES.map((piece) => {
              const isSelected = selected === piece.id;
              return (
                <button
                  key={piece.id}
                  type="button"
                  onClick={() => handleSelect(piece.id)}
                  className={cn(
                    "relative min-h-[54px] sm:min-h-[58px] flex flex-col items-center justify-between p-1 rounded-lg transition-all duration-150 select-none cursor-pointer",
                    "bg-gradient-to-b from-zinc-850 to-zinc-950 dark:from-zinc-900 dark:to-black border border-zinc-700 shadow-xs",
                    "hover:scale-105 hover:shadow-md hover:border-zinc-500 active:scale-95",
                    isSelected && "ring-2 ring-primary border-primary bg-primary/25 shadow-md scale-105"
                  )}
                  title={`Black ${piece.name} (${piece.id})`}
                >
                  <PieceSvgIcon pieceId={piece.id} color="black" />
                  <span className="text-[10px] font-bold font-mono text-zinc-300 leading-none">
                    {piece.short}
                  </span>
                  {isSelected && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-[9px] shadow-xs">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Action Footer: Eraser Tool & Active Feedback Banner */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSelect('trash')}
            className={cn(
              "inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border cursor-pointer w-full sm:w-auto",
              selected === 'trash'
                ? "bg-red-500 text-white border-red-600 ring-2 ring-red-400/50 shadow-sm"
                : "bg-muted/70 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 border-border"
            )}
            title="Click piece on board to remove it"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Eraser (Remove Coin)</span>
          </button>
        </div>

        {activeInfo ? (
          <div className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg sm:rounded-full bg-primary/10 border border-primary/20 text-xs text-primary font-medium text-center">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse shrink-0" />
            <span><b>{activeInfo.name}:</b> {activeInfo.detail}</span>
          </div>
        ) : (
          <span className="text-[11px] text-muted-foreground/70 text-center sm:text-right">
            Tip: Right-click any coin on the board to quickly remove it.
          </span>
        )}
      </div>
    </div>
  );
}
