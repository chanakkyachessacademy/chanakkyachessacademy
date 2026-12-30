import { Suspense } from 'react';
import type { Metadata } from 'next';
import { fetchPuzzleByDate } from '../fetchDailyPuzzle';
import { DailyPuzzle } from '@/components/daily-puzzle';
import { DatePicker } from './DatePicker';
import { getRandomDummyPuzzle } from '@/lib/dummy-puzzles';
import { DailyPuzzleSkeleton } from '@/components/ui/chess-skeletons';
import { academyConfig } from '@/config/academy.config';

export const revalidate = 300;

export const metadata: Metadata = {
  title: `Daily Chess Puzzles & Tactics Archive | ${academyConfig.name}`,
  description: `Solve daily tactical chess puzzles, sharpen your calculation skills, and analyze master moves with Stockfish 17 evaluation at ${academyConfig.name}.`,
};

interface PuzzlesPageProps {
    searchParams: Promise<{ date?: string }>;
}

export default async function PuzzlesPage({ searchParams }: PuzzlesPageProps) {
    const params = await searchParams;
    const today = new Date().toISOString().split('T')[0];
    const selectedDateStr = params.date || today;

    // Validate date (not future)
    const selectedDate = new Date(selectedDateStr);
    const validatedDate = selectedDate > new Date() ? new Date() : selectedDate;
    const finalDateStr = validatedDate.toISOString().split('T')[0];

    const puzzle = await fetchPuzzleByDate(validatedDate) ?? (finalDateStr===today ? getRandomDummyPuzzle() : null);

    return (
        <main className="min-h-screen bg-background text-foreground pt-24 pb-16">
            <div className="container px-4 mx-auto">
                <div className="flex flex-col items-center text-center my-12">
                    <h1 className="text-4xl md:text-6xl font-heading font-bold text-gradient-brand mb-4">
                        Puzzle Archive
                    </h1>
                    <p className="text-muted-foreground max-w-2xl mb-8 leading-relaxed">
                        Browse through our collection of daily chess puzzles. Challenge yourself with tactics from any day!
                    </p>

                    <div className="flex flex-wrap gap-5 mb-5 text-primary underline">
 <a href="/puzzles">Today’s puzzle</a><a href="https://lichess.org/racer">Lichess Puzzle Racer</a>
 <a href="/games/external">Practice history</a></div>
 <DatePicker initialDate={finalDateStr} />
                    {puzzle?.title && (
                        <h2 className="text-xl font-semibold sm:text-2xl">{puzzle.title}</h2>
                    )}
                </div>

                <Suspense fallback={<PuzzleLoading />}>
                    {puzzle ? (
                        <DailyPuzzle puzzle={puzzle} showHeader={false} />
                    ) : (
                        <NoPuzzleFound date={finalDateStr} />
                    )}
                </Suspense>
            </div>
        </main>
    );
}

function NoPuzzleFound({ date }: { date: string }) {
    const dummyPuzzle = getRandomDummyPuzzle();

    return (
        <div className="w-full space-y-8">
            <div className="flex flex-col items-center text-center py-8 px-6 bg-card/80 border border-border/80 rounded-3xl backdrop-blur-md shadow-sm max-w-2xl mx-auto">
                <div className="bg-primary/10 text-primary p-3 rounded-2xl mb-4">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold mb-2">No Archive Puzzle for This Date</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                    We don&apos;t have a recorded archive puzzle for {new Date(date).toLocaleDateString('en-US', { dateStyle: 'long' })}.
                    Enjoy today&apos;s featured tactical challenge below!
                </p>
            </div>
            <DailyPuzzle puzzle={dummyPuzzle} showHeader={false} />
        </div>
    );
}

function PuzzleLoading() {
    return <DailyPuzzleSkeleton />;
}
