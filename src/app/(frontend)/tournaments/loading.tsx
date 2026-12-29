import { TournamentCardSkeleton } from "@/components/ui/chess-skeletons"
import { Skeleton } from "@/components/ui/skeleton"
import { Trophy, Globe, Swords } from "lucide-react"

export default function TournamentsLoading() {
  return (
    <main className="min-h-screen bg-background text-foreground pt-24 pb-20">
      <div className="container max-w-7xl mx-auto px-4 space-y-12">
        {/* Header Hero */}
        <div className="flex flex-col items-center text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
            <Trophy className="w-3.5 h-3.5 text-primary" />
            <Skeleton className="h-4 w-40 rounded-full" />
          </div>
          <Skeleton className="h-12 w-80 md:w-96 rounded-xl" />
          <Skeleton className="h-4 w-full rounded-md" />
        </div>

        {/* Section 1: World Tournaments */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary/70" />
              <Skeleton className="h-7 w-60 rounded-md" />
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <TournamentCardSkeleton key={i} />
            ))}
          </div>
        </div>

        {/* Section 2: Student Championships */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <Swords className="w-5 h-5 text-blue-500/70" />
              <Skeleton className="h-7 w-72 rounded-md" />
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <TournamentCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
