# Viyaga Chess Academy | Five client demo rehearsals

**Status** Proposed plan. All checks start untested. No recording until the relevant journey passes. Estimates assume one developer and one reviewer. Re-estimate after the first rehearsal.

## What the client should see

Follow one fictional student, Meera, from a trial enquiry to her first game review. Keep five independent checkpoints so each episode starts at the right point in her story. The owner should be able to explain what changed, who did it and where the next person sees it.

| Stage | Suggested time | Deliverable and exit condition |
|---|---|---|
| 1. Prepare | Day 1 AM | Disposable academy, separate sessions, test integrations, five restorable starting states. Confirm no production destinations. |
| 2. Walk through | Day 1 PM and Day 2 | Test A–E in order on desktop. Capture the current UI, missing actions, manual steps, data delays and access failures. |
| 3. Improve | Days 3–4, adjust for findings | Fix shared navigation, feedback and form issues first, then episode-specific friction. Compare before and after with the same data. |
| 4. Verify | Day 5 | Repeat cross-role, failure, privacy, accessibility and device checks. Reconcile counts and save redacted evidence. |
| 5. Rehearse | Day 6 | One unfamiliar reviewer completes each task without prompting. Run each script twice from reset with a stopwatch. Sign off each episode separately. |

## Set up once

- Use an isolated loopback database named chess_qa_<run>, local media, captured mail, mock WhatsApp and test-only payment settings. Disable external jobs and check webhook destinations. Never use client records, real family contacts, production payments or real reminders.
- Follow .agents/skills/chess-walkthrough/SKILL.md for fixture guards. Run pnpm seed:walkthrough on the verified disposable target, then pnpm dev with the same database, QA_MAIL_CAPTURE=1 and QA_DISPOSABLE_DATA=1. Check pnpm test:walkthrough --coverage. Use pnpm test:walkthrough --run academy-rehearsal --assist for mapped journeys. Record uncovered checks manually. Keep JSON evidence. Use a new run name per build.
- Use separate browser profiles for public visitor, admin, assigned coach Priya, student Meera and linked guardian Lakshmi. Keep another coach, unrelated guardian and unrelated student for access checks. No shared session cookies. Use unique fixture tags for fresh enquiries.
- Chennai, IST, Intermediate Saturday batch. Start with nine students and add Meera as number ten. Maintain a second branch as a privacy control. Use a fixed rehearsal date, relative due dates and consistent names. Save an anonymous reset point before each episode, restore only in the disposable environment.
- For every handoff keep the receiving page open. Record the save time, first visible update and whether it needed a refresh. Compare record, branch, amount, status and timestamp after refresh and fresh login. Distinguish live, delayed and refresh-only updates. Claim automatic updates only if observed. A stale view needs a clear refresh path. A browser success message alone is insufficient.
- The screens below are entry points. Confirm exact button labels, permissions and supported transitions in the running build. Log missing steps as product gaps, never simulate working UI for the client.

## A — From trial enquiry to first login | 7 minutes

**Opening question** Can the coach find a newly admitted student before the first class?

| ID | Rehearsal and expected result |
|---|---|
| A1 | Public website → submit one trial enquiry using controlled details. Check required fields, confirmation and exactly one matching enquiry in /management. |
| A2 | Admin opens the enquiry. Verify whether conversion exists. If separate, show /register and the actual enrolment steps explicitly. Verify one student profile and correct guardian link where supported. |
| A3 | Assign Chennai, Intermediate Saturday and Priya using the available management controls. Confirm nine becomes ten in the correct roster and Meera appears once in /coach/students. |
| A4 | Use the captured onboarding flow in a fresh student session. Open /dashboard and verify the correct identity and available class details. Confirm no staff controls. |
| A5 | Retry the same email and double-submit. Check duplicate handling, invalid contact data, preserved form fields and no visibility for the unrelated coach. |

**UX priorities** Group contact, student and placement fields. Show required labels, inline errors and a summary before saving. Preserve enquiry context. After saving offer the next useful action, such as opening the student record.

**Run of show** 0:00 outcome · 0:25 trial form · 1:30 admin inbox · 2:30 student registration · 4:15 placement · 5:25 coach roster · 6:10 student login · 6:50 recap.

## B — Collect fees and verify reminders | 7 minutes

