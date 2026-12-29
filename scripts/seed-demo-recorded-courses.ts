import type { Payload } from 'payload'
import { makeLexicalContent } from '../src/endpoints/seed/seed-showcase-media'
import type { Course, VideoClass } from '../src/payload-types'

type RecordedLesson = {
  id: string
  title: string
  instructor: string
  summary: string
  seconds: number
  category: VideoClass['category']
}

type RecordedCourse = {
  slug: string
  title: string
  level: Course['level']
  about: string
  practice: string
  modules: { title: string; goal: string; lessons: RecordedLesson[] }[]
}

// Public creator uploads. Titles and lesson summaries below describe the curated curriculum.
const recordedCourses: RecordedCourse[] = [
  {
    slug: 'recorded-chess-foundations',
    title: 'Recorded Chess Foundations',
    level: 'beginner',
    about: 'Learn to develop your pieces, spot common forcing moves, and play simple endgames. Curated recordings from Saint Louis Chess Club and Robert Plunkett’s Chess Lab.',
    practice: 'After each lesson, replay one example on a board. Then play a slow game and note where you developed a piece with tempo or missed a tactic.',
    modules: [
      {
        title: 'Development and basic tactics',
        goal: 'Build a safe position out of the opening and recognize forks, pins, and skewers.',
        lessons: [
          {
            id: 'BziEbsci4F0', title: 'Opening decisions and move order',
            instructor: 'NM Jim McLaughlin · Saint Louis Chess Club', seconds: 2615, category: 'opening',
            summary: 'Compare similar openings to see how move order changes who gets the initiative. Pause at each divergence and choose your own developing move.',
          },
          {
            id: '6RQJ8AuIzAE', title: 'Spotting forks, pins, and skewers',
            instructor: 'Robert Plunkett’s Chess Lab', seconds: 288, category: 'tactics',
            summary: 'Distinguish three ways to attack two pieces or restrict a defender. Name the pattern before playing each example.',
          },
        ],
      },
      {
        title: 'First endgame positions',
        goal: 'Recognize when the game has moved into an endgame and decide where your king belongs.',
        lessons: [
          {
            id: 'YWh0XubB2aY', title: 'Recognizing the transition into the endgame',
            instructor: 'Alex Moellering · Saint Louis Chess Club', seconds: 3761, category: 'endgame',
            summary: 'Look at positions with fewer pieces and identify what has changed about king safety, pawn movement, and the value of familiar setups.',
          },
        ],
      },
    ],
  },
  {
    slug: 'recorded-middlegame-calculation',
    title: 'Middlegame Calculation and Planning',
    level: 'intermediate',
    about: 'Build a routine for choosing candidate moves, then apply it to an attacking pattern and a positional example. Curated recordings from Saint Louis Chess Club and Chessfactor.',
    practice: 'Write down two candidate moves before unpausing each example. In the final lesson, explain which weak squares might still matter after an exchange.',
    modules: [
      {
        title: 'Choose a move and build an attack',
        goal: 'Identify threats, compare candidates, and spot where a queen and bishop can work together.',
        lessons: [
          {
            id: 'Nf6Nhce5Cyk', title: 'A practical checklist for candidate moves',
            instructor: 'Alex Moellering · Saint Louis Chess Club', seconds: 3672, category: 'strategy',
            summary: 'Start by identifying the opponent’s threat. Compare several candidate moves and check for replies that could refute your plan.',
          },
          {
            id: 'p8xlK_Enz54', title: 'Attacking with a queen and bishop battery',
            instructor: 'IM Andrey Ostrovskiy · Chessfactor', seconds: 1080, category: 'middlegame',
            summary: 'Study how a queen and bishop coordinate along a diagonal. Identify the target and the defenders that must be moved or exchanged.',
          },
        ],
      },
      {
        title: 'Play against a lasting weakness',
        goal: 'Separate temporary targets from weak squares that can anchor a long-term plan.',
        lessons: [
          {
            id: 'Fx3_D72LATg', title: 'Targeting weak dark squares in Karpov–Polgar',
            instructor: 'IM Alex Astaneh · Chessfactor', seconds: 360, category: 'strategy',
            summary: 'Follow a master-game example to see how pressure on dark queenside squares can restrict the opponent before material is won.',
          },
        ],
      },
    ],
  },
  {
    slug: 'recorded-rook-endgame-technique',
    title: 'Rook Endgame Technique',
    level: 'advanced',
    about: 'Review rook activity and work through two essential rook-and-pawn positions, one for converting an advantage and one for defending. Curated recordings from Saint Louis Chess Club and Hanging Pawns.',
    practice: 'Set up Lucena and Philidor on a board. Play each position from both sides until you can explain why the rook belongs on its key square.',
    modules: [
      {
        title: 'Rook activity and conversion',
        goal: 'Compare rook activity in practical positions and learn the winning setup known as Lucena.',
        lessons: [
          {
            id: 'KhqslboBUug', title: 'Practical rook endgame fundamentals',
            instructor: 'NM Caleb Denby · Saint Louis Chess Club', seconds: 3165, category: 'endgame',
            summary: 'Review practical rook endings before studying the canonical positions. Pay attention to rook activity and the way king placement changes the evaluation.',
          },
          {
            id: 'VOVCZbJAdTU', title: 'Winning the Lucena position',
            instructor: 'Hanging Pawns', seconds: 754, category: 'endgame',
            summary: 'Learn how to use the rook as a shield against checks so the king can help its passed pawn promote.',
          },
        ],
      },
      {
        title: 'Defend with the Philidor setup',
        goal: 'Hold the draw by keeping the attacking king out and switching to checks at the right moment.',
        lessons: [
          {
            id: 'qftbzl1dZws', title: 'Holding the Philidor position',
            instructor: 'Hanging Pawns', seconds: 609, category: 'endgame',
            summary: 'Use the defending rook to bar the stronger king. When the pawn advances, reposition the rook to give checks from behind.',
          },
        ],
      },
    ],
  },
]

