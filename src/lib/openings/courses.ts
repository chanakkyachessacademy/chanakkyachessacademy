import { parseChapter, type Book } from './study'
type Lesson = [string, string, string, string]
const courses: [string, Lesson[]][] = [
  [
    'Beginner · First ten moves',
    [
      [
        'Fight for the centre',
        'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O',
        'Control the centre and develop with threats. After both knights come out, aim the bishop at f7.',
        'Which knight attacks e5?',
      ],
      [
        'Protect your king',
        'd4 d5 Nf3 Nf6 e3 e6 Bd3 Bd6 O-O O-O',
        'Castling moves the rook towards the centre. Notice how the e-pawn move cleared a path for each bishop.',
        'Move the king two squares towards the rook once the path is clear.',
      ],
      [
        'Two pawns together',
        'e4 e5 Nf3 Nc6 c3 Nf6 d4',
        'Prepare d4 with a pawn on c3. Check whether the opponent can capture e4 before you push.',
        'Which pawn supports d4 from the c-file?',
      ],
      [
        'Defend against Scholar’s Mate',
        'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6',
        'Defend e5 before chasing the queen. Block the second threat to f7 with development.',
        'After Qf3 put a knight between the queen and f7.',
      ],
      [
        'Why king safety matters',
        'f3 e5 g4 Qh4#',
        'A warning line. Moving both kingside pawns leaves the diagonal to e1 open. Play Black to deliver mate.',
        'The queen can reach the h-file in one move.',
      ],
      [
        'Assessment · Four Knights',
        'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O',
        'Find a natural square for each knight before moving the same piece twice.',
        'Develop towards the centre.',
      ],
    ],
  ],
  [
    'Elementary · Italian workshop',
    [
      [
        'Italian crossroads',
        'e4 e5 Nf3 Nc6 Bc4 {Watch f7. [%cal Gc4f7]} Bc5 (Nf6 {Attacks e4.} d3 Bc5 O-O) c3 Nf6 d4',
        'Compare the bishop development with the Two Knights. Switch branches after Bc4.',
        'Look for the bishop diagonal to f7.',
      ],
      [
        'Quiet Italian',
        'e4 e5 Nf3 Nc6 Bc4 Bc5 d3 Nf6 O-O d6 c3 O-O Re1',
        'Keep e4 defended and prepare a later d4. The rook backs the e-pawn.',
        'Use the d-pawn to support e4.',
      ],
      [
        'Open centre',
        'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2',
        'After the centre opens, answer check by developing a piece.',
        'Interpose the bishop from c1.',
      ],
      [
        'Two Knights · active defence',
        'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5',
        'Black interrupts the attack on f7. The knight goes to the rim with tempo against the bishop.',
        'Strike in the centre before moving the knight.',
      ],
      [
        'Evans Gambit',
        'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4',
        'Trade a pawn for time. The c-pawn attacks the bishop and prepares a central advance.',
        'Offer the b-pawn.',
      ],
      [
        'Scotch alternative',
        'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3',
        'Open the centre before committing the bishop. Defend the knight while developing.',
        'Recapture with the knight.',
      ],
      [
        'Trap · Légal pattern',
        'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#',
        'A tactical example against careless defence. Verify the mate before offering a queen.',
        'The last knight check covers e7.',
      ],
    ],
  ],
  [
    'Intermediate · Black against e4',
    [
      [
        'Sicilian crossroads',
        'e4 c5 Nf3 d6 (Nc6 d4 cxd4 Nxd4) (e6 d4 cxd4 Nxd4) d4 cxd4 Nxd4 Nf6 Nc3',
        'The c-pawn trades for a central pawn. Black can later use the half-open c-file.',
        'Attack e4 before White can play c4.',
      ],
      [
        'Najdorf',
        'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3',
        'Control b5 before expanding. Watch the d5 square after the e-pawn advances.',
        'A rook pawn move takes b5 away.',
      ],
      [
        'Dragon',
        'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7',
        'Develop the dark bishop on the long diagonal. Check the defence of d6.',
        'Make room on g7.',
      ],
      [
        'French Advance',
        'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6',
        'Attack the base of the pawn chain at d4. The queen also pressures b2.',
        'Find a queen move that attacks two pawns.',
      ],
      [
        'French Exchange',
        'e4 e6 d4 d5 exd5 exd5 Bd3 Nf6 Nf3 Bd6',
        'Symmetry leaves both sides free to develop. Decide where each bishop belongs.',
        'Recapture with the e-pawn.',
      ],
      [
        'Caro-Kann Advance',
        'e4 c6 d4 d5 e5 Bf5 Nf3 e6',
        'Activate the light bishop before building the pawn wall.',
        'Move the c8 bishop outside the chain.',
      ],
      [
        'Caro-Kann Classical',
        'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6',
        'Develop with tempo against the central knight. Keep a retreat square.',
        'Attack e4 from f5.',
      ],
    ],
  ],
  [
    'Advanced · Queen pawn structures',
    [
      [
        'Queen’s Gambit',
        'd4 d5 c4 e6 (c6 Nf3 Nf6) (dxc4 Nf3 Nf6 e3) Nc3 Nf6 Bg5 Be7',
        'Compare accepting the pawn with reinforcing d5. Ask which bishop stays inside the chain.',
        'Pressure d5 with the c-pawn.',
      ],
      [
        'Carlsbad structure',
        'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 O-O Bd3',
        'A future b4–b5 can create a weakness on c6. Develop first.',
        'Trade the c-pawn for the d-pawn.',
      ],
      [
        'London System',
        'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2',
        'Place the bishop outside the pawn triangle. Keep the option of e4.',
        'The b1 knight can support e4.',
      ],
      [
        'Slav Defence',
        'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5',
        'White discourages b5. Black uses the moment to develop the light bishop.',
        'Secure the pawn chain with c6.',
      ],
      [
        'King’s Indian',
        'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5',
        'Allow a broad white centre and challenge it after castling.',
        'Prepare a central break with d6.',
      ],
      [
        'Nimzo-Indian',
        'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5',
        'Pin the c3 knight to slow e4. Weigh doubled pawns against the bishop pair.',
        'Pin before White can build a broad centre.',
      ],
      [
        'Grünfeld',
        'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7',
        'The g7 bishop attacks the pawn centre. Prepare c5 to add pressure.',
        'Challenge d4 immediately.',
      ],
    ],
  ],
  [
    'Tournament · Prepare for surprises',
    [
      [
        'English · symmetrical',
        'c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 Nf6 O-O O-O',
        'Study how d4 would change the symmetrical structure. Check the long diagonal before breaking.',
        'Fianchetto the king bishop.',
      ],
      [
        'Réti move order',
        'Nf3 d5 c4 e6 (dxc4 e3 Nf6 Bxc4) g3 Nf6 Bg2',
        'Delay the d-pawn. Compare taking c4 with holding the centre.',
        'Pressure d5 from the flank.',
      ],
      [
        'Catalan',
        'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O',
        'Use the bishop to pressure the queenside. Consider the cost of recovering a pawn on c4.',
        'Develop the bishop to g2.',
      ],
      [
        'Petroff',
        'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5',
        'Chase the knight before recovering the pawn. Check the open e-file for tactics.',
        'Black inserts d6.',
      ],
      [
        'Ruy Lopez · Berlin',
        'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8',
        'When queens leave, losing castling rights matters less. Compare pawn majorities and the bishop pair.',
        'Use d4 to attack the centre.',
      ],
      [
        'Model game · Morphy, Paris 1858',
        'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#',
        'Watch how White activates every piece before the final sacrifices. Pause at move 16 to calculate mate.',
        'Deflect the knight with a queen check.',
      ],
    ],
  ],
]
export function curriculum(): Book[] {
  return courses.map(([title, rows]) => ({
    title,
    chapters: rows.map(([name, line, note, hint]) => {
      const ch = parseChapter(name, line)
      ch.root.note = note
      ch.root.hint = hint
      return ch
    }),
  }))
}