**Opening question** Can the owner see exactly who still owes money after an offline payment?

| ID | Rehearsal and expected result |
|---|---|
| B1 | Use ten monthly dues of ₹1,500 each. Six paid, two due later and two overdue including Meera. Confirm ₹15,000 billed, ₹9,000 collected, ₹6,000 outstanding including ₹3,000 overdue. Isolate the month and branch. |
| B2 | Test reminder eligibility using mock numbers. Meera has consent, the other overdue family has opted out. Verify due-stage rules, template fields, amount and recipient. Trigger only the supported test path. Verify accepted versus delivered separately. |
| B3 | Record Meera’s ₹1,500 offline payment once. Verify paid status, date and method. Reconcile ₹10,500 collected, ₹4,500 outstanding including ₹1,500 overdue. Compare /dashboard/fees with management. |
| B4 | Run the same reminder check again. No repeat for the same stage, paid student or opted-out number. Test STOP on a shared contact, provider rejection and uncertain response. An uncertain send must be reviewed before retry. |
| B5 | Double-click payment save, refresh and sign back in. Confirm one ledger entry. Verify another student cannot see the fee and a different branch cannot edit it. |

**UX priorities** Separate overdue from all outstanding balances. Show rupee formatting, due date and text status on mobile. Make the reminder destination and consent visible before sending. Show test delivery clearly. Never imply a real WhatsApp arrived from provider acceptance alone.

**Run of show** 0:00 owner dashboard · 0:35 fee setup · 1:40 overdue filter · 2:25 reminder preview · 3:35 test status · 4:15 offline payment · 5:25 student account · 6:15 reconciled totals.

## C — Attendance and leave | 5 minutes 30 seconds

**Opening question** Can a coach tell who missed class and who already requested leave?

| ID | Rehearsal and expected result |
|---|---|
| C1 | Student opens /dashboard/attendance and submits leave for a scheduled class. Verify the date and reason. Repeat submission should not create duplicate notices. Only the assigned coach should receive the notification. |
| C2 | Coach opens /coach/attendance for that date, branch and batch. Confirm ten names, the correct leave notice and no unrelated students. Check if leave is informational or changes attendance. Do not assume approval exists. |
| C3 | Save the lesson topic and record eight attendees and two non-attendees, including the leave requester. If leave is a separate status use 8 present, 1 absent, 1 leave. Never count leave twice. |
| C4 | Reopen the saved session, compare the student history and management view. Correct a mistaken absence if permitted and verify the total changes once. Restore the checkpoint for filming. |
| C5 | Try an invalid date, failed save and two editors with different versions. Check unsaved work, recovery, duplicate session prevention and protection against silent overwrites. |

**UX priorities** Keep date, batch, marked count and save action visible. Distinguish unmarked from absent. Use text with status colours. Put leave context beside the student name and show saved time.

**Run of show** 0:00 class summary · 0:25 leave request · 1:15 coach notice · 2:00 attendance · 3:25 lesson and save · 4:10 history · 5:05 recap.

## D — Parent dashboard and monthly progress | 6 minutes

**Opening question** What can a parent learn about their child in one minute on a phone?

| ID | Rehearsal and expected result |
|---|---|
| D1 | Prepare two complete demo months. Previous month 6 classes, 18 puzzles, 2 quizzes. Current month 8 classes, 24 puzzles, 3 quizzes. Use a known puzzle rating in one month and no rating in the other. |
| D2 | Identify who can create or update the report and how. Compare each figure with source records. Document manual entry versus calculated totals. If creation is admin-only, show that role. If only seeded data is available, scope the demo to viewing. |
| D3 | Linked guardian opens /dashboard/guardian on mobile. Verify selected child and month, all three totals and optional rating. Show the change across months without implying improvement in playing strength solely from activity. |
| D4 | Switch linked children, refresh and log in as an unrelated guardian. Verify no cross-child data, including direct links. Check empty months, zero versus missing values and long names. |
| D5 | Change one source record and check when a report reflects it. If it is a snapshot, explain when a new report is needed. Verify whether feedback is actually visible before including it. |

**UX priorities** Lead with child and month. Label each metric in plain language. Keep the month selector easy to reach and distinguish missing information from zero. Show a last-updated date if available.

