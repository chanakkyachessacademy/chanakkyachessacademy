import { DEMO_MEDIA_MANIFEST } from './demo-media-manifest'
import fs from 'fs'
import path from 'path'
import type { Payload } from 'payload'
import { academyConfig } from '@/config/academy.config'

export function makeLexicalContent(paragraphs: Array<{ heading?: string; text: string }>) {
  const children: any[] = []
  for (const item of paragraphs) {
    if (item.heading) {
      children.push({
        type: 'heading',
        tag: 'h2',
        direction: 'ltr',
        format: '',
        indent: 0,
        version: 1,
        children: [
          {
            type: 'text',
            detail: 0,
            format: 0,
            mode: 'normal',
            style: '',
            text: item.heading,
            version: 1,
          },
        ],
      })
    }
    children.push({
      type: 'paragraph',
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
      children: [
        {
          type: 'text',
          detail: 0,
          format: 0,
          mode: 'normal',
          style: '',
          text: item.text,
          version: 1,
        },
      ],
    })
  }
  return {
    root: {
      type: 'root',
      direction: 'ltr' as const,
      format: '' as const,
      indent: 0,
      version: 1,
      children,
    },
  }
}

async function isValidMediaDoc(doc: any): Promise<boolean> {
  if (!doc || !doc.filename || !doc.filesize || doc.filesize < 1000) return false
  if (!doc.width || doc.width < 100) return false
  return true
}

