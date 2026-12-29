import { Skeleton } from "@/components/ui/skeleton"
import { Trophy, Calendar, Award } from "lucide-react"

export default function AchievementsLoading() {
  return (
    <main className="min-h-screen bg-background text-foreground pt-24 pb-16">
      <div className="container max-w-7xl mx-auto px-4 space-y-10">
        {/* Header Hero */}
        <div className="flex flex-col items-center text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
            <Trophy className="w-3.5 h-3.5 text-primary" />
            <Skeleton className="h-4 w-44 rounded-full" />
          </div>
          <Skeleton className="h-12 w-80 md:w-96 rounded-xl" />
          <Skeleton className="h-4 w-full max-w-lg rounded-md" />
        </div>

        {/* Achievements Grid with Certificate / Trophy Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="border border-border/80 rounded-2xl overflow-hidden bg-card/70 flex flex-col justify-between shadow-xs p-6 space-y-4"
            >
              {/* Certificate image with Trophy watermark */}
              <div className="relative aspect-4/3 w-full rounded-xl bg-muted/60 overflow-hidden flex items-center justify-center border border-border/50">
                <Skeleton className="absolute inset-0 rounded-none bg-muted/70" />
                <div className="w-14 h-14 rounded-full bg-background/50 border border-amber-400/30 backdrop-blur-sm flex items-center justify-center z-10 shadow-md">
                  <Award className="w-7 h-7 text-amber-500/60" />
                </div>
              </div>

              {/* Student Name & Achievement Title */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <Skeleton className="h-4 w-28 rounded-md" />
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground/60">
                    <Calendar className="w-3 h-3" />
                    <Skeleton className="h-3 w-16 rounded-md" />
                  </div>
                </div>
                <Skeleton className="h-6 w-4/5 rounded-md" />
                <Skeleton className="h-3.5 w-full rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}

