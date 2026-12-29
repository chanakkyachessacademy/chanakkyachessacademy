import { VideoCardSkeleton } from "@/components/ui/chess-skeletons"
import { Skeleton } from "@/components/ui/skeleton"
import { Search, Sparkles } from "lucide-react"

export default function VideoClassesLoading() {
  const categories = ["All Categories", "Opening", "Middlegame", "Endgame", "Tactics", "Strategy", "Analysis"]

  return (
    <main className="min-h-screen bg-background text-foreground pt-24 pb-16">
      <div className="container max-w-7xl mx-auto px-4 space-y-10">
        {/* Header Hero Skeleton */}
        <div className="flex flex-col items-center text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <Skeleton className="h-4 w-32 rounded-full" />
          </div>
          <Skeleton className="h-12 w-80 md:w-96 rounded-xl" />
          <Skeleton className="h-4 w-full max-w-lg rounded-md" />
        </div>

        {/* Filter Pills Bar Skeleton */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none justify-start md:justify-center">
          {categories.map((cat, idx) => (
            <div
              key={idx}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-border/60 bg-card/60 text-xs font-semibold shrink-0"
            >
              <Skeleton className="w-3.5 h-3.5 rounded-full" />
              <span className="text-muted-foreground/60">{cat}</span>
            </div>
          ))}
        </div>

        {/* Search Bar Skeleton */}
        <div className="max-w-md mx-auto relative">
          <div className="flex items-center px-4 h-11 rounded-full border border-border/80 bg-card/80 gap-3">
            <Search className="w-4 h-4 text-muted-foreground/50 shrink-0" />
            <Skeleton className="h-4 w-48 rounded-md" />
          </div>
        </div>

        {/* Video Cards Grid Skeleton (6 cards) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <VideoCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </main>
  )
}
