'use client';

import { useState } from 'react';
import { Chess } from 'chess.js';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Upload } from 'lucide-react';

export default function PgnLoader({ onLoad }: { onLoad: (fen: string) => void }) {
  const [pgn, setPgn] = useState('');
  const [error, setError] = useState('');

  const loadPgn = () => {
    try {
      const chess = new Chess();
      chess.loadPgn(pgn);
      const fen = chess.fen();
      onLoad(fen);
      setError('');
    } catch (_error) {
      setError('Invalid PGN format');
    }
  };

  return (
    <div className="space-y-2">
      <Textarea
        placeholder="Paste PGN here... e.g. 1. e4 e5 2. Nf3 Nc6"
        value={pgn}
        onChange={e => setPgn(e.target.value)}
        className="font-mono text-sm min-h-[100px]"
      />
      {error && <p className="text-red-500 text-xs">{error}</p>}
      <Button onClick={loadPgn} variant="secondary" size="sm" className="w-full">
        <Upload className="w-4 h-4 mr-2" />
        Load PGN
      </Button>
    </div>
  );
}