export async function seedDemoRecordedCourses(payload: Payload) {
  const context = { isSeeding: true, disableRevalidate: true }
  for (const [courseIndex, course] of recordedCourses.entries()) {
    const modules: NonNullable<Course['modules']> = []
    let lessonIndex = 0
    let seconds = 0
    for (const module of course.modules) {
      const lessons: string[] = []
      for (const video of module.lessons) {
        const youtubeUrl = `https://www.youtube.com/watch?v=${video.id}`
        const { docs: [existing] } = await payload.find({
          collection: 'video-classes', depth: 0, limit: 1,
          where: { title: { equals: video.title }, youtubeUrl: { equals: youtubeUrl } },
        })
        const record = existing ?? await payload.create({
          collection: 'video-classes', context,
          data: {
            title: video.title, coach: video.instructor, description: video.summary, youtubeUrl,
            difficulty: course.level, category: video.category, duration: Math.round(video.seconds / 60),
            isPublished: true, isPremium: false, order: -90 + courseIndex * 3 + lessonIndex,
          },
        })
        lessons.push(record.id)
        lessonIndex++
        seconds += video.seconds
      }
      modules.push({ moduleTitle: module.title, moduleDescription: module.goal, lessons })
    }

    const { docs: [existing] } = await payload.find({
      collection: 'courses', where: { slug: { equals: course.slug } }, depth: 0, limit: 1,
    })
    if (!existing) await payload.create({
      collection: 'courses', context,
      data: {
        slug: course.slug, title: course.title, level: course.level, isPublished: true, isPremium: false,
        estimatedHours: Math.round(seconds / 360) / 10, order: -10 + courseIndex, modules,
        description: makeLexicalContent([{ text: course.about }, { heading: 'Practice after watching', text: course.practice }]),
      },
    })
  }
}
