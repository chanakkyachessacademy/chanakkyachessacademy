import { useState } from 'react';

export function useFenHistory(initialFen: string) {
  const [history, setHistory] = useState([initialFen]);
  const [index, setIndex] = useState(0);

  const setFen = (fen: string) => {
    // If we're not at the end of history, slice it
    const next = history.slice(0, index + 1);
    next.push(fen);
    setHistory(next);
    setIndex(next.length - 1);
  };

  return {
    fen: history[index],
    setFen,
    undo: () => index > 0 && setIndex(index - 1),
    redo: () => index < history.length - 1 && setIndex(index + 1),
    canUndo: index > 0,
    canRedo: index < history.length - 1,
  };
}
