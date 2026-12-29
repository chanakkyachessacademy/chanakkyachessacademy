import { DailyPuzzleSkeleton } from "@/components/ui/chess-skeletons"
import { Skeleton } from "@/components/ui/skeleton"
import { Trophy, Calendar } from "lucide-react"

export default function PuzzlesLoading() {
  return (
    <main className="min-h-screen bg-background text-foreground pt-24 pb-16">
      <div className="container px-4 mx-auto space-y-10">
        <div className="flex flex-col items-center text-center my-8 space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
            <Trophy className="w-3.5 h-3.5 text-primary" />
            <Skeleton className="h-4 w-32 rounded-full" />
          </div>
          <Skeleton className="h-12 w-80 md:w-96 rounded-xl" />
          <Skeleton className="h-4 w-full max-w-lg rounded-md" />

          {/* Date Picker Skeleton */}
          <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-border/80 bg-card/80">
            <Calendar className="w-4 h-4 text-muted-foreground/50" />
            <Skeleton className="h-4 w-28 rounded-md" />
          </div>
        </div>

        {/* Puzzle Board & Details Layout Skeleton */}
        <DailyPuzzleSkeleton />
      </div>
    </main>
  )
}
