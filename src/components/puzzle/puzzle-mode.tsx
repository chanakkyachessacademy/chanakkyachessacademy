'use client';

import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { HelpCircle, ChevronRight, RotateCcw } from 'lucide-react';

export default function PuzzleMode({
  fen: _fen,
  solution = ['Qh7#'],
}: {
  fen: string;
  solution?: string[];
}) {
  const [i, setI] = useState(0);

  return (
    <div className="border border-border/80 p-3.5 rounded-xl text-xs bg-card shadow-xs space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <HelpCircle className="w-3.5 h-3.5 text-primary shrink-0" />
          Tactical Solver
        </span>
        <span className="text-[10px] font-mono font-medium text-muted-foreground">
          Step {Math.min(i + 1, solution.length)} of {solution.length}
        </span>
      </div>

      <div className="flex items-center justify-between p-2 rounded-lg bg-muted/40 border border-border/60">
        <span className="text-muted-foreground">Key Move:</span>
        <span className="font-mono font-bold text-foreground">
          {solution[i] || 'Puzzle Solved'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          onClick={() => setI(Math.min(i + 1, solution.length - 1))}
          size="sm"
          disabled={i >= solution.length - 1}
          className="h-7 text-xs font-semibold gap-1 justify-center cursor-pointer"
        >
          <span>Next Move</span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        </Button>
        <Button
          onClick={() => setI(0)}
          variant="outline"
          size="sm"
          disabled={i === 0}
          className="h-7 text-xs font-semibold gap-1 justify-center cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>Restart</span>
        </Button>
      </div>
    </div>
  );
}
