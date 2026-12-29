'use client';

import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shield } from 'lucide-react';
import {
  parseFen,
  buildFen,
  toggleCastlingFlag,
} from '@/lib/chess/fen-utils';

interface FenControlsProps {
  fen: string;
  onChange: (fen: string) => void;
  freeMode: boolean;
  setFreeMode: (mode: boolean) => void;
  orientation?: 'white' | 'black';
  onFlip?: () => void;
}

export default function FenControls({
  fen,
  onChange,
  freeMode,
  setFreeMode,
}: FenControlsProps) {
  const parsed = parseFen(fen);
  const currentTurn = parsed.activeColor === 'w' ? 'White' : 'Black';
  const castling = parsed.castling;

  const toggleSideToMove = () => {
    try {
      const updated = { ...parsed, activeColor: parsed.activeColor === 'w' ? 'b' : 'w' };
      onChange(buildFen(updated));
    } catch (e) {
      console.error('Failed to toggle side to move', e);
    }
  };

  const handleCastlingToggle = (flag: 'K' | 'Q' | 'k' | 'q') => {
    try {
      const newCastling = toggleCastlingFlag(castling, flag);
      const updated = { ...parsed, castling: newCastling };
      onChange(buildFen(updated));
    } catch (e) {
      console.error('Failed to toggle castling flag', e);
    }
  };

  const hasCastling = (flag: 'K' | 'Q' | 'k' | 'q') => castling.includes(flag);

  return (
    <div className="border border-border/80 p-3.5 sm:p-4 rounded-xl bg-card space-y-3.5 shadow-xs">
      {/* Top Row: Mode & Turn Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="flex items-center justify-between sm:justify-start space-x-2.5">
          <Switch
            id="free-mode"
            checked={freeMode}
            onCheckedChange={setFreeMode}
          />
          <Label htmlFor="free-mode" className="text-xs sm:text-sm font-semibold cursor-pointer">
            {freeMode ? 'Free Edit Mode' : 'Strict Play Mode'}
          </Label>
        </div>

        <Button
          variant={parsed.activeColor === 'w' ? 'default' : 'secondary'}
          size="sm"
          onClick={toggleSideToMove}
          className="h-8 px-3 text-xs font-semibold gap-1.5 justify-center cursor-pointer"
          title="Toggle side to move (White / Black)"
        >
          <span
            className={`w-2.5 h-2.5 rounded-full border shrink-0 ${
              parsed.activeColor === 'w' ? 'bg-white border-zinc-400' : 'bg-black border-zinc-600'
            }`}
          />
          <span>Side to Move: <b>{currentTurn}</b></span>
        </Button>
      </div>

      {/* Castling Availability Controls */}
      <div className="space-y-2 pt-2 border-t border-border/60">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-primary shrink-0" />
            Castling Rights
          </span>
          <Badge variant="outline" className="text-[10px] font-mono">
            FEN: {castling}
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* White Castling */}
          <div className="p-2.5 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 space-y-1.5">
            <span className="text-[11px] font-semibold text-amber-950 dark:text-amber-200 block">
              White Castling
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={hasCastling('K') ? 'default' : 'outline'}
                onClick={() => handleCastlingToggle('K')}
                className="h-8 text-xs font-mono font-bold justify-center cursor-pointer"
                title="White Kingside Castling (O-O)"
              >
                O-O (K)
              </Button>
              <Button
                type="button"
                size="sm"
                variant={hasCastling('Q') ? 'default' : 'outline'}
                onClick={() => handleCastlingToggle('Q')}
                className="h-8 text-xs font-mono font-bold justify-center cursor-pointer"
                title="White Queenside Castling (O-O-O)"
              >
                O-O-O (Q)
              </Button>
            </div>
          </div>

          {/* Black Castling */}
          <div className="p-2.5 rounded-lg bg-zinc-900/90 text-zinc-100 border border-zinc-700/80 space-y-1.5">
            <span className="text-[11px] font-semibold text-zinc-200 block">
              Black Castling
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={hasCastling('k') ? 'default' : 'outline'}
                onClick={() => handleCastlingToggle('k')}
                className="h-8 text-xs font-mono font-bold justify-center cursor-pointer"
                title="Black Kingside Castling (o-o)"
              >
                O-O (k)
              </Button>
              <Button
                type="button"
                size="sm"
                variant={hasCastling('q') ? 'default' : 'outline'}
                onClick={() => handleCastlingToggle('q')}
                className="h-8 text-xs font-mono font-bold justify-center cursor-pointer"
                title="Black Queenside Castling (o-o-o)"
              >
                O-O-O (q)
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
