import type { DailyPuzzleType } from '@/components/daily-puzzle';

/**
 * Default fallback daily puzzle sourced from Lichess puzzle database:
 * PuzzleId: 00sHx (Italian Game, Rating 1760, Mate in 2)
 * Raw CSV: 00sHx,q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17,e8d7 a2e6 d7d8 f7f8,1760,80,83,72,mate mateIn2 middlegame short,https://lichess.org/yyznGmXs/black#34,Italian_Game,
 */
export const DEFAULT_LICHESS_PUZZLE: DailyPuzzleType = {
    id: 'lichess-00sHx',
    puzzleDate: new Date().toISOString(),
    title: 'Lichess · 00sHx',
    fen: 'q5nr/1ppknQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 w - - 1 18',
    whoToMove: 'white',
    difficulty: 'advanced',
    theme: 'Mate in 2',
    solutionPgn: '1. Be6+ Kd8 2. Qf8#',
    solutionExplanation:
        'Lichess Puzzle #00sHx (Rating 1760, Italian Game). 1. Be6+ forces the Black king to d8, allowing 2. Qf8# checkmate.',
};

/**
 * Collection of fallback chess puzzles used when no puzzle exists in the database.
 */
import positions from './starter-positions.json'
export const DUMMY_PUZZLES: DailyPuzzleType[] = positions.map(([fen,move],i)=>({
 id:'starter-'+i,fen,whoToMove:'white',difficulty:'beginner',title:'Checkmate in one · '+(i+1),
 puzzleDate:new Date().toISOString(),theme:'Mate in 1',solutionPgn:'1. '+move,
 solutionExplanation:move+' delivers checkmate.'
}))

/**
 * Get a random puzzle from the fallback collection.
 */
export function getRandomDummyPuzzle(): DailyPuzzleType {
    const randomIndex = Math.floor(Math.random() * DUMMY_PUZZLES.length);
    return {
        ...DUMMY_PUZZLES[randomIndex],
        puzzleDate: new Date().toISOString(),
    };
}

/**
 * Get the default daily puzzle when no puzzle is available for the requested date.
 */
export function getDailyDummyPuzzle(): DailyPuzzleType {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = now.getTime() - start.getTime();
    const oneDay = 1000 * 60 * 60 * 24;
    const dayOfYear = Math.floor(diff / oneDay);

    const puzzleIndex = dayOfYear % DUMMY_PUZZLES.length;
    return {
        ...DUMMY_PUZZLES[puzzleIndex],
        puzzleDate: now.toISOString(),
    };
}
