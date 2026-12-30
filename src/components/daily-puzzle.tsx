'use client';

import { useAIAvailability } from './ai/availability'
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { MarkdownMessage } from '@/components/ai/markdown-message';
import {
    Trophy,
    Lightbulb,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    RotateCcw,
    HelpCircle,
    Sparkles,
    Flame,
    Zap,
    MousePointerClick,
    Bot,
    Loader2,
    Play,
    Pause,
    SkipBack,
    SkipForward,
    Eye,
    EyeOff
} from 'lucide-react';
import { PromotionChoice } from '@/components/chess/promotion-choice';
import { Chess } from 'chess.js';
import type { PieceHandlerArgs } from 'react-chessboard';
import { ChessBoard } from '@/components/chess-board';
import { cachePuzzleLocally, recordLocalPuzzleAttempt, getLocalPuzzleStats, LocalPuzzleStats } from '@/lib/db';
import { playMoveSound, playCaptureSound, playCheckSound, playSuccessSound, playFailSound } from '@/lib/chess/sound';
import { SoundToggle } from '@/components/sound-toggle';
import { MaterialGraveyard } from '@/components/chess/material-graveyard';
import { BoardThemeSelector } from '@/components/chess/board-theme-selector';
import { getSavedBoardTheme, BoardThemeKey, DEFAULT_BOARD_THEME } from '@/lib/chess/board-themes';
import { cn } from '@/utilities/ui';
import { puzzleSolutionMoves } from '@/lib/chess/puzzle-solution';
import { savePuzzleSolve } from '@/app/(frontend)/puzzles/save-solve';

export interface DailyPuzzleType {
    id: string;
    puzzleDate?: string;
    fen: string;
    whoToMove: 'white' | 'black';
    title: string;
    difficulty?: string;
    theme?: string;
    solutionPgn: string;
    solutionExplanation?: string;
}

interface DailyPuzzleProps {
    puzzle: DailyPuzzleType | null;
    showHeader?: boolean;
}

