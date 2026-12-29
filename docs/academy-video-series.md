# Academy video production queue

Work in priority order. Save progress in client-academy-demo/series/NN/status.md with date, build, state, evidence paths, defects and next action. Missing status means untested. Resume unfinished work. Skip a blocked episode only after documenting the exact dependency and trying safe fixes. Revisit resolved blockers first. Never overwrite earlier demos.

| ID | Minutes | Audience | Required demonstration and checks |
|---|---|---|---|
| 01 | 6–8 | Owners | Student registration and admission. Follow one enquiry through enrolment, guardian link, branch, batch and coach assignment to first student login. Check duplicate prevention. |
| 02 | 6–8 | Owners and admins | Fee collection and WhatsApp reminders. Reconcile dues, consent, sandbox reminder status, payment and receipt. Verify suppression after payment and opt-out. |
| 03 | 5–6 | Coaches and admins | Attendance and leave. Request leave, review it, mark the roster, correct a mark and compare student history. |
| 04 | 5–7 | Parents and owners | Parent dashboard and progress reports. Verify guardian access, compare coach records with the report and deny unrelated families. |
| 05 | 7–9 | Coaches and students | Chess game analysis and feedback. Submit a game, replay key moves, annotate a variation and reopen feedback as the student. |
| 06 | 5–6 | Coaches and students | One-to-one coaching. Publish a slot, book it, test concurrent booking, cancellation and availability in both calendars. |
| 07 | 5–7 | Students | Online chess. Join from two student sessions, play legal moves, reconnect and reconcile the result and history. |
| 08 | 6–8 | Coaches | Simultaneous exhibition. Host multiple boards, join as different students, switch boards and verify isolated moves and results. |
| 09 | 6–8 | Owners | Manage branches, batches and coaches. Assign and transfer a student, reconcile counts and verify coach access changes. |
| 10 | 5–7 | Coaches | Course management and video lessons. Publish, enrol, play and resume a lesson. Check restricted access and saved progress. |
| 11 | 4–6 | Coaches and students | Chess quizzes and assessments. Assign, solve, submit and compare scores and feedback in both accounts. |
| 12 | 3–4 | Owners | Achievements and certificates. Record a result, issue a certificate and verify recipient, event, date and student access. |
| 13 | 7–9 | Coaches | Round Robin and Arena. Run both formats with multiple players. Verify pairings, scoring, ties and final standings independently. |
| 14 | 5–7 | Coaches | AI tools. Use a known position, verify suggestions against legal moves, review the lesson and show coach oversight. Identify any offline model. |
| 15 | 8–10 | Prospective clients | Owner’s day. Follow one cohort through morning admissions, scheduling, attendance, fee follow-up, coaching and end-of-day totals. |

## Before every recording

1. Use the chess-walkthrough skill. Start an isolated loopback site with a disposable seeded database, synthetic people, local storage, mail capture and sandbox integrations. No live sends, charges or production data. Keep secrets out of evidence. Use docs/academy-demo-checks.csv by topic for 01–05. Extend coverage for every other episode. Check actual feature availability first.
2. Make a checklist per feature with role, screen, fixture, action, expected result, client benefit, actual result and evidence. Run applicable walkthrough checks and exercise the UI in separate browser sessions. Verify live handoffs, invalid inputs, retries, restricted roles and record counts. Refresh and sign out and back in for each role. Compare saved data. Coverage and API checks alone cannot pass.
3. Inspect screenshots of every visible state at 1440×810 and mobile width. Check navigation, keyboard focus, contrast, copy, text clipping, spacing, loading, empty states, errors, confirmations and caption clearance. Resolve every visible UI issue and all critical functional or privacy defects. Retest fixes. Preserve unrelated work.
4. Complete two independent, timed, successful end-to-end rehearsals from equivalent clean starting states on the same build. Save both run IDs and observations separately. Use screenshots only during QA. Invalidate affected checks and both rehearsals after relevant changes.
5. Match each Indian English voiceover line and English and Tamil caption draft to a verified screen, action and result. Review natural Tamil wording, names, chess terms and amounts. Distinguish sandbox outcomes and manual steps. Never substitute a different role or invent a missing feature.
6. Record approval in status.md only when every feature passes all five steps with linked evidence. Any missing, partial, failed or blocked check prevents capture, including test clips.

## Production and acceptance

Use website-youtube-client-demo. Inspect a short framing clip before full capture. Show real interactions and readable outcomes. Export 1920×1080 H.264 MP4 with clear Indian English narration, selectable English and Tamil subtitles and separate UTF-8 en.srt and ta.srt files synced to final speech. Include timestamped script, chapters, thumbnail, title and description.

Check duration against the table, audio, resolution, subtitle languages, cue order, bounds and alignment. Play both tracks separately and inspect Tamil glyphs, transitions, role changes and the ending. Rework failures. Mark complete only with verified files and review notes. Deliver locally only.
