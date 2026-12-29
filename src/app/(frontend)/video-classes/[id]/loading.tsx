import { Skeleton } from "@/components/ui/skeleton"
import { VideoCardSkeleton } from "@/components/ui/chess-skeletons"
import { Play, ArrowLeft, Clock, BookOpen, Crown } from "lucide-react"

export default function SingleVideoClassLoading() {
  return (
    <main className="min-h-screen bg-background text-foreground pt-24 pb-16">
      <div className="container max-w-6xl mx-auto px-4 space-y-8">
        {/* Back Link Skeleton */}
        <div className="flex items-center gap-2">
          <ArrowLeft className="w-4 h-4 text-muted-foreground/60" />
          <Skeleton className="h-4 w-32 rounded-md" />
        </div>

        {/* Video Player Theater Container */}
        <div className="aspect-video w-full max-w-5xl mx-auto rounded-3xl overflow-hidden border border-border/80 bg-muted/60 relative flex items-center justify-center shadow-xl">
          <Skeleton className="absolute inset-0 rounded-none bg-muted/70" />
          <div className="w-16 h-16 rounded-full bg-background/60 border border-white/20 backdrop-blur-md flex items-center justify-center z-10 shadow-lg">
            <Play className="w-7 h-7 text-primary ml-1 fill-primary/30" />
          </div>
        </div>

        {/* Video Details Card */}
        <div className="border border-border/70 rounded-3xl p-6 md:p-8 bg-card/70 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border/50">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
              <Skeleton className="h-8 w-72 md:w-96 rounded-lg" />
            </div>
            <Skeleton className="h-11 w-36 rounded-full" />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Skeleton className="h-4 w-full rounded-md" />
            <Skeleton className="h-4 w-5/6 rounded-md" />
            <Skeleton className="h-4 w-3/4 rounded-md" />
          </div>
        </div>

        {/* Related Lessons */}
        <div className="space-y-4 pt-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-40 rounded-md" />
            <Skeleton className="h-4 w-20 rounded-md" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <VideoCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
