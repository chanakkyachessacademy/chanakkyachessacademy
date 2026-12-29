import { ChessBoardSkeleton } from "@/components/ui/chess-skeletons"
import { Skeleton } from "@/components/ui/skeleton"
import { BookOpen, Cpu } from "lucide-react"

export default function GameViewerLoading() {
  return (
    <main className="min-h-screen bg-background text-foreground pt-24 pb-16">
      <div className="container max-w-7xl mx-auto px-4 space-y-6">
        {/* Top Breadcrumb & Title Bar */}
        <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-border/50">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <Skeleton className="h-8 w-72 md:w-96 rounded-lg" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24 rounded-lg" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
        </div>

        {/* Main Chess Viewer Grid: Left Board / Right Moves */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Board + Player Panels */}
          <div className="lg:col-span-7 flex flex-col items-center space-y-3">
            {/* Top Player Card (Black) */}
            <div className="w-full max-w-[600px] p-3 rounded-xl border border-border/60 bg-muted/30 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full bg-zinc-800 border border-zinc-600" />
                <Skeleton className="h-4 w-10 rounded-sm" />
                <Skeleton className="h-4 w-32 rounded-md" />
                <Skeleton className="h-4 w-12 rounded-md" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>

            {/* Chessboard Skeleton */}
            <ChessBoardSkeleton size="default" className="max-w-[600px]" />

            {/* Bottom Player Card (White) */}
            <div className="w-full max-w-[600px] p-3 rounded-xl border border-border/60 bg-muted/30 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full bg-zinc-200 border border-zinc-400" />
                <Skeleton className="h-4 w-10 rounded-sm" />
                <Skeleton className="h-4 w-32 rounded-md" />
                <Skeleton className="h-4 w-12 rounded-md" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>

            {/* Step Controls */}
            <div className="w-full max-w-[600px] flex items-center justify-between p-2 rounded-xl border border-border/60 bg-card/60">
              <div className="flex gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-8 rounded-lg" />
                ))}
              </div>
              <Skeleton className="h-4 w-28 rounded-md" />
              <Skeleton className="h-8 w-24 rounded-lg" />
            </div>
          </div>

          {/* Right Column: Move Notation Table */}
          <div className="lg:col-span-5 space-y-4">
            <div className="border border-border/70 rounded-2xl bg-card/70 overflow-hidden shadow-xs">
              <div className="p-4 border-b border-border/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary" />
                  <Skeleton className="h-5 w-28 rounded-md" />
                </div>
                <Skeleton className="h-4 w-20 rounded-md" />
              </div>

              <div className="p-3 divide-y divide-border/40 max-h-[360px] overflow-hidden space-y-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="grid grid-cols-12 items-center pt-2">
                    <span className="col-span-2 text-xs text-muted-foreground/50 font-mono">
                      {i + 1}.
                    </span>
                    <div className="col-span-5 px-1">
                      <Skeleton className="h-6 w-16 rounded-md" />
                    </div>
                    <div className="col-span-5 px-1">
                      <Skeleton className="h-6 w-16 rounded-md" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Analysis Box Skeleton */}
            <div className="border border-border/60 rounded-2xl p-4 bg-card/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-primary/70" />
                <Skeleton className="h-4 w-36 rounded-md" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
