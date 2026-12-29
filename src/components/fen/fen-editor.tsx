'use client';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useState, useEffect } from 'react';
import { normalizeFen, validateFen } from '@/lib/chess/fen-utils';
import { ArrowDownToLine } from 'lucide-react';

interface FenEditorProps {
  fen: string;
  onApply: (fen: string) => void;
  freeMode: boolean;
}

export default function FenEditor({ fen, onApply, freeMode }: FenEditorProps) {
  const [localFen, setLocalFen] = useState(fen);
  const [error, setError] = useState('');

  useEffect(() => {
    setLocalFen(fen);
  }, [fen]);

  const handleApply = () => {
    const input = localFen.trim();
    const [placement, turn = 'w', castling = '-', enPassant = '-', halfmove = '0', fullmove = '1', ...extra] = input.split(/\s+/);
    const ranks = placement.split('/');
    const validRank = (rank: string) => /^[1-8pnbrqkPNBRQK]+$/.test(rank) &&
      Array.from(rank).reduce((size, piece) => size + (Number(piece) || 1), 0) === 8;
    if (
      ranks.length > 8 || !ranks.every(validRank) || extra.length ||
      !/^[wb]$/.test(turn) || !/^(?:-|K?Q?k?q?)$/.test(castling) ||
      !/^(?:-|[a-h][36])$/.test(enPassant) || !/^\d+$/.test(halfmove) || !/^[1-9]\d*$/.test(fullmove)
    ) {
      setError('Enter a valid FEN. Each rank must describe eight squares.');
      return;
    }
    const normalized = normalizeFen(input);
    if (!freeMode && !validateFen(normalized)) {
      setError('Enter a legal chess position or switch to Free Editor.');
      return;
    }
    setError('');
    setLocalFen(normalized);
    onApply(normalized);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleApply();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor="fen-input" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          FEN Notation String
        </Label>
        <span className="text-[11px] text-muted-foreground">
          Press Enter or Load
        </span>
      </div>
      <div className="flex gap-2">
        <Input
          id="fen-input"
          value={localFen}
          onChange={(e) => {
            setLocalFen(e.target.value);
            setError('');
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'fen-input-error' : undefined}
          onKeyDown={handleKeyDown}
          className="font-mono text-xs sm:text-sm h-9 bg-muted/40 flex-1 min-w-0"
          placeholder="Paste or type FEN string here..."
        />
        <Button onClick={handleApply} size="sm" className="h-9 px-4 font-semibold gap-1.5 shrink-0 cursor-pointer">
          <ArrowDownToLine className="w-3.5 h-3.5" />
          Load
        </Button>
      </div>
      {error && <p id="fen-input-error" role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
