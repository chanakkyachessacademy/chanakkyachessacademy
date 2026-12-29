import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { academyConfig } from '@/config/academy.config'

export async function seedGamesAndTournaments() {
  const payload = await getPayload({ config: configPromise })

  // Check if games already exist
  const existingGames = await payload.find({
    collection: 'games',
    limit: 1,
  })

  if (existingGames.totalDocs > 0) {
    console.log('Games collection already contains data. Skipping seed.')
    return
  }

  console.log('Seeding initial Tournaments and Games...')

  // 1. Create Tata Steel Masters Tournament
  const tataSteel = await payload.create({
    collection: 'tournaments',
    data: {
      name: 'Tata Steel Masters 2026',
      slug: 'tata-steel-masters-2026',
      category: 'popular_tournament',
      type: 'super_tournament',
      format: 'classical',
      location: 'Wijk aan Zee, Netherlands',
      startDate: new Date('2026-01-16').toISOString(),
      endDate: new Date('2026-02-01').toISOString(),
      isFeatured: true,
      externalLink: 'https://tatasteelchess.com',
    },
  })

  // 2. Create Academy Winter Cup Tournament
  const academyCup = await payload.create({
    collection: 'tournaments',
    data: {
      name: 'Academy Winter Championship 2026',
      slug: 'academy-winter-championship-2026',
      category: 'student_tournament',
      type: 'academy_championship',
      format: 'rapid',
      location: `${academyConfig.name} & Online`,
      startDate: new Date('2026-02-10').toISOString(),
      endDate: new Date('2026-02-15').toISOString(),
      isFeatured: true,
    },
  })

  // 3. Tata Steel Game 1: Gukesh D vs Ding Liren
  const gukeshPgn = `[Event "Tata Steel Masters 2026"]
[Site "Wijk aan Zee NED"]
[Date "2026.01.20"]
[Round "5"]
[White "Gukesh D"]
[Black "Ding Liren"]
[Result "1-0"]
[WhiteElo "2794"]
[BlackElo "2745"]
[WhiteTitle "GM"]
[BlackTitle "GM"]
[ECO "E04"]
[Opening "Catalan Opening: Open Defense"]

1. d4 Nf6 2. c4 e6 3. Nf3 d5 4. g3 dxc4 5. Bg2 a6 6. O-O Nc6 7. e3 Rb8 8. Nfd2 Qd7 9. Nxc4 b5 10. Ncd2 Bb7 11. Nb3 Bd6 12. Nc3 O-O 13. e4 e5 14. d5 Ne7 15. Bg5 Ne8 16. Na5 Ba8 17. Rc1 h6 18. Be3 f5 19. exf5 Nxf5 20. Ne4 Nxe3 21. fxe3 Rxf1+ 22. Bxf1 Qf7 23. Nc6 Bxc6 24. Rxc6 a5 25. Bh3 Kh8 26. Be6 Qg6 27. Qf3 Nf6 28. Bf5 Qf7 29. Nxd6 cxd6 30. Rxd6 Qc7 31. Rc6 Qd8 32. Be6 e4 33. Qf5 b4 34. d6 a4 35. d7 1-0`

  await payload.create({
    collection: 'games',
    data: {
      title: 'GM Gukesh D vs GM Ding Liren (1-0)',
      gameType: 'popular_tournament',
      tournament: tataSteel.id,
      round: '5',
      datePlayed: new Date('2026-01-20').toISOString(),
      result: '1-0',
      eco: 'E04',
      openingName: 'Catalan Opening: Open Defense',
      pgn: gukeshPgn,
      isFeatured: true,
      keyThemes: ['opening_novelty', 'piece_activity', 'attacking_king'],
      white: {
        name: 'Gukesh D',
        fideTitle: 'GM',
        rating: 2794,
      },
      black: {
        name: 'Ding Liren',
        fideTitle: 'GM',
        rating: 2745,
      },
    },
  })

  // 4. Student Game 1: Aarav Sharma vs Kavya Patel
  const studentPgn = `[Event "Academy Winter Championship 2026"]
[Site "${academyConfig.name}"]
[Date "2026.02.12"]
[Round "3"]
[White "Aarav Sharma"]
[Black "Kavya Patel"]
[Result "1-0"]
[WhiteElo "1640"]
[BlackElo "1590"]
[ECO "C50"]
[Opening "Italian Game: Giuoco Pianissimo"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. d3 Nf6 5. O-O d6 6. c3 a6 7. a4 Ba7 8. Re1 O-O 9. h3 h6 10. Nbd2 Re8 11. Nf1 Be6 12. Bxe6 Rxe6 13. Ng3 d5 14. Qc2 Qd7 15. b4 Rae8 16. Nf5 dxe4 17. dxe4 Ne7 18. N3h4 Ng6 19. Nxg6 fxg6 20. Ne3 Rd6 21. Nc4 Rd3 22. Be3 Bxe3 23. Nxe3 Rd2 24. Qb3+ Kh7 25. Nc4 Rd3 26. Rad1 Rxd1 27. Rxd1 Qc6 28. f3 Nh5 29. Ne3 Nf4 30. Nd5 Ne6 31. a5 Qb5 32. c4 Qc6 33. c5 Nd4 34. Qc4 Qd7 35. f4 c6 36. fxe5 Nf3+ 37. gxf3 Qxh3 38. Qf1 Qg3+ 39. Qg2 Qxe5 40. Ne3 Qc3 41. Qd2 Qe5 42. Ng4 Qg3+ 43. Qg2 Qf4 44. Rd7 h5 45. Qh2 Qxf3 46. Nf2 Rf8 47. Qg2 Qe3 48. Rd6 g5 49. Rd3 Qe1+ 50. Qf1 Qxb4 51. Qe2 g4 52. Qe3 Qxa5 53. Rd7 Qa1+ 54. Kg2 Qe5 55. Rxb7 Rf3 56. Qd2 Qg3+ 57. Kf1 Qh3+ 58. Ke1 Qg2 59. Rxg7+ Kxg7 60. Qg5+ Kf7 61. Qxh5+ Ke7 62. Qe5+ Kf7 63. Qc7+ Kg8 64. Qd8+ Kf7 65. Qd7+ Kg8 66. Qxg4+ Qxg4 67. Nxg4 Rf4 68. Nf2 a5 69. Ke2 a4 70. Ke3 Rxf2 1-0`

  await payload.create({
    collection: 'games',
    data: {
      title: 'Aarav Sharma vs Kavya Patel (1-0)',
      gameType: 'student_game',
      tournament: academyCup.id,
      round: '3',
      datePlayed: new Date('2026-02-12').toISOString(),
      result: '1-0',
      eco: 'C50',
      openingName: 'Italian Game: Giuoco Pianissimo',
      pgn: studentPgn,
      isFeatured: true,
      keyThemes: ['tactical_brilliancy', 'piece_activity', 'attacking_king'],
      white: {
        name: 'Aarav Sharma',
        fideTitle: 'None',
        rating: 1640,
      },
      black: {
        name: 'Kavya Patel',
        fideTitle: 'None',
        rating: 1590,
      },
    },
  })

  console.log('Seeding completed successfully!')
}