export function DailyPuzzle({ puzzle, showHeader = true }: DailyPuzzleProps) {
    const { puzzleHints } = useAIAvailability()
    const [promotion, setPromotion] = useState('q');
    const [game, setGame] = useState(new Chess());
    const [solutionMoves, setSolutionMoves] = useState<string[]>([]);
    const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
    const [status, setStatus] = useState<'pending' | 'correct' | 'incorrect' | 'completed'>('pending');
    const [showAnswer, setShowAnswer] = useState(false);
    const [message, setMessage] = useState('');
    const [solveSaveFailed, setSolveSaveFailed] = useState(false);
    const [displayMoveIndex, setDisplayMoveIndex] = useState(0);
    const [isPlayingSolution, setIsPlayingSolution] = useState(false);
    const [hintsUsed, setHintsUsed] = useState(0);
    const [showHint, setShowHint] = useState(false);
    const [aiClue, setAiClue] = useState<string | null>(null);
    const [loadingAiClue, setLoadingAiClue] = useState(false);
    const [boardTheme, setBoardTheme] = useState<BoardThemeKey>(DEFAULT_BOARD_THEME);
    const [puzzleStats, setPuzzleStats] = useState<LocalPuzzleStats>({ id: 'stats', streak: 0, totalSolved: 0, lastSolvedDate: '' });

    // Smooth piece movement and selection states
    const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
    const [legalMoves, setLegalMoves] = useState<string[]>([]);
    const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
    const [isWaitingOpponent, setIsWaitingOpponent] = useState(false);
    const [incorrectSquare, setIncorrectSquare] = useState<string | null>(null);

    // Load saved board theme and local Dexie streak and stats on mount
    useEffect(() => {
        setBoardTheme(getSavedBoardTheme());
        getLocalPuzzleStats().then(setPuzzleStats).catch(() => { });
    }, []);

    // Initialize puzzle
    useEffect(() => {
        if (puzzle?.fen) {
            cachePuzzleLocally(puzzle).catch(() => { });
            const newGame = new Chess(puzzle.fen);
            setGame(newGame);

            setSolutionMoves(puzzleSolutionMoves(puzzle.solutionPgn));

            setCurrentMoveIndex(0);
            setDisplayMoveIndex(0);
            setStatus('pending');
            setMessage('');
            setSolveSaveFailed(false);
            setShowAnswer(false);
            setIsPlayingSolution(false);
            setHintsUsed(0);
            setShowHint(false);
            setAiClue(null);
            setLoadingAiClue(false);
            setSelectedSquare(null);
            setLegalMoves([]);
            setLastMove(null);
            setIncorrectSquare(null);
            setIsWaitingOpponent(false);
        }
    }, [puzzle]);

    async function syncSolve(moves = solutionMoves) {
        if (!puzzle?.id || !/^(?:[\da-f]{24}|starter-\d+)$/i.test(puzzle.id)) return;
        setSolveSaveFailed(false);
        try {
            setSolveSaveFailed(!await savePuzzleSolve(puzzle.id, moves));
        } catch {
            setSolveSaveFailed(true);
        }
    }

    function completePuzzle(moves = solutionMoves) {
        setStatus('completed');
        setMessage('Puzzle Solved! Tactical Mastery! 🏆');
        playSuccessSound();
        setDisplayMoveIndex(solutionMoves.length);
        if (puzzle?.id) recordLocalPuzzleAttempt(puzzle.id, true).then(setPuzzleStats).catch(() => {});
        void syncSolve(moves);
    }

    // Go to specific move in solution step-through
    const goToMove = useCallback((targetIndex: number) => {
        if (!puzzle?.fen) return;
        const boundedIndex = Math.max(0, Math.min(targetIndex, solutionMoves.length));
        const tempGame = new Chess(puzzle.fen);
        let lastFromTo: { from: string; to: string } | null = null;

        for (let i = 0; i < boundedIndex; i++) {
            try {
                const res = tempGame.move(solutionMoves[i]);
                if (res && i === boundedIndex - 1) {
                    lastFromTo = { from: res.from, to: res.to };
                    if (res.captured) playCaptureSound();
                    else if (tempGame.inCheck()) playCheckSound();
                    else playMoveSound();
                }
            } catch (err) {
                break;
            }
        }

        setGame(tempGame);
        setDisplayMoveIndex(boundedIndex);
        setLastMove(lastFromTo);
        setSelectedSquare(null);
        setLegalMoves([]);
        setIncorrectSquare(null);
    }, [puzzle?.fen, solutionMoves]);

    // Auto-play through solution
    useEffect(() => {
        if (!isPlayingSolution) return;
        if (displayMoveIndex >= solutionMoves.length) {
            setIsPlayingSolution(false);
            return;
        }

        const timer = setTimeout(() => {
            goToMove(displayMoveIndex + 1);
        }, 950);

        return () => clearTimeout(timer);
    }, [isPlayingSolution, displayMoveIndex, solutionMoves.length, goToMove]);

    // Keyboard navigation (Arrow keys & R for Reset)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (['input', 'textarea'].includes((e.target as HTMLElement)?.tagName?.toLowerCase())) return;

            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setIsPlayingSolution(false);
                goToMove(displayMoveIndex - 1);
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                setIsPlayingSolution(false);
                goToMove(displayMoveIndex + 1);
            } else if (e.key === 'r' || e.key === 'R') {
                e.preventDefault();
                handleReset();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [displayMoveIndex, solutionMoves, goToMove]);

    // Compute interactive square highlight styles (selection, legal dots, captures, last move, check)
    const squareStyles = useMemo(() => {
        const styles: Record<string, React.CSSProperties> = {};

        // 1. Highlight last move (from & to)
        if (lastMove) {
            styles[lastMove.from] = {
                backgroundColor: 'rgba(250, 204, 21, 0.35)',
            };
            styles[lastMove.to] = {
                backgroundColor: 'rgba(250, 204, 21, 0.45)',
            };
        }

        // 2. Highlight King when in check
        if (game.inCheck()) {
            const board = game.board();
            const turn = game.turn();
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    const p = board[r][c];
                    if (p && p.type === 'k' && p.color === turn) {
                        const sq = `${'abcdefgh'[c]}${8 - r}`;
                        styles[sq] = {
                            background: 'radial-gradient(circle at center, rgba(239, 68, 68, 0.85) 0%, rgba(239, 68, 68, 0.3) 55%, transparent 70%)',
                            borderRadius: '50%',
                        };
                        break;
                    }
                }
            }
        }

        // 3. Highlight currently selected square
        if (selectedSquare) {
            styles[selectedSquare] = {
                backgroundColor: 'hsl(var(--primary) / 0.45)',
                boxShadow: 'inset 0 0 0 3px hsl(var(--primary) / 0.9)',
            };
        }

        // 4. Highlight legal destination moves (dots for empty squares, ring for captures)
        for (const targetSq of legalMoves) {
            const pieceAtTarget = game.get(targetSq as any);
            if (pieceAtTarget) {
                styles[targetSq] = {
                    boxShadow: 'inset 0 0 0 3px rgba(239, 68, 68, 0.85)',
                    borderRadius: '50%',
                    cursor: 'pointer',
                };
            } else {
                styles[targetSq] = {
                    background: 'radial-gradient(circle, hsl(var(--primary) / 0.7) 24%, transparent 25%)',
                    cursor: 'pointer',
                };
            }
        }

        // 5. Flash incorrect move in red
        if (incorrectSquare) {
            styles[incorrectSquare] = {
                backgroundColor: 'rgba(239, 68, 68, 0.6)',
                boxShadow: 'inset 0 0 0 3px rgba(220, 38, 38, 0.9)',
            };
        }

        return styles;
    }, [game, selectedSquare, legalMoves, lastMove, incorrectSquare]);

    // Only allow dragging player's pieces when it's their turn
    const canDragPiece = useCallback(({ piece }: PieceHandlerArgs) => {
        if (!puzzle) return false;
        if (status === 'completed' || showAnswer || isWaitingOpponent) return false;
        const playerColorChar = puzzle.whoToMove === 'white' ? 'w' : 'b';
        return piece.pieceType.startsWith(playerColorChar) && game.turn() === playerColorChar;
    }, [puzzle, status, showAnswer, isWaitingOpponent, game]);

    // Unified move execution for both Drag-and-Drop and Click-to-Move
    function executeMove(sourceSquare: string, targetSquare: string): boolean {
        if (status === 'completed' || showAnswer || isWaitingOpponent) return false;

        const tempGame = new Chess(game.fen());
        let move;
        try {
            move = tempGame.move({
                from: sourceSquare,
                to: targetSquare,
                promotion,
            });
        } catch (_error) {
            return false;
        }

        if (!move) return false;

        const expectedMoveSan = solutionMoves[currentMoveIndex];

        const alternative = solutionMoves.length === 1 && expectedMoveSan?.endsWith('#') && tempGame.isCheckmate();
        if (move.san === expectedMoveSan || alternative) {
            const nextGame = new Chess(game.fen());
            const moveRes = nextGame.move({ from: sourceSquare, to: targetSquare, promotion });
            setGame(nextGame);
            setLastMove({ from: sourceSquare, to: targetSquare });

            if (moveRes?.captured) {
                playCaptureSound();
            } else if (nextGame.inCheck()) {
                playCheckSound();
            } else {
                playMoveSound();
            }

            const nextIndex = currentMoveIndex + 1;
            setCurrentMoveIndex(nextIndex);
            setStatus('correct');
            setMessage('Correct move! Keep going...');

            // Check if puzzle completed
            if (nextIndex >= solutionMoves.length) {
                if (alternative) setSolutionMoves([move.san]);
                completePuzzle(alternative ? [move.san] : solutionMoves);
                return true;
            }

            // Opponent's Turn (Auto-move after slight delay)
            setIsWaitingOpponent(true);
            setTimeout(() => {
                const opponentMoveSan = solutionMoves[nextIndex];
                if (opponentMoveSan) {
                    const oppGame = new Chess(nextGame.fen());
                    const oppRes = oppGame.move(opponentMoveSan);
                    if (oppRes) {
                        setGame(oppGame);
                        setLastMove({ from: oppRes.from, to: oppRes.to });
                        if (oppRes.captured) {
                            playCaptureSound();
                        } else if (oppGame.inCheck()) {
                            playCheckSound();
                        } else {
                            playMoveSound();
                        }
                    }
                    setCurrentMoveIndex(nextIndex + 1);

                    if (nextIndex + 1 >= solutionMoves.length) {
                        completePuzzle();
                    }
                }
                setIsWaitingOpponent(false);
            }, 450);

            return true;
        } else {
            playFailSound();
            setStatus('incorrect');
            setMessage('Incorrect move. Try another tactical path.');
            setIncorrectSquare(targetSquare);
            setTimeout(() => setIncorrectSquare(null), 800);
            return false;
        }
    }

    // Click-to-Move handler: select piece -> show dots -> click destination to move
    function handleSquareClick(square: string) {
        if (!puzzle) return;
        if (status === 'completed' || showAnswer || isWaitingOpponent) return;

        const playerColorChar = puzzle.whoToMove === 'white' ? 'w' : 'b';

        if (selectedSquare) {
            if (selectedSquare === square) {
                setSelectedSquare(null);
                setLegalMoves([]);
                return;
            }

            if (legalMoves.includes(square)) {
                executeMove(selectedSquare, square);
                setSelectedSquare(null);
                setLegalMoves([]);
                return;
            }

            const clickedPiece = game.get(square as any);
            if (clickedPiece && clickedPiece.color === playerColorChar && game.turn() === playerColorChar) {
                setSelectedSquare(square);
                const moves = game.moves({ square: square as any, verbose: true });
                setLegalMoves(moves.map(m => m.to));
                return;
            }

            setSelectedSquare(null);
            setLegalMoves([]);
            return;
        }

        const piece = game.get(square as any);
        if (piece && piece.color === playerColorChar && game.turn() === playerColorChar) {
            setSelectedSquare(square);
            const moves = game.moves({ square: square as any, verbose: true });
            setLegalMoves(moves.map(m => m.to));
        }
    }

    function onDrop({ sourceSquare, targetSquare }: { sourceSquare: string, targetSquare: string | null }) {
        setSelectedSquare(null);
        setLegalMoves([]);
        if (!targetSquare || status === 'completed' || showAnswer || isWaitingOpponent) {
            return false;
        }
        return executeMove(sourceSquare, targetSquare);
    }

    function handleReset() {
        if (puzzle?.fen) {
            const newGame = new Chess(puzzle.fen);
            setGame(newGame);
            setCurrentMoveIndex(0);
            setDisplayMoveIndex(0);
            setStatus('pending');
            setMessage('');
            setShowAnswer(false);
            setIsPlayingSolution(false);
            setShowHint(false);
            setHintsUsed(0);
            setSelectedSquare(null);
            setLegalMoves([]);
            setLastMove(null);
            setIncorrectSquare(null);
            setIsWaitingOpponent(false);
        }
    }

    const toggleSolutionMode = () => {
        if (!showAnswer) {
            setShowAnswer(true);
            setShowHint(false);
            setIsPlayingSolution(false);
            goToMove(0);
        } else {
            setShowAnswer(false);
            setIsPlayingSolution(false);
            handleReset();
        }
    };

    async function handleRequestAiClue() {
        if (!puzzle?.fen || !puzzle.solutionPgn) return;
        setLoadingAiClue(true);
        try {
            const res = await fetch('/api/ai/puzzle-hint', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    fen: puzzle.fen,
                    whoToMove: puzzle.whoToMove,
                    solutionPgn: puzzle.solutionPgn,
                    hintsUsed,
                    title: puzzle.title,
                    difficulty: puzzle.difficulty,
                }),
            });
            const data = await res.json();
            if (data.hint) {
                setAiClue(data.hint);
                setHintsUsed((prev) => prev + 1);
            }
        } catch (e) {
            console.error('Failed to get AI Clue:', e);
        } finally {
            setLoadingAiClue(false);
        }
    }

    function handleShowHint() {
        if (currentMoveIndex < solutionMoves.length) {
            setShowHint(true);
            setHintsUsed(hintsUsed + 1);
            setMessage(`Hint: Candidate move is ${solutionMoves[currentMoveIndex]}`);
        }
    }

    if (!puzzle) return null;

    // Build structured moves array with numbering for solution display
    const formattedMoves = solutionMoves.map((m, idx) => {
        const isWhiteToMove = puzzle.whoToMove === 'white';
        let moveNumber = 1;
        let isBlackTurn = false;

        if (isWhiteToMove) {
            moveNumber = Math.floor(idx / 2) + 1;
            isBlackTurn = idx % 2 === 1;
        } else {
            moveNumber = Math.floor((idx + 1) / 2) + 1;
            isBlackTurn = idx % 2 === 0;
        }

        const label = isBlackTurn ? `${moveNumber}... ${m}` : `${moveNumber}. ${m}`;
        return { san: m, label, index: idx };
    });

    return (
        <div className={showHeader ? "py-16 md:py-24 bg-gradient-to-br from-background via-muted/40 to-background border-y border-border/60" : "w-full"}>
            <div className={showHeader ? "container px-4 md:px-6 mx-auto" : "w-full"}>

                {showHeader && (
                    <div className="flex flex-col items-center text-center mb-10 space-y-3">
                        <div className="inline-flex items-center p-2 rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
                            <Trophy className="w-5 h-5 mr-2" />
                            <span className="text-sm font-semibold">Daily Challenge</span>
                        </div>
                        {puzzleStats.streak > 0 && (
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold">
                                <Flame className="w-3.5 h-3.5 fill-primary" />
                                <span>{puzzleStats.streak} Day Streak • {puzzleStats.totalSolved} Solved</span>
                            </div>
                        )}
                        <h2 className="text-3xl md:text-5xl font-extrabold font-heading text-gradient-brand">
                            Daily Chess Puzzle
                        </h2>
                        <p className="max-w-[700px] text-muted-foreground text-sm sm:text-base">
                            {puzzle.title || "Sharpen your tactics with our daily featured puzzle."}
                        </p>
                    </div>
                )}

                {/* 2-Column Responsive Grid with Zero Layout Collapse */}
                <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-start max-w-5xl mx-auto w-full">
                    
                    {/* ================= COLUMN 1: BOARD & CONTROLS ================= */}
                    <div className="w-full min-w-0 flex flex-col items-center space-y-6">
                        
                        {/* Interactive Board Wrapper (Strict Aspect Square, Responsive 100%) */}
                        <div className="relative aspect-square w-full max-w-[min(100%,480px)] rounded-2xl overflow-hidden shadow-2xl border border-border/80 bg-card">
                            <ChessBoard
                                position={game.fen()}
                                boardOrientation={puzzle.whoToMove}
                                boardTheme={boardTheme}
                                arePiecesDraggable={status !== 'completed' && !showAnswer && !isWaitingOpponent}
                                canDragPiece={canDragPiece}
                                customSquareStyles={squareStyles}
                                onPieceDrop={onDrop}
                                onSquareClick={handleSquareClick}
                                className="w-full h-full border-0 shadow-none rounded-none max-w-none"
                            />
                        </div>

                        {/* Interactive Move Tip */}
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-muted/60 border border-border/70 text-xs font-medium text-muted-foreground">
                            <MousePointerClick className="w-3.5 h-3.5 text-primary" />
                            <span>
                                {showAnswer
                                    ? "Solution review mode • Use playback controls below"
                                    : "Tap or drag pieces • Dots highlight valid squares"}
                            </span>
                        </div>

                        {!showAnswer && status !== 'completed' && <PromotionChoice fen={game.fen()} value={promotion} onChange={setPromotion} />}
                        {/* Captured Pieces Graveyard */}
                        <div className="w-full max-w-[min(100%,480px)]">
                            <MaterialGraveyard fen={game.fen()} />
                        </div>

                        {/* Dynamic Status / Feedback Message */}
                        <div className={cn(
                            "min-h-8 font-bold text-center text-base sm:text-lg transition-all duration-300 px-4",
                            status === 'correct' || status === 'completed' ? 'text-emerald-500' :
                            status === 'incorrect' ? 'text-rose-500' :
                            showHint ? 'text-blue-500' : 'text-transparent'
                        )}>
                            {message}
                        </div>
                        {solveSaveFailed && status === 'completed' && (
                            <div role="status" className="flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground">
                                Puzzle history could not be saved.
                                <Button type="button" variant="outline" size="sm" onClick={() => void syncSolve()}>
                                    Retry save
                                </Button>
                            </div>
                        )}

                        {/* Interactive Solution / Move Stepper Controls */}
                        {(showAnswer || status === 'completed') && (
                            <div className="w-full max-w-[min(100%,480px)] p-4 rounded-2xl bg-card border border-border/80 shadow-md flex flex-col gap-3">
                                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground px-1">
                                    <span>Solution Playback</span>
                                    <span className="text-primary font-mono font-bold">
                                        Move {displayMoveIndex} of {solutionMoves.length}
                                    </span>
                                </div>

                                <div className="grid grid-cols-5 gap-1.5">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => { setIsPlayingSolution(false); goToMove(0); }}
                                        disabled={displayMoveIndex <= 0}
                                        title="Jump to Start"
                                        className="h-10 rounded-xl"
                                    >
                                        <SkipBack className="w-4 h-4" />
                                    </Button>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => { setIsPlayingSolution(false); goToMove(displayMoveIndex - 1); }}
                                        disabled={displayMoveIndex <= 0}
                                        title="Previous Move (←)"
                                        className="h-10 rounded-xl"
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                    </Button>

                                    <Button
                                        variant={isPlayingSolution ? "secondary" : "default"}
                                        size="sm"
                                        onClick={() => {
                                            if (displayMoveIndex >= solutionMoves.length) {
                                                goToMove(0);
                                                setIsPlayingSolution(true);
                                            } else {
                                                setIsPlayingSolution(!isPlayingSolution);
                                            }
                                        }}
                                        title={isPlayingSolution ? "Pause Auto-play" : "Auto-play Solution"}
                                        className="h-10 rounded-xl font-bold"
                                    >
                                        {isPlayingSolution ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                                    </Button>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => { setIsPlayingSolution(false); goToMove(displayMoveIndex + 1); }}
                                        disabled={displayMoveIndex >= solutionMoves.length}
                                        title="Next Move (→)"
                                        className="h-10 rounded-xl"
                                    >
                                        <ChevronRight className="w-4 h-4" />
                                    </Button>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => { setIsPlayingSolution(false); goToMove(solutionMoves.length); }}
                                        disabled={displayMoveIndex >= solutionMoves.length}
                                        title="Jump to End"
                                        className="h-10 rounded-xl"
                                    >
                                        <SkipForward className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        )}

                        {/* Keyboard navigation hints */}
                        <div className="hidden sm:flex items-center justify-center gap-3 text-[11px] text-muted-foreground/70 select-none">
                            <span>
                                <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-border bg-muted font-bold">R</kbd> Reset
                            </span>
                            <span>
                                <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-border bg-muted font-bold">←</kbd> / <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-border bg-muted font-bold">→</kbd> Step Move
                            </span>
                        </div>
                    </div>

                    {/* ================= COLUMN 2: DETAILS, CLUES & SOLUTION ================= */}
                    <div className="w-full min-w-0 space-y-6">
                        
                        {/* Puzzle Details Card */}
                        <div className="bg-card border border-border/80 rounded-3xl p-5 sm:p-6 shadow-sm">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 mb-4 border-b border-border/60 gap-3">
                                <h3 className="text-base sm:text-lg font-bold flex items-center text-foreground">
                                    <Lightbulb className="w-5 h-5 mr-2 text-primary shrink-0" />
                                    Puzzle Strategy & Theme
                                </h3>
                                <div className="flex items-center gap-2">
                                    <BoardThemeSelector currentTheme={boardTheme} onThemeChange={setBoardTheme} compact />
                                    <SoundToggle size="sm" showLabel={false} className="border border-border/80 hover:bg-muted text-xs h-8 w-8 p-0 shrink-0" />
                                </div>
                            </div>

                            {/* Tactical tags and streak badge */}
                            <div className="flex items-center gap-2 mb-4 flex-wrap">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                                    <Flame className="w-3.5 h-3.5 fill-primary text-primary" />
                                    Tactics Arena
                                </span>
                                {puzzle.difficulty && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 capitalize">
                                        <Zap className="w-3 h-3 text-purple-500" />
                                        {puzzle.difficulty}
                                    </span>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="p-3.5 bg-muted/40 dark:bg-muted/20 border border-border/60 rounded-2xl">
                                    <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">To Move</p>
                                    <p className="font-bold capitalize text-foreground flex items-center gap-2 text-sm">
                                        <span className={cn(
                                            "w-3.5 h-3.5 rounded-full border shadow-xs shrink-0",
                                            puzzle.whoToMove === 'white' ? 'bg-amber-100 border-amber-400' : 'bg-zinc-900 border-zinc-600'
                                        )} />
                                        {puzzle.whoToMove} to move
                                    </p>
                                </div>

                                <div className="p-3.5 bg-muted/40 dark:bg-muted/20 border border-border/60 rounded-2xl">
                                    <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Theme</p>
                                    <p className="font-bold text-primary text-sm truncate">{puzzle.theme ?? "Tactical Combination"}</p>
                                </div>

                                <div className="p-3.5 bg-muted/40 dark:bg-muted/20 border border-border/60 rounded-2xl col-span-2">
                                    <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Difficulty Level</p>
                                    <p className="font-bold text-amber-500 capitalize text-sm">{puzzle.difficulty ?? "Club Player"}</p>
                                </div>
                            </div>
                        </div>

                        {/* Interactive Solving Action Buttons */}
                        <div className="flex flex-col gap-3.5">
                            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                                <Button
                                    size="lg"
                                    variant="outline"
                                    onClick={handleReset}
                                    disabled={status === 'pending' && currentMoveIndex === 0 && !showAnswer}
                                    className="h-12 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm font-semibold"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    Reset
                                </Button>

                                {puzzleHints && <Button
                                    size="lg"
                                    variant="outline"
                                    onClick={handleRequestAiClue}
                                    disabled={status === 'completed' || loadingAiClue || showAnswer}
                                    className="h-12 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm border-primary/40 text-primary hover:bg-primary/10 font-bold"
                                >
                                    {loadingAiClue ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
                                    AI Clue
                                </Button>}

                                <Button
                                    size="lg"
                                    variant="outline"
                                    onClick={handleShowHint}
                                    disabled={status === 'completed' || showAnswer || currentMoveIndex >= solutionMoves.length}
                                    className="h-12 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm font-semibold"
                                >
                                    <HelpCircle className="w-3.5 h-3.5" />
                                    Hint {hintsUsed > 0 && `(${hintsUsed})`}
                                </Button>
                            </div>

                            {/* AI Clue Card */}
                            {aiClue && (
                                <div className="p-4 rounded-2xl bg-primary/10 border border-primary/30 text-xs sm:text-sm leading-relaxed animate-in fade-in-50 duration-200">
                                    <div className="flex items-center gap-1.5 font-bold text-primary mb-1">
                                        <Sparkles className="w-4 h-4" />
                                        <span>Coach Tactical Clue:</span>
                                    </div>
                                    <MarkdownMessage content={aiClue} className="text-foreground" />
                                </div>
                            )}

                            {/* Primary Show / Hide Solution Toggle Button */}
                            <Button
                                size="lg"
                                variant={showAnswer ? "outline" : "default"}
                                onClick={toggleSolutionMode}
                                className={cn(
                                    "w-full text-base sm:text-lg h-14 rounded-2xl flex items-center justify-center gap-2.5 font-bold shadow-md transition-all active:scale-[0.99]",
                                    !showAnswer && "brand-glow"
                                )}
                            >
                                {showAnswer ? (
                                    <>
                                        <EyeOff className="w-5 h-5 text-muted-foreground" />
                                        <span>Hide Solution & Try Again</span>
                                    </>
                                ) : (
                                    <>
                                        <Eye className="w-5 h-5" />
                                        <span>View Solution & Walkthrough</span>
                                    </>
                                )}
                            </Button>

                            {/* ================= RICH INTERACTIVE SOLUTION PANEL ================= */}
                            {(showAnswer || status === 'completed') && (
                                <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-3xl p-5 sm:p-6 space-y-4 animate-in fade-in-50 duration-200 shadow-sm">
                                    <div className="flex items-start gap-3">
                                        <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0">
                                            <CheckCircle2 className="w-5 h-5" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <h4 className="font-extrabold text-emerald-600 dark:text-emerald-400 text-base sm:text-lg">
                                                {status === 'completed' ? 'Puzzle Solved!' : 'Complete Solution'}
                                            </h4>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                Tap any move badge below to preview the position on the board:
                                            </p>
                                        </div>
                                    </div>

                                    {/* Clickable Move Chips / Badges */}
                                    <div className="flex flex-wrap gap-2 pt-1">
                                        {formattedMoves.map((item) => {
                                            const isSelected = displayMoveIndex === item.index + 1;
                                            return (
                                                <button
                                                    key={item.index}
                                                    type="button"
                                                    onClick={() => {
                                                        setIsPlayingSolution(false);
                                                        goToMove(item.index + 1);
                                                    }}
                                                    className={cn(
                                                        "px-3 py-1.5 rounded-xl font-mono text-xs sm:text-sm transition-all flex items-center gap-1.5 cursor-pointer",
                                                        isSelected
                                                            ? "bg-primary text-primary-foreground font-bold shadow-md scale-105 ring-2 ring-primary/40"
                                                            : "bg-background/80 hover:bg-muted text-foreground border border-border/80"
                                                    )}
                                                >
                                                    <span>{item.label}</span>
                                                    {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Solution Explanation Callout */}
                                    {puzzle.solutionExplanation && (
                                        <div className="pt-2 border-t border-emerald-500/20">
                                            <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-300/90 leading-relaxed italic">
                                                &ldquo;{puzzle.solutionExplanation}&rdquo;
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
