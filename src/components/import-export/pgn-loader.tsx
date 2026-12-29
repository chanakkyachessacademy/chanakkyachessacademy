'use client';

import { Chess } from 'chess.js';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export default function PgnLoader({ onLoad }: { onLoad: (fen: string) => void }) {
  const [pgn, setPgn] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleLoad = () => {
    try {
      const c = new Chess();
      c.loadPgn(pgn);
      onLoad(c.fen());
      setError(null);
    } catch (_error) {
      setError("Invalid PGN");
    }
  };

  return (
    <div className="space-y-2">
      <Textarea
        aria-label="Game notation (PGN)"
        className="w-full border p-2 font-mono text-sm"
        placeholder="Paste PGN here..."
        value={pgn}
        onChange={e => setPgn(e.target.value)}
      />
      {error && <div role="alert" className="text-red-500 text-xs">{error}</div>}
      <Button
        onClick={handleLoad}
        variant="secondary"
        className="w-full"
      >
        Load PGN
      </Button>
    </div>
  );
}