export async function seedShowcaseMediaAndPolish(
  payload: Payload,
  ctxUsers: { adminId?: string; coachId?: string },
): Promise<void> {
  payload.logger.info('🎨 Ensuring Demo Media Assets, Showcase Visuals & Full Website Content...')

  // ----------------------------------------------------
  // 1. UPLOAD VERIFIED DEMO MEDIA ASSETS (S3-BACKED)
  // ----------------------------------------------------
  const mediaMap: Record<string, string> = {}

  for (const asset of DEMO_MEDIA_MANIFEST) {
    const absPath = path.resolve(asset.file)
    if (!fs.existsSync(absPath)) {
      payload.logger.warn(`  ⚠️ Missing local demo image: ${asset.file}`)
      continue
    }

    const expectedFilename = path.basename(absPath)
    const existing = await payload.find({
      collection: 'media',
      where: { filename: { equals: expectedFilename } },
      limit: 1,
    })

    if (existing.docs.length > 0) {
      const doc = existing.docs[0] as any
      if (await isValidMediaDoc(doc)) {
        mediaMap[asset.key] = doc.id
        continue
      }
      await payload.delete({ collection: 'media', id: doc.id, disableTransaction: true })
    }

    const created = await payload.create({
      collection: 'media',
      disableTransaction: true,
      filePath: absPath,
      data: { alt: asset.alt },
    })
    mediaMap[asset.key] = created.id
    payload.logger.info(`  + Uploaded media: ${expectedFilename}`)
  }

  // ----------------------------------------------------
  // 2. CATEGORIES FOR POSTS
  // ----------------------------------------------------
  const categoryDefs = [
    { title: 'Tactics & Strategy', slug: 'tactics-strategy' },
    { title: 'Opening Theory', slug: 'opening-theory' },
    { title: 'Endgame Mastery', slug: 'endgame-mastery' },
    { title: 'Tournament Prep', slug: 'tournament-prep' },
    { title: 'Coaching Insights', slug: 'coaching-insights' },
  ]
  const catMap: Record<string, string> = {}

  for (const cat of categoryDefs) {
    const existing = await payload.find({
      collection: 'categories',
      where: { slug: { equals: cat.slug } },
      limit: 1,
    })
    if (existing.docs.length > 0) {
      catMap[cat.slug] = existing.docs[0].id
    } else {
      const created = await payload.create({
        collection: 'categories',
        disableTransaction: true,
        data: cat,
      })
      catMap[cat.slug] = created.id
    }
  }

  // ----------------------------------------------------
  // 3. ACHIEVEMENTS (8 CLEAN, DEDUPLICATED, WITH MILESTONES)
  // ----------------------------------------------------
  const showcaseAchievements = [
    {
      title: 'National Under-15 Rapid Championship – Gold Medal',
      matchTitles: ['National Under-15 Rapid Championship – Gold Medal'],
      studentName: 'Aarav Mehta',
      milestone: 'National Gold • 8/9',
      description:
        'Aarav scored an undefeated 8/9 in the National Rapid Championship, defeating two FIDE Masters in the final rounds to clinch the overall Under-15 title.',
      date: new Date('2026-01-15').toISOString(),
      imageKey: 'ach-u15-gold',
    },
    {
      title: 'International Youth Online Blitz Winner',
      matchTitles: ['International Youth Online Blitz Winner'],
      studentName: 'Priya Nair',
      milestone: '1st Place • 140 Players',
      description:
        'Priya topped a 140-player international field in the 5+3 Blitz Arena with an unbeaten 11-game winning streak and 96% tactical accuracy.',
      date: new Date('2026-02-08').toISOString(),
      imageKey: 'ach-intl-blitz',
    },
    {
      title: 'Best Female Player Award – All India FIDE Open',
      matchTitles: ['Best Female Player Award – All India FIDE Open'],
      studentName: 'Ananya Sundaram',
      milestone: 'Best Female Player',
      description:
        'Ananya was honored with the Best Female Player trophy at the All India Open FIDE Tournament, defeating two Candidate Masters along the way.',
      date: new Date('2025-12-18').toISOString(),
      imageKey: 'ach-female-champion',
    },
    {
      title: 'State Under-14 Open Champion',
      matchTitles: ['State Under-14 Open Champion', 'Tamil Nadu State U-14 Open Champion 2024'],
      studentName: 'Arjun Kumar',
      milestone: 'State Champion • 7.5/8',
      description:
        'Arjun produced an emphatic 7.5/8 tournament performance, defeating three FIDE-rated contenders to secure the State Champion gold trophy.',
      date: new Date('2025-11-12').toISOString(),
      imageKey: 'ach-state-champion',
    },
    {
      title: 'National Amateur Chess Championship – Silver Medal',
      matchTitles: ['National Amateur Chess Championship – Silver Medal'],
      studentName: 'Priya Sharma',
      milestone: 'National Silver • U-1600',
      description:
        'Priya demonstrated remarkable tactical resilience, claiming the national 2nd prize in the Classical Under-1600 category with an unbeaten score of 6.5/8.',
      date: new Date('2025-10-24').toISOString(),
      imageKey: 'ach-national-silver',
    },
    {
      title: 'FIDE 1700 Rating Milestone Achieved',
      matchTitles: ['FIDE 1700 Rating Milestone Achieved'],
      studentName: 'Rahul Nair',
      milestone: '+88 ELO • FIDE 1700+',
      description:
        'Rahul gained +88 FIDE classical rating points over three consecutive open tournaments, officially crossing the FIDE 1700 benchmark.',
      date: new Date('2025-10-15').toISOString(),
      imageKey: 'ach-fide-rating',
    },
    {
      title: 'District Youth Festival 1st Place (6/6 Sweep)',
      matchTitles: ['District Youth Festival 1st Place (6/6 Sweep)', 'Madurai District Youth Festival 1st Place (6/6 Sweep)'],
      studentName: 'Kavin Siddharth',
      milestone: 'Perfect 6/6 Sweep',
      description:
        'Kavin clinched six clean victories in six rounds at the District Youth Championship, earning automatic selection to the state coaching camp.',
      date: new Date('2025-09-05').toISOString(),
      imageKey: 'ach-district-sweep',
    },
    {
      title: 'State Rapid Chess Olympiad Silver Medallist',
      matchTitles: ['State Rapid Chess Olympiad Silver Medallist'],
      studentName: 'Rohit Verma',
      milestone: 'Olympiad Silver',
      description:
        'Rohit showcased exemplary rook endgame technique and calm clock management, bagging the silver medal at the State Rapid Chess Olympiad.',
      date: new Date('2025-08-02').toISOString(),
      imageKey: 'ach-rapid-olympiad',
    },
  ]

  const allExistingAch = await payload.find({ collection: 'achievements', limit: 100 })
  const keptAchIds = new Set<string>()

  for (const ach of showcaseAchievements) {
    const mediaId = mediaMap[ach.imageKey]
    if (!mediaId) continue
    const matches = (allExistingAch.docs as any[]).filter((d) => ach.matchTitles.includes(d.title))

    if (matches.length > 0) {
      const primary = matches[0]
      await payload.update({
        collection: 'achievements',
        id: primary.id,
        disableTransaction: true,
        data: {
          title: ach.title,
          studentName: ach.studentName,
          milestone: ach.milestone,
          description: ach.description,
          date: ach.date,
          image: mediaId,
          isPublished: true,
        },
      })
      keptAchIds.add(primary.id)
      // Remove any duplicate entries for this achievement
      for (const dup of matches.slice(1)) {
        await payload.delete({ collection: 'achievements', id: dup.id, disableTransaction: true })
      }
    } else {
      const created = await payload.create({
        collection: 'achievements',
        disableTransaction: true,
        data: {
          title: ach.title,
          studentName: ach.studentName,
          milestone: ach.milestone,
          description: ach.description,
          date: ach.date,
          image: mediaId,
          isPublished: true,
        },
      })
      keptAchIds.add(created.id)
    }
  }

  // ----------------------------------------------------
  // 4. POSTS (6 RICH PUBLISHED ARTICLES WITH IMAGES & META)
  // ----------------------------------------------------
  const postDefs = [
    {
      title: '5 Tactical Patterns Every Junior Chess Player Must Master',
      slug: '5-tactical-patterns-every-junior-player-must-master',
      imageKey: 'post-tactical-patterns',
      categorySlugs: ['tactics-strategy'],
      excerpt: 'Build instant board vision with the five high-frequency tactical motifs—knight forks, pins, skewers, discovered attacks, and back-rank mates.',
      publishedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      paragraphs: [
        {
          heading: 'Why Pattern Recognition Wins Games',
          text: 'Before memorizing deep opening lines, every rising player should build instant recognition for core tactical motifs: forks, pins, skewers, discovered attacks, and back-rank mates. Strong tacticians spot these combinations in seconds because they have trained their eye on hundreds of clean patterns.',
        },
        {
          heading: '1. The Double Attack & Knight Fork',
          text: 'Knights leap over pieces and threaten multiple targets simultaneously without exposing themselves to the pieces they attack. Practicing 10 knight-fork puzzles daily rapidly sharpens board vision and eliminates missed winning shots.',
        },
        {
          heading: '2. Pins, Skewers & Deflection',
          text: 'Long-range pieces—bishops, rooks, and queens—dominate open files and diagonals. Whenever an opponent piece is guarding a vital square or king, look immediately for a pin, deflection sacrifice, or back-rank overload.',
        },
      ],
    },
    {
      title: 'How Engine Evaluation & Guided Coaching Accelerate Rating Growth',
      slug: 'how-engine-evaluation-and-coaching-accelerate-rating-growth',
      imageKey: 'post-engine-coaching',
      categorySlugs: ['coaching-insights', 'tactics-strategy'],
      excerpt: 'Turn every rapid or classical game into measurable rating progress by combining Stockfish 17.1 blunder detection with targeted coach feedback.',
      publishedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      paragraphs: [
        {
          heading: 'Turn Every Game into a Lesson',
          text: 'Playing rapid games without reviewing your mistakes leaves valuable rating points on the table. Combining Stockfish 17.1 evaluation with personalized coach commentary pinpoints not only what move slipped, but the strategic thought process behind it.',
        },
        {
          heading: 'Focus on Turning Points, Not Every Move',
          text: 'Instead of memorizing twenty engine moves, examine the two or three critical turning points where the evaluation swung significantly. Ask yourself which candidate moves you overlooked and what positional cue triggered the tactic.',
        },
        {
          heading: 'Build a Personal Mistake Journal',
          text: 'Tracking recurring habits—such as rushing in winning positions or neglecting king safety—allows your coach to assign targeted video masterclasses and custom puzzle drills that close leaks fast.',
        },
      ],
    },
    {
      title: 'Preparing Your Child for Their First Rated Tournament',
      slug: 'preparing-your-child-for-their-first-rated-tournament',
      imageKey: 'post-first-tournament',
      categorySlugs: ['tournament-prep'],
      excerpt: 'Practical checklists for parents and juniors covering clock discipline, notation sheets, round recovery, and calm over-the-board confidence.',
      publishedAt: new Date(Date.now() - 9 * 86400000).toISOString(),
      paragraphs: [
        {
          heading: 'Clock Discipline & Tournament Mindset',
          text: 'In over-the-board tournament chess, managing the digital clock and staying composed after a tough round matters just as much as tactical strength. Practice full 15+10 rapid and 30+30 classical sparring games in advance so pressing the clock becomes second nature.',
        },
        {
          heading: 'Notation & Touch-Move Confidence',
          text: 'Before event day, practice recording moves neatly on a scoresheet without rushing. Remind young players to sit on their hands while calculating so they avoid accidental touch-move slips.',
        },
        {
          heading: 'Post-Game Review Routine',
          text: 'Encourage young players to bring their scoresheets back to the academy and submit key rounds for structured coach review—celebrating brave fighting spirit regardless of the round score.',
        },
      ],
    },
    {
      title: 'Why Endgame Mastery Wins More Games Than Opening Tricks',
      slug: 'why-endgame-mastery-wins-more-games-than-opening-tricks',
      imageKey: 'post-endgame-mastery',
      categorySlugs: ['endgame-mastery'],
      excerpt: 'Convert small advantages with confidence by mastering the Lucena bridge, Philidor defense, king opposition, and passed pawn races.',
      publishedAt: new Date(Date.now() - 14 * 86400000).toISOString(),
      paragraphs: [
        {
          heading: 'Convert Advantages with Confidence',
          text: 'Most close tournament battles are decided in rook-and-pawn or minor-piece endgames. Knowing the Lucena bridge, Philidor defense, and key square opposition turns hard-fought draws into crisp wins—and rescues tough positions when defending down a pawn.',
        },
        {
          heading: 'Activate the King Early',
          text: 'Unlike the middlegame where the king hides safely behind castled pawns, the endgame transforms the king into a powerful fighting piece worth nearly four points in central activity.',
        },
        {
          heading: 'Rook Activity Over Passive Defense',
          text: 'Grandmasters repeat one golden endgame rule: keep your rooks active behind passed pawns. An active rook frequently compensates for a material deficit.',
        },
      ],
    },
    {
      title: 'Building a Solid Opening Repertoire: Italian Game vs Sicilian Defense',
      slug: 'building-a-solid-opening-repertoire-italian-vs-sicilian',
      imageKey: 'post-opening-repertoire',
      categorySlugs: ['opening-theory'],
      excerpt: 'How to choose an opening repertoire that teaches timeless piece harmony and central control rather than fragile trap memorization.',
      publishedAt: new Date(Date.now() - 19 * 86400000).toISOString(),
      paragraphs: [
        {
          heading: 'Play Ideas, Not Memorized Traps',
          text: 'A durable opening repertoire teaches you where your pieces belong and which pawn breaks drive your middlegame plan. The Italian Game develops knights and bishops toward the center swiftly while fighting naturally for d4.',
        },
        {
          heading: 'Counter-Attacking with the Sicilian Defense',
          text: 'When playing Black against 1.e4, the Sicilian (1...c5) immediately creates an asymmetrical pawn structure, fighting for the d4 square and inviting dynamic counterplay along the half-open c-file.',
        },
        {
          heading: 'Connect Openings to Your Middlegames',
          text: 'Pairing each opening setup with classic master games lets you transition seamlessly from move 10 into clear attacking and positional plans.',
        },
      ],
    },
    {
      title: 'Tournament Clock Management & Composure Under Pressure',
      slug: 'tournament-clock-management-and-composure',
      imageKey: 'post-clock-composure',
      categorySlugs: ['tournament-prep', 'coaching-insights'],
      excerpt: 'Avoid time trouble blunders with practical pacing checkpoints for rapid and classical tournaments.',
      publishedAt: new Date(Date.now() - 24 * 86400000).toISOString(),
      paragraphs: [
        {
          heading: 'Stop Burning Half Your Clock in the Opening',
          text: 'Many club players spend 40% of their time on moves 8 through 14 trying to recall exact theory, leaving only minutes for complex endgame tactics. Trust sound development principles and save deep calculation for critical turning points.',
        },
        {
          heading: 'The 3-Checkpoint Time Budget',
          text: 'Divide your game into opening, early middlegame, and conversion phases. Checking your remaining time every 10 moves prevents sudden time-scramble blunders when only seconds remain on the increment.',
        },
      ],
    },
  ]

  const postDocsBySlug: Record<string, any> = {}
  const authorIds = [ctxUsers.coachId || ctxUsers.adminId].filter(Boolean) as string[]

  for (const p of postDefs) {
    const heroId = mediaMap[p.imageKey]
    const catIds = p.categorySlugs.map((s) => catMap[s]).filter(Boolean)
    const content = makeLexicalContent(p.paragraphs)
    const existing = await payload.find({
      collection: 'posts',
      where: { slug: { equals: p.slug } },
      limit: 1,
    })

    const payloadData: any = {
      title: p.title,
      slug: p.slug,
      _status: 'published',
      publishedAt: p.publishedAt,
      authors: authorIds,
      categories: catIds,
      heroImage: heroId,
      content,
      meta: {
        title: `${p.title} | ${academyConfig.name}`,
        description: p.excerpt,
        image: heroId,
      },
    }

    if (existing.docs.length > 0) {
      postDocsBySlug[p.slug] = await payload.update({
        collection: 'posts',
        id: existing.docs[0].id,
        disableTransaction: true,
        data: payloadData,
        context: { disableRevalidate: true },
      })
    } else {
      postDocsBySlug[p.slug] = await payload.create({
        collection: 'posts',
        disableTransaction: true,
        data: payloadData,
        context: { disableRevalidate: true },
      })
    }
  }

  // Link relatedPosts cleanly across all 6 posts
  const allPostSlugs = Object.keys(postDocsBySlug)
  for (let i = 0; i < allPostSlugs.length; i++) {
    const slug = allPostSlugs[i]
    const doc = postDocsBySlug[slug]
    const rel1 = postDocsBySlug[allPostSlugs[(i + 1) % allPostSlugs.length]]?.id
    const rel2 = postDocsBySlug[allPostSlugs[(i + 2) % allPostSlugs.length]]?.id
    const relatedIds = [rel1, rel2].filter((id) => id && id !== doc.id)
    if (relatedIds.length > 0) {
      await payload.update({
        collection: 'posts',
        id: doc.id,
        disableTransaction: true,
        data: { relatedPosts: relatedIds },
        context: { disableRevalidate: true },
      })
    }
  }

  // ----------------------------------------------------
  // 5. COURSES (THUMBNAILS + RICH DESCRIPTIONS)
  // ----------------------------------------------------
  const courseUpdates = [
    {
      slugs: ['complete-tactical-mastery', 'complete-tactical-mastery-from-1200-to-1800'],
      imageKey: 'course-tactical-mastery',
      description: makeLexicalContent([
        {
          heading: 'Sharpen Your Tactical Calculation from 1200 to 1800',
          text: 'Master forcing move calculation, classic attacking sacrifices, deflection tactics, and practical conversion into winning endgames through structured coach-led modules.',
        },
      ]),
    },
    {
      slugs: ['foundations-of-chess', 'foundations-of-chess-pawn-to-king'],
      imageKey: 'course-foundations',
      description: makeLexicalContent([
        {
          heading: 'Build Unshakable Chess Fundamentals',
          text: 'Designed for ambitious beginners and junior players: learn rapid piece development, tactical forks and skewers, king safety, and essential checkmating patterns.',
        },
      ]),
    },
    {
      slugs: ['dynamic-opening-repertoire'],
      imageKey: 'course-opening-repertoire',
      description: makeLexicalContent([
        {
          heading: 'Play Dynamic, Confident Openings with White & Black',
          text: 'Build a complete tournament-ready opening repertoire around the Italian Game, Sicilian Najdorf & Dragon, and Queen’s Gambit structures.',
        },
      ]),
    },
    {
      slugs: ['grandmaster-endgames-calculation'],
      imageKey: 'course-grandmaster-endgames',
      description: makeLexicalContent([
        {
          heading: 'Master Tournament Endgames & Deep Calculation',
          text: 'Study the Lucena and Philidor rook endgames, minor-piece imbalances, prophylaxis, and World Championship game breakdowns.',
        },
      ]),
    },
  ]

  const existingCourses = await payload.find({ collection: 'courses', limit: 50 })
  for (const cu of courseUpdates) {
    const thumbId = mediaMap[cu.imageKey]
    if (!thumbId) continue
    const match = (existingCourses.docs as any[]).find((c) => cu.slugs.includes(c.slug))
    if (match) {
      await payload.update({
        collection: 'courses',
        id: match.id,
        disableTransaction: true,
        data: { thumbnail: thumbId, description: cu.description },
      })
    }
  }

  // ----------------------------------------------------
  // 6. TOURNAMENTS (DEDUPLICATE + BANNERS + DESCRIPTIONS)
  // ----------------------------------------------------
  const existingTournaments = await payload.find({ collection: 'tournaments', limit: 50 })
  const winterCupDup = (existingTournaments.docs as any[]).find((t) => t.slug === 'academy-winter-cup-2026')
  const winterChamp = (existingTournaments.docs as any[]).find((t) => t.slug === 'academy-winter-championship-2026')
  if (winterCupDup && winterChamp) {
    await payload.delete({ collection: 'tournaments', id: winterCupDup.id, disableTransaction: true })
  }

  const tourneyEnrich: Record<string, { imageKey: string; desc: string }> = {
    'tata-steel-masters-2026': {
      imageKey: 'tourney-tatasteel',
      desc: 'Follow annotated classical encounters from the prestigious Tata Steel Masters super-tournament in Wijk aan Zee, featuring World Champion Gukesh D.',
    },
    'academy-spring-championship-2026': {
      imageKey: 'tourney-academy-open',
      desc: 'Our flagship seasonal rapid Swiss tournament bringing together academy cohorts for rated tournament sparring, trophies, and coach game analysis.',
    },
    'academy-winter-championship-2026': {
      imageKey: 'academy-classroom',
      desc: 'Completed 5-round winter academy rapid championship with full standings, tiebreaks, and coach-reviewed student games.',
    },
    'district-rapid-open-2026': {
      imageKey: 'post-first-tournament',
      desc: 'Open district rapid championship welcoming junior and adult contenders across age categories with official standings and prizes.',
    },
  }

  for (const [slug, info] of Object.entries(tourneyEnrich)) {
    const tDoc = (existingTournaments.docs as any[]).find((t) => t.slug === slug)
    const bannerId = mediaMap[info.imageKey]
    if (tDoc && bannerId) {
      await payload.update({
        collection: 'tournaments',
        id: tDoc.id,
        disableTransaction: true,
        data: {
          bannerImage: bannerId,
          description: makeLexicalContent([{ text: info.desc }]),
        },
      })
    }
  }

  // ----------------------------------------------------
  // 7. VIDEO CLASSES (REAL WORKING YT URLS + CUSTOM THUMBNAILS)
  // ----------------------------------------------------
  const videoThumbByCategory: Record<string, string> = {
    opening: mediaMap['course-opening-repertoire'] || mediaMap['post-opening-repertoire'],
    tactics: mediaMap['course-tactical-mastery'] || mediaMap['post-tactical-patterns'],
    middlegame: mediaMap['post-tactical-patterns'] || mediaMap['academy-classroom'],
    strategy: mediaMap['post-engine-coaching'] || mediaMap['academy-classroom'],
    endgame: mediaMap['course-grandmaster-endgames'] || mediaMap['post-endgame-mastery'],
    analysis: mediaMap['tourney-tatasteel'] || mediaMap['post-engine-coaching'],
  }

  const verifiedYtByOrder: Record<number, { url: string; preview?: string }> = {
    1: { url: 'https://www.youtube.com/watch?v=DP9uUT3Kd-w', preview: 'https://www.youtube.com/watch?v=DP9uUT3Kd-w' },
    2: { url: 'https://www.youtube.com/watch?v=JuLYgClRe-Q', preview: 'https://www.youtube.com/watch?v=DP9uUT3Kd-w' },
    3: { url: 'https://www.youtube.com/watch?v=lEKwdDwnE90' },
    4: { url: 'https://www.youtube.com/watch?v=mfLWVoXogKo' },
    5: { url: 'https://www.youtube.com/watch?v=Xtty2zk3n9o', preview: 'https://www.youtube.com/watch?v=Xtty2zk3n9o' },
    6: { url: 'https://www.youtube.com/watch?v=yB7BmQ92kME' },
    7: { url: 'https://www.youtube.com/watch?v=eq7Cyw6TOj0' },
    8: { url: 'https://www.youtube.com/watch?v=LzvVKh7C3gs', preview: 'https://www.youtube.com/watch?v=Xtty2zk3n9o' },
    9: { url: 'https://www.youtube.com/watch?v=UOM88zZLL9A' },
    10: { url: 'https://www.youtube.com/watch?v=GIQx0UFTjPA' },
    11: { url: 'https://www.youtube.com/watch?v=v3XPmRIbono', preview: 'https://www.youtube.com/watch?v=Xtty2zk3n9o' },
    12: { url: 'https://www.youtube.com/watch?v=p4nPEpXldAM', preview: 'https://www.youtube.com/watch?v=p4nPEpXldAM' },
    13: { url: 'https://www.youtube.com/watch?v=yrdgbB_dhg0' },
    14: { url: 'https://www.youtube.com/watch?v=rnm7yXtx6yw' },
    15: { url: 'https://www.youtube.com/watch?v=3V5rVj4KwWk', preview: 'https://www.youtube.com/watch?v=3V5rVj4KwWk' },
    16: { url: 'https://www.youtube.com/watch?v=bNmyRpC0QEE', preview: 'https://www.youtube.com/watch?v=bNmyRpC0QEE' },
  }

  const allVideos = await payload.find({ collection: 'video-classes', limit: 50 })
  for (const v of allVideos.docs as any[]) {
    const thumbId = videoThumbByCategory[v.category] || mediaMap['course-tactical-mastery']
    const yt = verifiedYtByOrder[v.order]
    await payload.update({
      collection: 'video-classes',
      id: v.id,
      disableTransaction: true,
      data: {
        ...(thumbId ? { thumbnail: thumbId } : {}),
        ...(yt ? { youtubeUrl: yt.url, ...(yt.preview ? { previewYoutubeUrl: yt.preview } : {}) } : {}),
      },
    })
  }

  // ----------------------------------------------------
  // 8. HEADER & FOOTER GLOBALS CONSISTENCY
  // ----------------------------------------------------
  await payload.updateGlobal({
    slug: 'header',
    data: {
      navItems: [
        { link: { type: 'custom', label: 'Articles', url: '/posts' } },
        { link: { type: 'custom', label: 'Contact', url: '/contact' } },
      ],
    } as any,
    context: { disableRevalidate: true },
  })

  const currentFooter = (await payload.findGlobal({ slug: 'footer' })) as any
  const defaultFooterSections = [
    {
      title: 'Quick Links',
      links: [
        { link: { type: 'custom', url: '/', label: 'Home' } },
        { link: { type: 'custom', url: '/video-classes', label: 'Video Classes' } },
        { link: { type: 'custom', url: '/plans', label: 'Coaching Plans' } },
        { link: { type: 'custom', url: '/achievements', label: 'Student Achievements' } },
        { link: { type: 'custom', url: '/posts', label: 'Articles & Insights' } },
        { link: { type: 'custom', url: '/contact', label: 'Contact & Admissions' } },
      ],
    },
    {
      title: 'Chess Tools & Training',
      links: [
        { link: { type: 'custom', url: '/puzzles', label: 'Daily Puzzle & Tactics' } },
        { link: { type: 'custom', url: '/play', label: 'Live 1v1 Chess Sparring' } },
        { link: { type: 'custom', url: '/fen-converter', label: 'Board Editor & Analysis' } },
        { link: { type: 'custom', url: '/attendance', label: 'Attendance Portal' } },
      ],
    },
  ]

  const existingSections = Array.isArray(currentFooter?.sections) ? currentFooter.sections : []
  const updatedSections =
    existingSections.length >= 2
      ? existingSections.map((sec: any) => {
          if (sec?.title === 'Quick Links' && Array.isArray(sec.links)) {
            const existingUrls = new Set(sec.links.map((l: any) => l?.link?.url))
            const extra = [
              { link: { type: 'custom', url: '/posts', label: 'Articles & Insights' } },
              { link: { type: 'custom', url: '/contact', label: 'Contact & Admissions' } },
            ].filter((item) => !existingUrls.has(item.link.url))
            return { ...sec, links: [...sec.links, ...extra] }
          }
          return sec
        })
      : defaultFooterSections

  const defaultBottomLinks = [
    { link: { type: 'custom', url: '/terms', label: 'Terms of Service' } },
    { link: { type: 'custom', url: '/privacy', label: 'Privacy Policy' } },
    { link: { type: 'custom', url: '/refund-policy', label: 'Refund Policy' } },
    { link: { type: 'custom', url: '/login', label: 'Student Login' } },
    { link: { type: 'custom', url: '/register', label: 'Join Academy' } },
  ]

  await payload.updateGlobal({
    slug: 'footer',
    data: {
      description:
        currentFooter?.description ||
        academyConfig.about.description ||
        'Empowering the next generation of chess masters through expert guidance and strategic excellence.',
      sections: updatedSections,
      bottomLinks:
        Array.isArray(currentFooter?.bottomLinks) && currentFooter.bottomLinks.length > 0
          ? currentFooter.bottomLinks
          : defaultBottomLinks,
      copyrightText: `© ${new Date().getFullYear()} ${academyConfig.name}. All rights reserved.`,
      socialLinks: {
        facebook: academyConfig.social.facebook,
        twitter: academyConfig.social.twitter,
        instagram: academyConfig.social.instagram,
        youtube: academyConfig.social.youtube,
      },
    } as any,
    context: { disableRevalidate: true },
  })

  // ----------------------------------------------------
  // 9. CLEAN UP TEST DEBRIS & ORPHANED BROKEN MEDIA
  // ----------------------------------------------------
  const testBatchNames = ['Hidden Group', 'Endgames Group', 'Vitest Saturday Masterclass', 'Assigned cohort', 'Tactics Group']
  const allBatches = await payload.find({ collection: 'batches', limit: 100 })
  for (const b of allBatches.docs as any[]) {
    if (testBatchNames.includes(b.name)) {
      await payload.delete({ collection: 'batches', id: b.id, disableTransaction: true })
    }
  }

  const allUsers = await payload.find({ collection: 'users', limit: 200 })
  for (const u of allUsers.docs as any[]) {
    if (
      typeof u.email === 'string' &&
      (u.email.includes('_vitest_') ||
        u.email.startsWith('testuser_') ||
        u.email.startsWith('student_17') ||
        u.email.startsWith('coach_17'))
    ) {
      await payload.delete({ collection: 'users', id: u.id, disableTransaction: true })
    }
  }

  const testHw = await payload.find({
    collection: 'homework',
    where: { title: { equals: 'Explain the two-rook back-rank mate' } },
    limit: 20,
  })
  for (const hw of testHw.docs) {
    await payload.delete({ collection: 'homework', id: hw.id, disableTransaction: true })
  }

  // Delete old orphaned media docs that have no S3 object
  const legacyBrokenFilenames = ['coach-maheswaran.jpg', 'hero-chess.png', 'chess-coaching.png', 'about-chess.png', 'trophy.png', 'trophy.webp']
  const allMedia = await payload.find({ collection: 'media', limit: 100 })
  for (const m of allMedia.docs as any[]) {
    if (legacyBrokenFilenames.includes(m.filename)) {
      await payload.delete({ collection: 'media', id: m.id, disableTransaction: true })
      payload.logger.info(`  🗑️ Removed orphaned legacy media: ${m.filename}`)
    }
  }

  payload.logger.info('✅ Demo media assets, showcase achievements, posts, courses & cleanup complete!')
}
