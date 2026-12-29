'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff, Lightbulb } from 'lucide-react';

export default function PuzzleMode({
  solution,
}: {
  solution: string[]; // Array of moves like ['e4', 'e5', 'Nf3']
}) {
  const [visibleMoves, setVisibleMoves] = useState(0);

  const showNext = () => {
    setVisibleMoves(prev => Math.min(prev + 1, solution.length));
  };

  const hideAll = () => {
    setVisibleMoves(0);
  };

  if (!solution || solution.length === 0) return null;

  return (
    <div className="bg-muted/40 p-4 rounded-lg space-y-3 border border-border/50">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm">Puzzle Solution</span>
        </div>
        <div className="flex gap-2">
             <Button size="icon" variant="ghost" className="h-6 w-6" onClick={hideAll} title="Hide All">
                <EyeOff className="w-3 h-3" />
             </Button>
        </div>
      </div>
      
      <div className="flex flex-wrap gap-2 text-sm font-mono">
        {solution.map((move, i) => (
          <span
            key={i}
            className={`px-2 py-1 rounded ${
              i < visibleMoves
                ? 'bg-primary/20 text-primary'
                : 'bg-muted text-muted-foreground blur-sm select-none'
            }`}
          >
            {i + 1}. {move}
          </span>
        ))}
      </div>

      <Button size="sm" onClick={showNext} disabled={visibleMoves >= solution.length} className="w-full mt-2">
        <Eye className="w-4 h-4 mr-2" />
        Reveal Next Move
      </Button>
    </div>
  );
}
