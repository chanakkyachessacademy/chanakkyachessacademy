# Chess academy improvements

## Coach workflow

Open **Coach → Students → Homework → Assign homework**. Add a batch, combine several batches or tick individual students. A student selected twice receives one assignment. Name a selection and choose **Save group** to reuse it in that browser on that device. Repeat with the next group to assign a harder position.

Choose **Import a board image** and select a PNG, JPEG or WebP cropped to the 64 squares. The browser compares each square with local chess symbols. Choose a piece or Erase and tap a square to correct it. Check board orientation, turn and castling rights before analysis. The existing FEN field can also be used directly.

Choose **Suggest solution with Stockfish**. Check the line, edit it if needed, then approve it. For strategic positions the suggestion starts with one move. Enter a longer legal sequence when needed.

Students play the moves on the homework board and select **Check moves**. They can enter both sides of a line. The app checks the approved sequence and evaluates alternative moves locally. Equal engine scores at the selected depth are a heuristic. Uncertain results go to the coach. **Submit answer** shares the explanation for review. The coach can see up to 100 checked attempts independently of edits to the answer.

## Tournaments

Open **Coach → Tournaments → Create student tournament**. Select up to 64 students or open registration. Choose an online or in-person tournament and review time controls and scoring. The coach publishes the first round when play should begin. Online players need linked academy accounts.

- Swiss pairs by score. Round Robin uses a rotation. The coach publishes subsequent rounds.
- Knockout draws trigger shorter replays. The coach records in-person results.
- Arena starts its timer when the first pairings are published. Available players are paired again as results arrive. No new pairings start after the deadline. Existing games can finish.
- Online results come from the game room. If walkovers are enabled, entering a manual online result closes that game. Refresh the standings page to see the latest scores.

## Play a Friend

After a player joins, connection setup has its own status. WebRTC carries the moves. The app validates each move against the saved board and writes the recovery copy before forwarding the move to the opponent. Play depends on both a database connection and a working peer connection. A temporary outage can delay a move. An unconfirmed move may have to be replayed.

Signed-in players can open **Dashboard → Resume Game** on another device. The new device takes control and the previous one becomes read-only. Guests depend on the original browser cookie. Timed games keep counting down during disconnects. If both players are offline, the result can be finalized when a player returns.

## Costs and boundaries

No new paid service, recognition API or external model download was added. The board templates use the installed react-chessboard pieces and local fonts. Stockfish runs in the browser. Hosting, connection checks and database reads and writes still consume resources. No production traffic or price benchmark was run.

Recognition works best with clearly cropped, conventional two-dimensional boards. Verify each import. Scans, skewed photographs, unusual piece designs and low contrast may need manual correction. Physical chessboard photos are outside this release. The connection uses STUN without a paid TURN relay. Direct connections may fail on restrictive networks.

The existing Stockfish.js 17.1 distribution identifies itself as GPLv3. The installed react-chessboard package identifies itself as MIT. Review the distribution materials and source availability before resale.

## Local verification

Tests used isolated MongoDB data. TypeScript and ESLint passed for the changes. Payload types and the admin import map were regenerated. The production webpack build completed in the isolated QA configuration and generated 80 static pages. Next reported compilation warnings without details. The empty build database triggered the expected sample puzzle fallback. No deployment or production data changes were made.

- The full integration suite passed 85 tests in 17 files. Two optional engine checks were skipped because the Maia network and external FIDE Dutch binary were unavailable.
- All nine existing frontend smoke tests passed in Chromium. The separate two-player test passed joining, moving, single and simultaneous refreshes, control transfer, resignation and reopening the result.
- A signed-in coach and student browser run passed synthetic colour and monochrome import, Stockfish mate suggestion, batch assignment, event publishing, dashboard recovery links, answer checking and submission.
- Database tests covered roster restrictions, solution privacy, attempts, feedback, stale control, duplicate moves, timeout and duplicate results for all four formats.
- Real customer images, separate physical devices, high concurrency and restrictive networks were not tested.

### Repeat the focused checks

Use a disposable database whose URL starts with `mongodb://127.0.0.1:27017/chess_qa_`. Set `NEXT_PUBLIC_SERVER_URL=http://localhost:3077`. Use the same local Payload secret and test database in both shells. Disable outbound mail and payment services for testing.

1. Start the local server with `pnpm exec next dev --webpack -p 3077`.
2. Run `pnpm exec tsx scripts/verify-academy-games.ts` in a second shell. This creates test accounts, homework and tournaments.
3. Set `QA_TARGET_ORIGIN=http://localhost:3077` and run `pnpm exec playwright test friend-recovery --project=chromium --reporter=list`. The Playwright config normally starts its own server on port 3000. To use the already running server alone, also set `PROD_URL=http://localhost:3077` in the test shell.
4. Run `pnpm exec vitest run --config vitest.config.mts tests/int/academy-games.int.spec.ts` for the isolated regression cases.

