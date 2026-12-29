import { cn } from "@/utilities/ui"

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  shimmer?: boolean
}

function Skeleton({
  className,
  shimmer = true,
  ...props
}: SkeletonProps) {
  return (
    <div
      className={cn(
        "rounded-md bg-muted/65 relative overflow-hidden",
        shimmer ? "shimmer-wave" : "animate-pulse",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
