import { CourseCardSkeleton } from "@/components/ui/chess-skeletons"
import { Skeleton } from "@/components/ui/skeleton"
import { BookOpen } from "lucide-react"

export default function CoursesLoading() {
  return (
    <main className="min-h-screen bg-background text-foreground pt-24 pb-16">
      <div className="container max-w-7xl mx-auto px-4 space-y-10">
        <div className="flex flex-col items-center text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
            <BookOpen className="w-3.5 h-3.5 text-primary" />
            <Skeleton className="h-4 w-36 rounded-full" />
          </div>
          <Skeleton className="h-12 w-80 md:w-96 rounded-xl" />
          <Skeleton className="h-4 w-full max-w-lg rounded-md" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <CourseCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </main>
  )
}
