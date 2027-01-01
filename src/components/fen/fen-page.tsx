"use client"

import { useState, useMemo } from 'react';
import {
  START_FEN,
  EMPTY_FEN,
  updateFenBoard,
  getPieceAtSquare,
  isPositionEvaluable,
} from '@/lib/chess/fen-utils';
import { useFenHistory } from '@/lib/chess/history';
import { getSavedBoardTheme, BoardThemeKey } from '@/lib/chess/board-themes';
import { playMoveSound, playCaptureSound } from '@/lib/chess/sound';
import { Button } from '@/components/ui/button';
import { RotateCw, Eraser, PlayCircle, Copy, Check, Info } from 'lucide-react';

import ChessBoard from '@/components/chess/chess-board';
import PiecePalette from '@/components/chess/piece-palette';
import BoardToolbar from '@/components/chess/board-toolbar';
import EvalBar from '@/components/analysis/eval-bar';

import FenEditor from '@/components/fen/fen-editor';
import FenControls from '@/components/fen/fen-controls';

import StockfishPanel from '@/components/analysis/stockfish-panel';
import AiFenExplainer from '@/components/analysis/ai-fen-explainer';
import LichessLinks from '@/components/analysis/lichess-links';

import PgnLoader from '@/components/import-export/pgn-loader';
import PuzzleMode from '@/components/puzzle/puzzle-mode';