**Run of show** 0:00 parent question · 0:30 source records · 1:40 report preparation · 2:50 mobile guardian view · 4:00 monthly comparison · 5:10 next practice goal.

## E — Game analysis and personal coach feedback | 8 minutes

**Opening question** After losing a game, can Meera see the exact move she should practise?

| ID | Rehearsal and expected result |
|---|---|
| E1 | Use a legal saved demo game with a known missed tactic. Note the move number, side to move and verified alternative. Open /games and the game detail. Confirm the correct players, result and move list. |
| E2 | Replay to the critical move. Run Stockfish where supported and verify the engine is ready, board position matches notation and evaluation perspective is clear. Check slow loading and an unavailable engine. |
| E3 | Submit “Why did I lose material here?” Verify Pending Review and the actual assignment step. Confirm Priya sees the correct request in /coach/reviews. |
| E4 | Coach opens the review, changes to In Progress where available, explains one mistake, adds a better line and a two-step study plan. Test annotated PGN where exposed. Mark completed and verify the saved data. |
| E5 | Student reopens the completed review from a separate session. Find the feedback, reproduce the alternative and identify the next exercise. Test duplicate submission, invalid PGN if supported and access from unrelated accounts. |

**UX priorities** Keep board, selected move and feedback connected. Use clear player orientation and readable move highlights. Distinguish engine output from the coach’s advice. End on one actionable exercise.

**Run of show** 0:00 missed opportunity · 0:35 open game · 1:30 replay · 2:30 engine analysis · 3:35 request review · 4:30 coach explanation · 6:30 student view · 7:30 practice goal.

## Shared UI and acceptance checks

| ID | Test on each journey |
|---|---|
| X1 | Verify 390, 768 and 1440 CSS pixels, both sides of responsive breakpoints and the actual 1920×1080 recording frame. Check 200% browser zoom separately. No clipped tables, obscured actions or accidental horizontal page scrolling. |
| X2 | Keyboard-only completion, visible focus, labelled fields, focus return from dialogs, readable contrast and text status. Aim for 44 px touch targets and 4.5:1 body text contrast. |
| X3 | Test slow network, empty lists, long Tamil and English names, rejected requests and reconnect. Keep inputs after failure. Show useful loading, empty, success and recovery states. |
| X4 | Measure first useful screen, save feedback and recipient delay over three attempts. Proposed goals on rehearsal hardware are useful content within 2 seconds and visible save feedback within 1 second. Report slow external work separately. |
| X5 | Verify all role boundaries, stale tabs, duplicate prevention and persistence after reload. Check the receiving screen on an independent device or browser profile. Record if refresh was required. |
| X6 | Ask an unfamiliar reviewer to identify the current person, next action and saved result. Log hesitation, wrong clicks and any need for verbal help. Repeat after fixes. |

## Evidence and recording decision

1. Run existing suites against isolated fixtures. Start with pnpm test:int and pnpm test:e2e, especially student-management, attendance and whatsapp-fees. Add browser coverage for missing handoffs. For application changes run pnpm exec tsc --noEmit and lint, plus import-map or type regeneration where required by project rules.
2. Use the companion CSV. Duplicate rows by role and viewport when needed. Save screenshots before and after, redacted run JSON, reproduction steps and measured update delays under test-results/academy-rehearsal/<run>/<ID>/. Keep credentials, real contacts and tokens out of evidence.
3. P0 privacy, real messages or incorrect financial data — stop the run and isolate. P1 blocked task, inaccessible control, lost work, incorrect status or materially misleading behaviour — block that episode. P2 visible confusion or poor mobile layout — fix before filming that screen. P3 minor polish — log owner and decision. Retest the original case and adjacent roles and layouts.
4. **Ready to record** means all required checks pass twice from clean checkpoints, no open P0/P1, no visible P2 on filmed screens, all totals reconciled and the reviewer finishes unaided within the planned duration. A blocked or untested action cannot be narrated as working.
5. Record actual website screens only. Use normal speed, a steady cursor, no zoom animations, no browser notifications and no credentials on screen. Keep a short pause on each confirmed result. Use a clean mobile capture for the parent view. Use the actual website board only for game review. Prepare Indian English and conversational Tamil narration from the verified screen sequence, then time subtitles to each final audio track.
