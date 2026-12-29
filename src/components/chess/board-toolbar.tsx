'use client';

import { Button } from '@/components/ui/button';
import { START_FEN, EMPTY_FEN } from '@/lib/chess/fen-utils';
import { Undo, Redo, Trash2, RotateCcw } from 'lucide-react';
import { BoardThemeSelector } from '@/components/chess/board-theme-selector';
import { BoardThemeKey } from '@/lib/chess/board-themes';

interface BoardToolbarProps {
  fen: string;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onReset?: (fen: string) => void;
  boardTheme?: BoardThemeKey;
  onThemeChange?: (theme: BoardThemeKey) => void;
}

export default function BoardToolbar({
  undo,
  redo,
  canUndo,
  canRedo,
  boardTheme,
  onThemeChange,
}: BoardToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 mb-4 p-2 sm:p-2.5 bg-card/80 backdrop-blur-md border border-border/70 rounded-xl">
      <div className="flex items-center gap-2 flex-wrap">
        {/* History Controls */}
        <div className="flex items-center gap-1.5 flex-1 sm:flex-none">
          <Button
            variant="outline"
            size="sm"
            onClick={undo}
            disabled={!canUndo}
            title="Undo move (Ctrl+Z)"
            className="h-8 gap-1.5 text-xs font-semibold flex-1 sm:flex-none justify-center cursor-pointer"
          >
            <Undo className="w-3.5 h-3.5 shrink-0" />
            <span>Undo</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={redo}
            disabled={!canRedo}
            title="Redo move (Ctrl+Y)"
            className="h-8 gap-1.5 text-xs font-semibold flex-1 sm:flex-none justify-center cursor-pointer"
          >
            <Redo className="w-3.5 h-3.5 shrink-0" />
            <span>Redo</span>
          </Button>
        </div>
      </div>

      {/* Board Theme Selector */}
      {boardTheme && onThemeChange && (
        <div className="w-full sm:w-auto">
          <BoardThemeSelector
            currentTheme={boardTheme}
            onThemeChange={onThemeChange}
            compact
            className="w-full sm:w-auto justify-end"
          />
        </div>
      )}
    </div>
  );
}