export default function FenConverterPage() {
  const { fen, setFen, undo, redo, canUndo, canRedo } =
    useFenHistory(START_FEN);

  const [freeMode, setFreeMode] = useState(true);
  const [selectedPiece, setSelectedPiece] = useState<string | null>(null);
  const [selectedBoardSquare, setSelectedBoardSquare] = useState<string | null>(null);
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [boardTheme, setBoardTheme] = useState<BoardThemeKey>(() => getSavedBoardTheme());
  const [evalScore, setEvalScore] = useState<string>('0.00');

  const [copiedFen, setCopiedFen] = useState(false);

  // Check evaluability of current position
  const evalStatus = isPositionEvaluable(fen);

  const handlePaletteSelect = (pieceId: string | null) => {
    setSelectedPiece(pieceId);
    if (pieceId) {
      setSelectedBoardSquare(null);
    }
  };

  const handlePieceDrop = ({
    sourceSquare,
    targetSquare,
    piece,
  }: {
    sourceSquare: string;
    targetSquare: string | null;
    piece: any;
  }) => {
    const validTarget = targetSquare || 'offboard';
    const newFen = updateFenBoard(fen, sourceSquare, validTarget, piece, freeMode);

    if (newFen !== fen) {
      setFen(newFen);
      setSelectedBoardSquare(null);
      if (validTarget === 'offboard') {
        playCaptureSound();
      } else {
        playMoveSound();
      }
      return true;
    }
    return false;
  };

  const handleSquareClick = (square: string) => {
    // Mode 1: Placing pieces from the piece palette
    if (selectedPiece && freeMode) {
      if (selectedPiece === 'trash') {
        const newFen = updateFenBoard(fen, square, 'offboard', 'wP', true);
        if (newFen !== fen) {
          setFen(newFen);
          playCaptureSound();
        }
      } else {
        const newFen = updateFenBoard(fen, 'spare', square, selectedPiece, true);
        if (newFen !== fen) {
          setFen(newFen);
          playMoveSound();
        }
      }
      return;
    }

    // Mode 2: Click-to-move / repositioning when no palette piece is selected
    if (selectedBoardSquare) {
      if (selectedBoardSquare === square) {
        // Deselect current square
        setSelectedBoardSquare(null);
        return;
      }

      const pieceAtSrc = getPieceAtSquare(fen, selectedBoardSquare);
      const pieceAtTgt = getPieceAtSquare(fen, square);

      // If clicking another piece of the same color, switch selection
      if (pieceAtTgt && pieceAtSrc && pieceAtTgt[0] === pieceAtSrc[0]) {
        setSelectedBoardSquare(square);
        return;
      }

      // Move piece from selectedBoardSquare to square
      const newFen = updateFenBoard(fen, selectedBoardSquare, square, pieceAtSrc, freeMode);
      if (newFen !== fen) {
        setFen(newFen);
        if (pieceAtTgt) {
          playCaptureSound();
        } else {
          playMoveSound();
        }
      }
      setSelectedBoardSquare(null);
      return;
    }

    // Mode 3: Nothing selected yet: click a piece on the board to select it for moving
    const piece = getPieceAtSquare(fen, square);
    if (piece) {
      setSelectedBoardSquare(square);
    }
  };

  const handleSquareRightClick = (square: string) => {
    if (freeMode) {
      const newFen = updateFenBoard(fen, square, 'offboard', 'wP', true);
      if (newFen !== fen) {
        setFen(newFen);
        setSelectedBoardSquare(null);
        playCaptureSound();
      }
    }
  };

  const handleCopyFen = () => {
    navigator.clipboard.writeText(fen);
    setCopiedFen(true);
    setTimeout(() => setCopiedFen(false), 2000);
  };

  // Highlighting for selected square during click-to-move
  const customSquareStyles = useMemo(() => {
    if (!selectedBoardSquare) return undefined;
    return {
      [selectedBoardSquare]: {
        backgroundColor: 'rgba(234, 179, 8, 0.45)',
        boxShadow: 'inset 0 0 0 3px rgba(234, 179, 8, 0.95)',
        borderRadius: '4px',
      },
    };
  }, [selectedBoardSquare]);

  return (
    <main className="min-h-screen bg-background text-foreground pt-20 sm:pt-24 md:pt-28 pb-16 px-3 sm:px-4 md:px-6 space-y-5 sm:space-y-6 container mx-auto">
      {/* Title & Description */}
      <div className="flex flex-col gap-1.5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold w-fit">
          <span>Position Setup & Tactical Analysis</span>
        </div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight">
          Board Editor & Position Analysis
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Setup custom chess positions from scratch, analyze lines with Stockfish 17, and seamlessly copy FEN from position or load FEN to board.
        </p>
      </div>

      {/* Board History & Theme Toolbar */}
      <BoardToolbar
        fen={fen}
        undo={undo}
        redo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
        boardTheme={boardTheme}
        onThemeChange={setBoardTheme}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* BOARD SECTION */}
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-card rounded-2xl p-3 sm:p-4 border shadow-sm space-y-3.5">
            <div className="flex gap-2 sm:gap-3 items-stretch w-full justify-center">
              {/* White/Black Win-Rate & Stockfish Evaluation Ratio Bar */}
              <EvalBar
                score={evalStatus.evaluable ? evalScore : '–'}
                orientation={orientation}
                className="w-5 sm:w-6 shrink-0 rounded-xl"
              />
              <div className="flex-1 min-w-0 max-w-[560px]">
                <ChessBoard
                  position={fen}
                  arePiecesDraggable={true}
                  onPieceDrop={handlePieceDrop}
                  onSquareClick={handleSquareClick}
                  onSquareRightClick={handleSquareRightClick}
                  customSquareStyles={customSquareStyles}
                  boardOrientation={orientation}
                  boardTheme={boardTheme}
                />
              </div>
            </div>

            {/* Position Status Info Banner */}
            {!evalStatus.evaluable ? (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300">
                <Info className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span><b>Setup in progress:</b> {evalStatus.reason}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>Complete position ready for Stockfish analysis and exports.</span>
              </div>
            )}

            {/* Quick Action Tools Bar - Responsive Grid */}
            <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-2 pt-2 border-t border-border/60">
              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 col-span-2 sm:col-span-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFen(START_FEN);
                    setSelectedBoardSquare(null);
                    playMoveSound();
                  }}
                  className="h-8 text-xs font-semibold gap-1.5 justify-center cursor-pointer"
                  title="Reset to Starting Chess Position"
                >
                  <PlayCircle className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>Initial Board</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFen(EMPTY_FEN);
                    setSelectedBoardSquare(null);
                    playCaptureSound();
                  }}
                  className="h-8 text-xs font-semibold gap-1.5 text-destructive hover:text-destructive justify-center cursor-pointer"
                  title="Clear all pieces from board"
                >
                  <Eraser className="w-3.5 h-3.5 shrink-0" />
                  <span>Clear Board</span>
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 col-span-2 sm:col-span-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
                  className="h-8 text-xs font-semibold gap-1.5 justify-center cursor-pointer"
                  title="Flip Board Orientation"
                >
                  <RotateCw className="w-3.5 h-3.5 shrink-0" />
                  <span>Flip ({orientation === 'white' ? 'White' : 'Black'})</span>
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyFen}
                  className="h-8 text-xs font-semibold gap-1.5 justify-center cursor-pointer"
                  title="Copy current FEN string"
                >
                  {copiedFen ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{copiedFen ? 'Copied FEN!' : 'Copy FEN'}</span>
                </Button>
              </div>
            </div>
          </div>

          {/* PIECE PALETTE */}
          <PiecePalette
            onSelect={handlePaletteSelect}
            selectedPiece={selectedPiece}
          />
        </section>

        {/* TOOLS & CONTROLS SECTION */}
        <section className="lg:col-span-5 space-y-5 sm:space-y-6">
          <div className="space-y-4">
            <div className="bg-card text-card-foreground p-4 sm:p-5 rounded-xl border shadow-sm">
              <FenEditor fen={fen} onApply={setFen} freeMode={freeMode} />
            </div>

            <FenControls
              fen={fen}
              onChange={setFen}
              freeMode={freeMode}
              setFreeMode={setFreeMode}
              orientation={orientation}
              onFlip={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4">
            <StockfishPanel fen={fen} onEvalUpdate={(score) => setEvalScore(score)} />
            <div id="ai-analyzer" className="scroll-mt-28">
              <AiFenExplainer fen={fen} orientation={orientation} />
            </div>
            <div className="border p-4 rounded-xl bg-card shadow-sm space-y-2">
              <h3 className="font-semibold text-sm">Import PGN</h3>
              <PgnLoader onLoad={setFen} />
            </div>
            <LichessLinks fen={fen} />
            <PuzzleMode fen={fen} />
          </div>
        </section>
      </div>
    </main>
  );
}
