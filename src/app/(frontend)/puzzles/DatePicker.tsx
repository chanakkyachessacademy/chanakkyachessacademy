'use client';

import { useState, useTransition, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Calendar, ChevronLeft, ChevronRight, Loader2, Sparkles } from 'lucide-react';
import { ChessBoard } from '@/components/chess-board'
import { getCachedPuzzleLocally, type CachedPuzzle } from '@/lib/db'
import { cn } from '@/utilities/ui';

export function DatePicker({ initialDate }: { initialDate: string }) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();
    const [selectedDate, setSelectedDate] = useState(initialDate);
    const [offlinePreview, setOfflinePreview] = useState<CachedPuzzle | null>();
    useEffect(() => {
        const online = () => {
            setOfflinePreview(undefined);
            if (selectedDate !== initialDate) router.push(`/puzzles?date=${selectedDate}`);
        };
        window.addEventListener('online', online);
        return () => window.removeEventListener('online', online);
    }, [initialDate, router, selectedDate]);

    // Sync state if initialDate changes from server
    useEffect(() => {
        setSelectedDate(initialDate);
    }, [initialDate]);

    // Get today's date in YYYY-MM-DD
    const today = new Date().toISOString().split('T')[0];
    const isToday = selectedDate === today;

    const navigateToDate = (targetDate: string) => {
        if (targetDate > today) return; // Prevent future dates
        setSelectedDate(targetDate);
        if (!navigator.onLine) {
            setOfflinePreview(null);
            void getCachedPuzzleLocally(targetDate).then(puzzle => setOfflinePreview(puzzle ?? null)).catch(() => {});
            return;
        }

        const params = new URLSearchParams(searchParams.toString());
        params.set('date', targetDate);

        startTransition(() => {
            router.push(`/puzzles?${params.toString()}`);
        });
    };

    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        if (val) {
            navigateToDate(val);
        }
    };

    const handlePrevDay = () => {
        const d = new Date(selectedDate);
        d.setUTCDate(d.getUTCDate() - 1);
        const prev = d.toISOString().split('T')[0];
        navigateToDate(prev);
    };

    const handleNextDay = () => {
        if (isToday) return;
        const d = new Date(selectedDate);
        d.setUTCDate(d.getUTCDate() + 1);
        const next = d.toISOString().split('T')[0];
        navigateToDate(next);
    };

    const handleGoToday = () => {
        if (isToday) return;
        navigateToDate(today);
    };

    // Format for polite feedback text
    const formatDisplayDate = (dStr: string) => {
        try {
            const parts = dStr.split('-');
            if (parts.length === 3) {
                const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
                return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            }
        } catch (e) {}
        return dStr;
    };

    return (
        <div className="flex flex-col items-center gap-3.5 mb-8 w-full max-w-md mx-auto">
            {/* Quick Navigation Row */}
            <div className="flex items-center gap-2 w-full justify-center">
                <Button
                    variant="outline"
                    size="icon"
                    onClick={handlePrevDay}
                    disabled={isPending}
                    title="Previous Day Puzzle"
                    className="h-11 w-11 rounded-xl border-border/80 hover:bg-muted shrink-0"
                >
                    <ChevronLeft className="w-5 h-5 text-muted-foreground" />
                </Button>

                <div className="relative flex-1 max-w-[210px]">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                        {isPending ? (
                            <Loader2 className="w-4 h-4 text-primary animate-spin" />
                        ) : (
                            <Calendar className="w-4 h-4" />
                        )}
                    </div>
                    <Input
                        type="date"
                        value={selectedDate}
                        max={today}
                        disabled={isPending}
                        onChange={handleDateChange}
                        className={cn(
                            "pl-10 h-11 bg-card border-border/80 rounded-xl transition-all font-medium text-sm cursor-pointer shadow-xs",
                            isPending ? "opacity-60 ring-2 ring-primary/40" : "hover:border-primary/50 focus:border-primary focus-visible:ring-primary/20"
                        )}
                    />
                </div>

                <Button
                    variant="outline"
                    size="icon"
                    onClick={handleNextDay}
                    disabled={isToday || isPending}
                    title={isToday ? "Already on Today's Puzzle" : "Next Day Puzzle"}
                    className="h-11 w-11 rounded-xl border-border/80 hover:bg-muted shrink-0 disabled:opacity-40"
                >
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </Button>

                {!isToday && (
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleGoToday}
                        disabled={isPending}
                        className="h-11 px-3 rounded-xl text-xs font-bold gap-1 shrink-0 border border-primary/20 text-primary hover:bg-primary/10"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        Today
                    </Button>
                )}
            </div>

            {offlinePreview !== undefined && (
                <section aria-label="Offline puzzle preview" className="w-full space-y-2 rounded-xl border p-3">
                    <p role="status">{offlinePreview ? `Saved puzzle preview for ${formatDisplayDate(selectedDate)}` : 'This date has no saved puzzle preview. Reconnect to load it.'}</p>
                    {offlinePreview && <ChessBoard position={offlinePreview.fen} boardOrientation={offlinePreview.whoToMove} arePiecesDraggable={false} />}
                </section>
            )}
            {/* Dynamic Status / Loading Indicator */}
            {isPending ? (
                <div className="flex items-center gap-2 text-xs font-semibold text-primary bg-primary/10 px-4 py-1.5 rounded-full border border-primary/25 animate-in fade-in-50 zoom-in-95 duration-200">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Loading daily puzzle for {formatDisplayDate(selectedDate)}...</span>
                </div>
            ) : (
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <span>Tactics for {formatDisplayDate(selectedDate)}</span>
                    {isToday && <span className="text-[10px] bg-primary/10 text-primary font-bold px-1.5 py-0.5 rounded-md uppercase">Today</span>}
                </p>
            )}
        </div>
    );
}
