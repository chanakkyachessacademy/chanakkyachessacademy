import styles from './academy.module.css'
import { StudentSpotlight, TrialRequest } from './academy-feature'
import { MapPin, Globe2, CalendarDays } from 'lucide-react'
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

const branchNames = [
  'Neyveli Township · Ladies Club, Block 26',
  'Vadalur · Ragevenda City',
  'Neyveli · Arch Gate',
  'Mulli School',
  'Chidambaram · No. 8, Saradharam Building, Mai Kaval Street',
]

export function AcademyHero() {
  return (
    <section id="home" className={styles.hero}>
      <div className={'container ' + styles.layout}>
        <div>
          <p className={styles.eyebrow}>Tamil Nadu · Online worldwide</p>
          <h1 className={styles.title}>
            Chanakkya <em>Chess Academy</em>
          </h1>
          <p className="max-w-lg text-base leading-relaxed text-muted-foreground md:text-lg">
            Learn with FIDE Master{' '}
            <strong className="font-semibold text-foreground">{academy.coach.name}</strong> and our
            coaching team. Join one of five branches or learn online from anywhere, ages 4–17.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <TrialRequest branches={branchNames} />
            <a href="#pricing" className={styles.outline}>
              Classes &amp; fees
            </a>
          </div>
          <nav
            aria-label="Academy shortcuts"
            className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-muted-foreground"
          >
            <a href="#coaches" className="hover:text-primary">
              Meet the team
            </a>
            <Link className="hover:text-primary" href="/courses">
              Courses
            </Link>
            <Link className="hover:text-primary" href="/play">
              Play chess
            </Link>
          </nav>
        </div>
        <StudentSpotlight />
      </div>
    </section>
  )
}

export function AcademyTeam() {
  return (
    <section id="about" className="scroll-mt-20 bg-muted/30">
      <div id="coaches" className="container scroll-mt-20 py-16">
        <p className={styles.eyebrow}>Our coaches</p>
        <h2 className={styles.heading}>Meet the coaching team</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {team.map(([photo, name, title, bio]) => (
            <article key={name} className="grid grid-cols-[30%_1fr] items-center gap-4 sm:block">
              <div>
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border bg-muted">
                  <Image
                    unoptimized
                    fill
                    src={'/academy/' + photo + '.webp'}
                    alt={name}
                    className="object-cover object-top"
                  />
                </div>
              </div>
              <div>
                <p className="sm:mt-4 text-sm font-semibold text-primary">{title}</p>
                <h3 className="my-1 text-lg font-bold">{name}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{bio}</p>
              </div>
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
      <p className={styles.eyebrow}>Twice a week</p>
      <h2 className={styles.heading}>Coaching fees</h2>
      <p className="mt-3 text-muted-foreground">
        Contact R. Vinodh for batch timings and availability.
      </p>
      <div className="my-6 grid gap-5 md:grid-cols-2">
        {[
          ['In person', '₹700', 'Choose from five locations in Tamil Nadu.'],
          ['Online worldwide', '₹2,000–₹7,000', 'For children and teens aged 4–17.'],
        ].map(([mode, fee, detail]) => (
          <div key={mode} className="relative rounded-2xl border bg-card p-6 md:p-8">
            <div className="absolute right-4 top-3 rounded-full bg-primary/10 p-2 text-primary">
              {mode === 'In person' ? <MapPin size={21} /> : <Globe2 size={21} />}
            </div>
            <h3 className="font-semibold text-primary">{mode}</h3>
            <p className="my-2">
              <strong className="text-2xl lg:text-3xl">{fee}</strong> per month
            </p>
            <p className="text-muted-foreground">{detail}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-5 font-semibold underline underline-offset-4">
        <a href="tel:+919629223331">Call {academy.contact.phone}</a>
        <a href={'https://wa.me/' + academy.contact.whatsapp}>Ask on WhatsApp</a>
        <Link href="/dashboard/book-session" className="inline-flex items-center gap-2">
          <CalendarDays size={17} />
          Book private coaching
        </Link>
        <Link href="/plans#membership">Platform memberships</Link>
      </div>
    </section>
  )
}

export function Branches() {
  return (
    <section id="branches" className="container scroll-mt-20 py-12">
      <p className={styles.eyebrow}>Tamil Nadu</p>
      <h2 className={styles.heading}>Our five branches</h2>
      <ul className="my-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {branchNames.map((branch) => (
          <li
            key={branch}
            className="flex items-start gap-3 rounded-xl bg-muted/40 p-4 text-sm font-medium"
          >
            <span className="mb-2 block text-sm font-bold text-primary">
              <MapPin size={18} />
            </span>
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
