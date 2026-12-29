import { LeaderboardPodiumSkeleton } from "@/components/ui/chess-skeletons"
import { Skeleton } from "@/components/ui/skeleton"
import { Trophy, Award } from "lucide-react"

export default function LeaderboardLoading() {
  return (
    <main className="min-h-screen bg-background text-foreground pt-24 pb-16">
      <div className="container max-w-5xl mx-auto px-4 space-y-10">
        {/* Header Hero */}
        <div className="flex flex-col items-center text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
            <Trophy className="w-3.5 h-3.5 text-primary" />
            <Skeleton className="h-4 w-36 rounded-full" />
          </div>
          <Skeleton className="h-12 w-80 rounded-xl" />
          <Skeleton className="h-4 w-full max-w-md rounded-md" />
        </div>

        {/* Olympic 3-Tier Podium */}
        <LeaderboardPodiumSkeleton />

        {/* Leaderboard Table Rows */}
        <div className="bg-card/70 border border-border/70 rounded-2xl overflow-hidden shadow-xs divide-y divide-border/40">
          <div className="p-4 bg-muted/40 flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>Rank & Student</span>
            <div className="flex gap-12">
              <span className="hidden sm:inline">Tactics Solved</span>
              <span>Rating</span>
            </div>
          </div>

          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between p-4 hover:bg-muted/20">
              <div className="flex items-center gap-3.5">
                <span className="w-6 text-xs font-mono font-bold text-muted-foreground/60 text-center">
                  #{i + 4}
                </span>
                <Skeleton className="h-9 w-9 rounded-full" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32 rounded-md" />
                  <Skeleton className="h-3 w-20 rounded-md" />
                </div>
              </div>

              <div className="flex items-center gap-8">
                <div className="hidden sm:flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-primary/60" />
                  <Skeleton className="h-4 w-12 rounded-md" />
                </div>
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
