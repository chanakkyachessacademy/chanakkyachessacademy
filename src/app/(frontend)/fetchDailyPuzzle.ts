import { getPayload } from "payload";
import config from "@payload-config";
import { getDailyDummyPuzzle } from "@/lib/dummy-puzzles";
import type { DailyPuzzleType } from "@/components/daily-puzzle";

/**
 * Fetches the daily puzzle from Payload CMS with multiple fallback strategies:
 * 1. Try to get today's puzzle
 * 2. Fall back to most recent puzzle
 * 3. Fall back to any puzzle from the collection
 * 4. Use dummy data as last resort
 */
/**
 * Fetches a puzzle for a specific date from Payload CMS.
 */
export const fetchPuzzleByDate = async (date: Date): Promise<DailyPuzzleType | null> => {
    try {
        const payload = await getPayload({ config });

        // Archive URLs and the date picker use UTC calendar dates.
        const startOfDay = new Date(date);
        startOfDay.setUTCHours(0, 0, 0, 0);

        const endOfDay = new Date(date);
        endOfDay.setUTCHours(23, 59, 59, 999);

        const puzzleSelect = {
            puzzleDate: true,
            fen: true,
            whoToMove: true,
            title: true,
            difficulty: true,
            theme: true,
            solutionPgn: true,
            solutionExplanation: true,
        } as const;

        const { docs } = await payload.find({
            collection: 'daily-puzzles',
            limit: 1,
            sort: '-createdAt',
            depth: 0,
            select: puzzleSelect,
            where: {
                puzzleDate: {
                    greater_than_equal: startOfDay.toISOString(),
                    less_than_equal: endOfDay.toISOString()
                }
            }
        });
        if (docs.length > 0) {
            return docs[0] as DailyPuzzleType;
        }

        return null;
    } catch (error) {
        console.error(`❌ Error fetching puzzle for date ${date.toISOString()}:`, error);
        return null;
    }
};

/**
 * Fetches the daily puzzle from Payload CMS with multiple fallback strategies:
 * 1. Try to get today's puzzle
 * 2. Fall back to most recent puzzle
 * 3. Fall back to any puzzle from the collection
 * 4. Use dummy data as last resort
 */
export const fetchDailyPuzzle = async (): Promise<DailyPuzzleType> => {
    try {
        const today = new Date();

        // Strategy 1: Query for puzzle with today's date
        const todayPuzzle = await fetchPuzzleByDate(today);
        if (todayPuzzle) {
            console.log('✓ Found puzzle for today');
            return todayPuzzle;
        }

        // Strategy 2: Get the most recent puzzle
        const payload = await getPayload({ config });
        const fallbackSelect = {
            puzzleDate: true,
            fen: true,
            whoToMove: true,
            title: true,
            difficulty: true,
            theme: true,
            solutionPgn: true,
            solutionExplanation: true,
        } as const;

        const { docs: fallbackDocs } = await payload.find({
            collection: 'daily-puzzles',
            limit: 1,
            depth: 0,
            select: fallbackSelect,
            sort: '-puzzleDate',
            where: {
                puzzleDate: {
                    less_than_equal: new Date().toISOString()
                }
            }
        });

        if (fallbackDocs.length > 0) {
            console.warn('⚠ No puzzle for today, using most recent puzzle');
            return fallbackDocs[0] as DailyPuzzleType;
        }

        // Strategy 3: Get any puzzle from the collection
        const { docs: anyPuzzle } = await payload.find({
            collection: 'daily-puzzles',
            limit: 1,
            depth: 0,
            select: fallbackSelect,
        });

        if (anyPuzzle.length > 0) {
            console.warn('⚠ Using random puzzle from collection');
            return anyPuzzle[0] as DailyPuzzleType;
        }

        // Strategy 4: Use dummy data
        console.warn('⚠ No puzzles in database, using dummy data');
        return getDailyDummyPuzzle();

    } catch (error) {
        console.error("❌ Error fetching daily puzzle:", error);
        console.log('→ Falling back to dummy data');
        return getDailyDummyPuzzle();
    }
};
