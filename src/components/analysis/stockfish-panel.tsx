'use client';

import { useEffect, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { isPositionEvaluable } from '@/lib/chess/fen-utils';
import { Info } from 'lucide-react';
import { Chess } from 'chess.js';

interface StockfishPanelProps {
  fen: string;
  onEvalUpdate?: (evalScore: string, bestMove: string) => void;
  targetDepth?: number;
}

function convertUciToSan(currentFen: string, uci: string): string {
  if (!uci || uci === '–' || uci.length < 4) return uci;
  try {
    const chess = new Chess(currentFen);
    const from = uci.substring(0, 2);
    const to = uci.substring(2, 4);
    const promotion = uci.length > 4 ? uci.substring(4, 5) : undefined;
    const res = chess.move({ from, to, promotion });
    return res?.san || uci;
  } catch {
    return uci;
  }
}

export default function StockfishPanel({
  fen,
  onEvalUpdate,
  targetDepth = 15,
}: StockfishPanelProps) {
  const engine = useRef<Worker | null>(null);
  const fenRef = useRef(fen);
  const [evalScore, setEvalScore] = useState('–');
  const [bestMove, setBestMove] = useState('–');
  const [currentDepth, setCurrentDepth] = useState<number>(0);
  const [isSearching, setIsSearching] = useState(false);
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    fenRef.current = fen;
  }, [fen]);

  const evalCheck = isPositionEvaluable(fen);

  useEffect(() => {
    onEvalUpdate?.('–', '–')
    try {
      engine.current = new Worker('/stockfish/stockfish.js');
      engine.current.onerror = () => {
        setUnavailable(true)
        setIsSearching(false)
        onEvalUpdate?.('–', '–')
      }
      engine.current.onmessage = (e) => {
        const line = e.data;
        if (typeof line === 'string') {
          // Parse search depth
          const depthMatch = line.match(/depth (\d+)/);
          if (depthMatch) {
            setCurrentDepth(parseInt(depthMatch[1], 10));
          }

          let newScore: string | null = null;
          let newMove: string | null = null;

          if (line.includes('score cp')) {
            const cp = line.match(/score cp (-?\d+)/)?.[1];
            if (cp) {
              const scoreVal = ((fenRef.current.split(' ')[1] === 'b' ? -1 : 1) * Number(cp) / 100).toFixed(2);
              newScore = (+scoreVal > 0 ? `+${scoreVal}` : scoreVal);
              setEvalScore(newScore);
            }
          } else if (line.includes('score mate')) {
            const mate = line.match(/score mate (-?\d+)/)?.[1];
            if (mate) {
              const signed = Number(mate) * (fenRef.current.split(' ')[1] === 'b' ? -1 : 1)
              newScore = signed < 0 ? `-M${Math.abs(signed)}` : `M${signed}`
              setEvalScore(newScore);
            }
          }

          if (line.includes(' pv ')) {
            const pvMove = line.split(' pv ')[1]?.trim().split(' ')[0];
            if (pvMove) {
              const san = convertUciToSan(fenRef.current, pvMove);
              newMove = san;
              setBestMove(san);
            }
          }

          if (line.startsWith('bestmove')) {
            const bm = line.split(' ')[1];
            if (bm && bm !== '(none)') {
              const san = convertUciToSan(fenRef.current, bm);
              newMove = san;
              setBestMove(san);
            }
            setIsSearching(false);
          }

          if (newScore && onEvalUpdate) {
            onEvalUpdate(newScore, newMove || bestMove);
          }
        }
      };
    } catch {
      setUnavailable(true)
    }

    return () => {
      engine.current?.terminate();
    };
  }, []);

  useEffect(() => {
    if (!engine.current) return;

    if (!evalCheck.evaluable) {
      engine.current.postMessage('stop');
      setIsSearching(false);
      setCurrentDepth(0);
      setEvalScore('–');
      setBestMove('–');
      return;
    }

    setIsSearching(true);
    setCurrentDepth(0);
    engine.current.postMessage('stop');
    engine.current.postMessage(`position fen ${fen}`);
    engine.current.postMessage(`go depth ${targetDepth}`);
  }, [fen, targetDepth, evalCheck.evaluable]);

  return (
    <div className="border border-border/80 p-3.5 rounded-xl text-sm bg-card shadow-xs space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            {isSearching ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </>
            ) : (
              <span className="relative inline-flex rounded-full h-2 w-2 bg-muted-foreground/60" />
            )}
          </span>
          <span className="font-semibold text-xs text-muted-foreground uppercase tracking-wider">
            Stockfish 17 Engine
          </span>
        </div>
        <Badge variant="outline" className="text-[10px] font-mono font-medium">
          {evalCheck.evaluable ? `Depth ${currentDepth}/${targetDepth}` : 'Setup Mode'}
        </Badge>
      </div>

      {unavailable ? (
        <p role="alert">Engine unavailable. Close and reopen Stockfish to retry.</p>
      ) : !evalCheck.evaluable ? (
        <div className="p-2.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
          <Info className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{evalCheck.reason}</span>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="p-2.5 rounded-lg bg-muted/40 border border-border/60">
            <span className="text-xs text-muted-foreground block mb-0.5">Score for White</span>
            <span className="font-mono text-base font-bold text-foreground">
              {evalScore}
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-muted/40 border border-border/60">
            <span className="text-xs text-muted-foreground block mb-0.5">Best Move</span>
            <span className="font-mono text-base font-bold text-primary">
              {bestMove !== '–' ? bestMove : '…'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
