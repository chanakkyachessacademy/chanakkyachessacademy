export default function Loading() {
  return (
    <section aria-label="Loading dashboard" className="animate-pulse grid gap-4">
      {[1, 2, 3].map((i) => (
        <article key={i} className="h-28" />
      ))}
    </section>
  )
}
