# Live classroom improvement plan

## Implementation and verification notes

- Local lesson plans use the coach's IndexedDB scope. Up to 30 plans of 80 steps each. Export before clearing data. Replays store the most recent 200 changed board positions, without audio, video or arrows. Reopening a class starts a new session.
- Pair practice is untimed, uses typed moves and runs inside the session instead of creating public rooms. Pairs are based on first joins, so verify attendance before starting. Students can play up to eight plies per typed puzzle line and coaches can specify up to five alternatives. The coach decides where a game mistake occurred.
- Publish or update recaps explicitly. Each attendee has one private record per session. Review covers up to 80 previous questions plus the current one. The latest 12 reports are shown. An attendee's first join is not their full duration.
- Local verification: Chromium coach, WebKit student, local MongoDB. The default runner signs in through the forms. QA_CLASSROOM_API_LOGIN=1 uses the same login endpoint in each browser's isolated request context for repeat runs. The completed regression used this option. WebKit logged access-control messages during navigation and reload. Subsequent authorised board reads and writes passed.
- See test-results/live-room.json, test-results/classroom-recaps.json, and test-results/classroom-load.json. The 100-seat synthetic session run completed the answer burst in 311 ms with a 116 ms p95 session read. These figures exclude HTTP middleware, network, rendering and conferencing. They are not a production capacity guarantee.
- Manual follow-up: real provider imports, conferencing, hosted realtime latency, multi-device paired UI and the complete accessibility checklist in TEST_GUIDE.md.


Goal: let a coach prepare one lesson, teach it to ten weekend batches and give each student useful follow-up without repeating administrative work.

## Starting point

Reviewed the classroom components, board refresh logic and TEST_GUIDE.md. The current workflow includes local puzzles and games, PGN navigation, free setup, arrows, private preview, automatic sharing, board handoff, first-join attendance, timed single-move questions, rankings and unfinished puzzle homework. Preserve these. This is a code and documentation review, not a live benchmark.

## Competitor evidence and decisions

| Reference | What to learn | Decision |
|---|---|---|
| [Chesslang Classroom](https://chesslang.com/features/live-classroom) | Live answers, class activities and a closing summary with attendance, games and notes | Make the answer overview and recap part of teaching |
| [Chess.com Classroom](https://support.chess.com/en/articles/8708915-how-do-i-use-classroom-on-chess-com) | Multiple games and control by colour | Queue positions and let a coach limit a student's turn |
| [Lichess Studies](https://lichess.org/study) and [interactive chapters](https://lichess.org/forum/general-chess-discussion/how-do-i-make-a-study-interactive) | Divide a topic into teachable chapters | Give each lesson step a title, position and optional prompt |

## Release 1 — Make the next class easier

1. **Reusable lesson queue.** In lesson-library.tsx and lesson-panel.tsx, let coaches add a saved puzzle, game at a specific ply or current diagram. Reorder, name, duplicate and resume a lesson. Snapshot the position so replacing a PGN cannot change tomorrow's lesson. Keep teacher notes and solutions private. Start a new batch with fresh scores, control and attendance. Store by coach and academy in IndexedDB. Provide export/import, version validation and a browser-only storage warning.
2. **Board-first controls.** In classroom-board.tsx keep the board visible with Preview / Live / Reconnecting labelled in text. Show Share, Ask, Next and Take back when applicable. Next always previews privately and disables auto-share. On phones use a collapsible tray and tap-to-move. Keep meeting access visible. Support keyboard navigation without capturing keystrokes inside fields.
3. **Answer overview.** Derive submitted, waiting and correct totals from the current round. Show the coach common moves with counts and a private list of students needing help. Freeze the round roster or identify late arrivals separately. First join does not prove current presence. Allow anonymous review after closing. Never send private notes or solutions to students during a round.

Exit test: prepare five positions, refresh, reuse with two batches and check no answers, names or scores cross over. Target two actions from a loaded position to sharing it. Test with two students, one late and one reconnecting.

## Release 2 — Reduce follow-up work

4. **Class recap.** On End class, draft a recap from shared positions, first joins, attempts, common mistakes and existing homework. Coach edits notes and explicitly publishes. Store one compact recap per session with idempotent saves. Students and linked guardians see only their own results and shared notes. Keep attendance corrections in the existing attendance workflow. No automatic external messages.
5. **Teaching tools.** Add White only, Black only and one-move handoff with server-side enforcement. Add raise hand, slower and understood as rate-limited signals cleared on dismissal. Next, support multiple accepted moves and short forced lines with server-side scoring. Do not score incomplete diagrams.

Exit test: replay stale requests after control is revoked, double-click Finish, refresh and verify one recap and homework assignment. Test unrelated accounts cannot read or edit the session.

## Release 3 — Pilot before expanding

6. Offer a position from an assigned student's synced game when move data is available. Confirm permission and remove player details before sharing. Fall back to local PGN when only activity totals exist.
7. Pilot paired practice using existing game rooms. Coach sees status cards and opens one board at a time. Add board-only replay from shared positions if requested. Defer cloud recording and hosted group video until usage and budget are known.

## Cost and reliability gates

- Measure before rollout. At a three-second fallback interval, 100 continuously visible student tabs produce about 120,000 refresh cycles per hour. At 30 seconds that is 12,000. These are cycles, not billed requests. Measure API calls, bytes, database reads and latency separately.
- Keep active play responsive. Use existing realtime events when connected, back off idle or failing requests with jitter, resync immediately on focus or reconnect and ignore stale revisions. Never poll once per student from the coach dashboard.
- Keep external Meet links available. No mandatory video service, AI subscription, background cron or new infrastructure in release 1. [Vercel Hobby](https://vercel.com/pricing) is for personal, non-commercial use. Budget commercial hosting separately.
- Extend scripts/walkthrough/live-room-check.ts using local MongoDB and isolated coach/student sessions. Check 390, 768 and 1440 px, keyboard operation, slow networks, offline recovery and invalid imports. Load-test locally with 10, 30 and 100 simulated students. Target p95 shared move visibility within two seconds with realtime connected. Record actual results before promising capacity.
- Pilot with two coaches over one weekend. Compare preparation time, missed answers and time to assign homework against the previous weekend. Prioritise the next release using observed friction.
