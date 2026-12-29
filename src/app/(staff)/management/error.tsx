'use client'
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <section>
      <h1>Couldn’t load this view</h1>
      <button className="act" onClick={reset}>
        Try again
      </button>
    </section>
  )
}
