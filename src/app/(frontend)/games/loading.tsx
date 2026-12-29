import { GameCardSkeleton } from "@/components/ui/chess-skeletons"
import { Skeleton } from "@/components/ui/skeleton"
import { Swords, Search } from "lucide-react"

export default function GamesLoading() {
  return (
    <main className="min-h-screen bg-background text-foreground pt-24 pb-16">
      <div className="container max-w-7xl mx-auto px-4 space-y-8">
        {/* Header Hero */}
        <div className="flex flex-col items-center text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
            <Swords className="w-3.5 h-3.5 text-primary" />
            <Skeleton className="h-4 w-36 rounded-full" />
          </div>
          <Skeleton className="h-12 w-80 md:w-96 rounded-xl" />
          <Skeleton className="h-4 w-full max-w-lg rounded-md" />
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-card/70 border border-border/60">
          <div className="flex items-center px-4 h-10 rounded-full border border-border/70 bg-background/60 gap-2.5 w-full sm:w-72">
            <Search className="w-4 h-4 text-muted-foreground/50" />
            <Skeleton className="h-4 w-36 rounded-md" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-28 rounded-lg" />
            <Skeleton className="h-10 w-32 rounded-lg" />
          </div>
        </div>

        {/* Games Grid Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <GameCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </main>
  )
}
