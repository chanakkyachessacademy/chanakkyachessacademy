import Image from 'next/image'
import Link from 'next/link'
import { academyConfig as academy } from '@/config/academy.config'

const team = [
  [1, academy.coach.name, 'Head coach', 'FIDE Master'],
  [
    75,
    'R. Vinodh',
    'Senior coach · Neyveli',
    'FIDE-rated player and National Senior Arbiter with 21 years of experience.',
  ],
  [2, 'Ganesh Aranganathan', 'Trainer', 'FIDE-rated player and university chess player.'],
  [4, 'Praveendar Sing C.', 'Trainer', 'State Senior Arbiter'],
] as const

export function AcademyHero() {
  return (
    <section
      id="home"
      className="container grid items-center gap-10 pb-12 pt-28 lg:grid-cols-2 lg:py-36"
    >
      <div>
        <p className="mb-5 font-semibold uppercase tracking-widest text-primary">
          Tamil Nadu · Online worldwide
        </p>
        <h1 className="text-5xl font-bold leading-tight tracking-tight md:text-7xl">
          Chanakkya
          <br />
          <span className="text-primary">Chess Academy</span>
        </h1>
        <p className="my-6 max-w-lg text-lg leading-relaxed text-muted-foreground">
          Learn chess with FIDE Master Ananchaperumal Pavanasam and our coaching team. Join us at
          one of five locations or take online classes for ages 4–17.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground"
            href="#pricing"
          >
            Classes and fees
          </a>
          <Link
            href="/dashboard/book-session"
            className="rounded-full border px-6 py-3 font-semibold"
          >
            Book private coaching
          </Link>
        </div>
        <div className="mt-6 flex gap-6 text-sm font-medium underline underline-offset-4">
          <Link href="/courses">Browse courses</Link>
          <Link href="/play">Play chess</Link>
          <a href="#coaches">Meet the team</a>
        </div>
      </div>
      <figure className="relative">
        <div className="relative aspect-[5/4] overflow-hidden rounded-3xl bg-muted">
          <Image
            unoptimized
            fill
            priority
            src="/academy/15.webp"
            alt="Jananisree playing a tournament game"
            className="object-cover"
          />
        </div>
        <figcaption className="mt-3 text-sm text-muted-foreground">
          Jananisree Lokeshkumar · Under-7 state and national player
        </figcaption>
      </figure>
    </section>
  )
}

export function AcademyTeam() {
  return (
    <section id="about" className="scroll-mt-20 bg-muted/30">
      <div id="coaches" className="container scroll-mt-20 py-16">
        <h2 className="mb-8 text-4xl font-bold">Meet the coaching team</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {team.map(([photo, name, title, bio]) => (
            <article key={name}>
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-muted">
                <Image
                  unoptimized
                  fill
                  src={'/academy/' + photo + '.webp'}
                  alt={name}
                  className="object-cover object-top"
                />
              </div>
              <p className="mt-4 text-sm font-semibold text-primary">{title}</p>
              <h3 className="my-1 text-xl font-bold">{name}</h3>
              <p className="text-muted-foreground">{bio}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export function CoachingFees() {
  return (
    <section id="pricing" className="container scroll-mt-20 py-12">
      <h2 className="text-3xl font-bold">Coaching fees</h2>
      <p className="mt-3 text-muted-foreground">
        Both options include classes two days a week. Contact R. Vinodh for batch timings and
        availability.
      </p>
      <div className="my-6 grid gap-5 md:grid-cols-2">
        {[
          ['In person', '₹700', 'Choose from five locations in Tamil Nadu.'],
          ['Online worldwide', '₹2,000–₹7,000', 'For children and teens aged 4–17.'],
        ].map(([mode, fee, detail]) => (
          <div key={mode} className="rounded-2xl border bg-card p-6">
            <h3 className="font-semibold text-primary">{mode}</h3>
            <p className="my-2">
              <strong className="text-3xl">{fee}</strong> per month
            </p>
            <p>{detail}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-5 font-semibold underline underline-offset-4">
        <a href="tel:+919629223331">Call {academy.contact.phone}</a>
        <a href={'https://wa.me/' + academy.contact.whatsapp}>Ask on WhatsApp</a>
        <Link href="/plans#membership">Platform memberships</Link>
      </div>
    </section>
  )
}

export function Branches() {
  return (
    <section id="branches" className="container scroll-mt-20 py-12">
      <h2 className="text-3xl font-bold">Our five branches</h2>
      <ul className="my-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          'Neyveli Township · Ladies Club, Block 26',
          'Vadalur · Ragevenda City',
          'Neyveli · Arch Gate',
          'Mulli School',
          'Chidambaram · No. 8, Saradharam Building, Mai Kaval Street',
        ].map((branch, i) => (
          <li key={branch} className="border-t border-primary/50 pt-3">
            <span className="mb-2 block text-sm font-bold text-primary">0{i + 1}</span>
            {branch}
          </li>
        ))}
      </ul>
      <a className="underline underline-offset-4" href={academy.social.instagram}>
        Instagram @chanakkya_chess_academy
      </a>
    </section>
  )
}
