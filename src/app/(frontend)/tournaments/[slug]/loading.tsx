import { GameCardSkeleton } from "@/components/ui/chess-skeletons"
import { Skeleton } from "@/components/ui/skeleton"
import { ChevronLeft, Calendar, MapPin, Swords } from "lucide-react"

export default function TournamentDetailLoading() {
  return (
    <main className="min-h-screen bg-background text-foreground pt-8 pb-20">
      <div className="container max-w-7xl mx-auto px-4 space-y-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground/60">
          <ChevronLeft className="w-4 h-4" />
          <Skeleton className="h-4 w-28 rounded-md" />
          <span>/</span>
          <Skeleton className="h-4 w-40 rounded-md" />
        </div>

        {/* Hero Banner Header */}
        <div className="border border-border/70 rounded-3xl p-6 md:p-8 bg-card/70 space-y-6 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-5 w-28 rounded-full" />
          </div>

          <Skeleton className="h-10 w-3/4 max-w-xl rounded-xl" />

          <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-muted-foreground/70">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <Skeleton className="h-4 w-36 rounded-md" />
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <Skeleton className="h-4 w-28 rounded-md" />
            </div>
          </div>
        </div>

        {/* Tournament Games Section */}
        <div className="space-y-6 pt-4">
          <div className="flex items-center justify-between border-b border-border/50 pb-3">
            <div className="flex items-center gap-2">
              <Swords className="w-5 h-5 text-primary/70" />
              <Skeleton className="h-6 w-44 rounded-md" />
            </div>
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <GameCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
