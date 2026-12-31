# Academy Platform — Comprehensive Test Guide & QA Flow

## Chanakkya browser checks

The guide includes 1,409 inherited workflows and 516 Chanakkya checks (1,925 total). Use the local guide at http://localhost:3000/test-guide for the full checklist. Production does not expose the guide.

- Modules 66 to 69 check the 84 gallery items for preview loading, caption association, full image loading and navigation. The expected order and captions come from the approved gallery snapshot.
- Modules 70 to 73 repeat 41 homepage and admissions checks at 360, 390, 768 and 1440 pixels. Trial responses are simulated in the browser. No enquiry is saved and no WhatsApp message is sent.
- Module 74 checks public pages, admissions entry points, private route redirects and worksheet access at https://www.chanakkyachessacademy.in. For a real submission, use a fresh synthetic student and verify the trial receipt, account creation, login and dashboard separately. Do not send WhatsApp messages.
- Run `pnpm test:chanakkya --academy-only` for the 516 checks and `pnpm test:chanakkya --legacy-only` for the inherited guest subset. Both use installed Chrome and the academy production URL. Outputs are `test-results/custom-domain/academy.json` and `public.json`. Run `pnpm test:chanakkya` for a combined run in `results.json`. A failed expectation gives a nonzero exit code. Modules 33 and 44 cover the current empty course, video and article libraries and the approved achievement gallery. Update the empty-state checks when the academy publishes lessons or articles.
- Run `pnpm exec tsx scripts/walkthrough/chanakkya-core.ts` for selected public workflows including canonical, robots and sitemap verification. Use QA_CORE_IDS with space-separated IDs for focused checks. Set QA_PUBLIC_IDS to comma-separated IDs with --legacy-only for a guest rerun. Staff, payment and destructive cases belong in the isolated local suite.
- Keep role-based, payment, messaging and database checks on disposable local fixtures. Run `pnpm test:walkthrough --coverage` for mapping validation only.

### Daily game activity demo (module 65)

Use a dedicated disposable walkthrough database. This exercise replaces both external accounts and saved examples for the sample student. Keep it separate from live accounts and the external provider archive tests. It uses fictional usernames and saved games, so skip live imports and scheduled maintenance during this demo.

1. Use a fresh loopback MongoDB URL such as `mongodb://127.0.0.1:27017/chess_qa_game_demo`. Set `NODE_ENV=development`, `QA_MAIL_CAPTURE=1`, `QA_DISPOSABLE_DATA=1` and local storage with no `S3_BUCKET`. For standalone MongoDB set `PAYLOAD_DISABLE_TRANSACTIONS=1`.
2. Run `pnpm seed:walkthrough`, then `pnpm exec tsx scripts/walkthrough/seed-game-activity.ts`. Repeat the second command on each demo day to refresh the India dates.
3. Start `pnpm dev` in the same environment. Open [module 65](http://localhost:3000/test-guide/session?step=65-1) and follow the student and coach checks. For a different local port, set `NEXT_PUBLIC_SERVER_URL` and `QA_GUIDE_ORIGIN` to its origin.
4. For a browser run with a saved report use `pnpm test:walkthrough --module 65 --headless --record-blocked --run game-activity-demo` with a fresh run name. The nine checks cover navigation, both saved usernames, replay controls, combined daily totals, inactivity, missing profiles and coach-only access. They do not contact the game providers or exercise Vercel Queues.

This guide defines the standardized, end-to-end verification and Quality Assurance (QA) flow for the chess academy platform. Follow these phases in order before any production release, client demonstration, or academy tenant deployment.

For a client demonstration, use the seeded [local demo](http://localhost:3105) and the [role-by-role walkthrough](http://localhost:3105/test-guide/session?step=32-1). Modules 32–45 cover public browsing, learner and guardian work, coach operations, Admin forms, cross-role redirects, and mobile layouts. The checklist records visible controls, interactions, and provider-dependent tests separately so each result reflects what was actually observed.

The [UI walkthrough](http://localhost:3105/test-guide/session?step=46-1) adds 216 Chromium checks in modules 46–50. It covers 360px phones, 768px tablets, and 1440px desktops, plus keyboard navigation, selected states, form feedback, and empty states across Public, Student and Guardian, Coach, and Admin. Use the seeded local demo for these modules. They exercise the UI with sample data and simulated services.

The [UX walkthrough](http://localhost:3105/test-guide/session?step=51-1) adds 210 checks across 35 academy tasks. Modules 51–55 verify accessible control names, phone touch targets, controls obscured by fixed bars, visible keyboard focus, larger text, and the response after interacting. The checks use seeded accounts and leave forms unsubmitted.

The [LocalDB walkthrough](http://localhost:3106/test-guide/session?step=56-1) adds 70 checks in modules 56–61. Start the isolated replica-set demo on port 3106 with `pnpm demo:client --localdb`. It expects a loopback MongoDB replica set named `localdbqa` on port 27019. Use only its disposable account data. Test device drafts, cached views, lesson resume, attendance sync, shared-browser sign-out, and server-confirmed checkout feedback. Before deploying the IndexedDB upgrade, finish syncing attendance in existing coach browsers. Unscoped device queues and roster caches are removed by the upgrade. Run `node scripts/check-attendance-duplicates.mjs` with the authorized database connection configured and reconcile any duplicates before deploying the unique attendance indexes.

The [Admin membership and fee audit](http://localhost:3105/test-guide/session?step=62-1) adds 18 Chromium checks for report navigation, fee boundaries, plan and enrollment status, payment history, filters, pagination, mobile keyboard access, and role redirects. Its write checks create and remove synthetic records in the disposable client demo.

The [staff app walkthrough](http://localhost:3105/test-guide/session?step=63-1) checks installation, launch destinations, mobile and desktop keyboard access, and role redirects for the Coach and Admin apps.

For a native Chromium check, sign in to each role in a disposable browser profile. Install the app from its dashboard, close the app window, and reopen it from the browser’s installed apps. Record the launch URL and the standalone window for each role. Remove the test installation after recording the result.

---

## 🔑 QA Test Personas & Copyable Credentials Cheat Sheet

Use these accounts on the disposable local client demo. The extended workflow fixture suite uses its own guardian account, defined in `scripts/walkthrough/academy-fixtures.ts`.

| Persona & Role | Name | Email | Password | Target Route | Permissions & Access |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Student** `(user)` | Aarav Mehta | `student@yourchessacademy.com` | `DemoStudent@2026` | `/dashboard` | Enrolled learner, premium lessons and eligible private booking |
| **Coach** `(coach)` | Your Head Coach | `coach@yourchessacademy.com` | `DemoCoach@2026` | `/coach` | Assigned batch attendance, reviews and availability |
| **Admin** `(admin)` | Academy Director | `admin@yourchessacademy.com` | `DemoAdmin@2026` | `/management` | Academy operations, CMS settings and billing |
| **Guardian** `(user)` | Kavya Mehta | `guardian@academy-demo.example` | `DemoGuardian@2026` | `/dashboard/guardian` | Reports for linked learners |
| **Free student** `(user)` | Rohan Kapoor | `free@yourchessacademy.com` | `DemoStudent@2026` | `/dashboard` | Free access, with plan selection for premium content |

---

## 1. Quality Assurance Verification Hierarchy

```mermaid
flowchart TD
    A[Code Changes / Features] --> B[Phase 1: Static Code Quality]
    B -->|tsc --noEmit & lint| C[Phase 2: Automated Tests]
    C -->|Vitest Integration & Playwright E2E| D[Phase 3: Production Build]
    D -->|next build & route compiler| E[Phase 4: User Persona Journey QA]
    E -->|Visitor, Student, Coach, Admin| F[Phase 5: Security & Edge Cases]
    F --> G[Production Deployment Ready]
```

---

## 2. Phase 1: Automated Pipeline Quality Gate

Run each command in sequence. If any step fails, resolve the reported errors before moving to the next.

| Step | Command | Expected Result | What It Validates |
| :--- | :--- | :--- | :--- |
| **1.1** | `pnpm exec tsc --noEmit` | `Exit code 0` | Strict TypeScript types, Payload collections, components |
| **1.2** | `pnpm run lint` | `Exit code 0` | ESLint rules, React Hooks dependency hygiene |
| **1.3** | `pnpm run test:int` | All tests pass | Vitest integration tests (Mongo DB, attendance, local API) |
| **1.4** | `pnpm run build` | `Exit code 0` | Next.js production build, dynamic route compilation, sitemaps |
| **1.5** | `pnpm run test:e2e` | All specs pass | Playwright browser tests across all core routes |

---

## 3. Phase 2: User Persona Testing Flow

Perform these journey tests in sequence to simulate real-world user interactions.

```mermaid
sequenceDiagram
    autonumber
    actor Visitor as Guest Visitor
    actor Student as Enrolled Student
    actor Coach as Coach
    actor Admin as Admin
    participant Web as Web Application
    participant DB as Payload & MongoDB
    participant Pay as Razorpay Gateway

    Note over Visitor,Web: Flow 1: Visitor Discovery
    Visitor->>Web: Visit / (Homepage)
    Visitor->>Web: Play /puzzles (Tactics, pieces, audio)
    Visitor->>Web: Browse /courses & /video-classes
    Visitor->>Web: View /plans (Pricing Tiers)
    Visitor->>Web: Register account at /register

    Note over Student,Pay: Flow 2: Student Subscription & Play
    Student->>Web: Log in -> Lands on /dashboard
    Student->>Web: Click "Upgrade to Premium" -> /plans
    Student->>Pay: Launch Razorpay Checkout
    Pay-->>Web: Webhook confirms payment
    Web->>DB: Save selected membership tier and billing-cycle expiry
    Student->>Web: Open unlocked lesson at /video-classes/[id]
    Student->>Web: Create live 1v1 match room at /play
    Student->>Web: Book private coaching at /dashboard/book-session

    Note over Coach,DB: Flow 3: Coach Management
    Coach->>Web: Log in -> Redirects to /coach
    Coach->>Web: Review student games at /coach/reviews
    Coach->>DB: Mark attendance at /coach/attendance
    Admin->>Web: Log in -> Redirects to /admin
```

### Flow 1: Guest / Prospective Student Journey
- [ ] **1. Homepage (`/`)**: Verify hero section, branding logo from `academy.config.ts`, active preset accents, navigation dropdowns, and footer links.
- [ ] **2. Daily Puzzle (`/puzzles`)**:
  - Test dragging pieces: Verify smooth dragging (`dragActivationDistance: 4`).
  - Test click-to-move: Click piece -> green legal move dots appear -> click destination.
  - Test sound: Make move, verify tactile audio clicks and checks.
  - Test date archive: Select past date via DatePicker.
- [ ] **3. Curriculum & Video Classes (`/courses`, `/video-classes`)**:
  - Verify curriculum modules on `/courses/[slug]`.
  - On `/video-classes`, verify free videos play and premium videos display preview modal with "Upgrade Plan".
- [ ] **4. Membership Plans (`/plans`)**:
  - Verify the monthly tiers show ₹99, ₹199 and ₹399 and the yearly tiers show ₹499, ₹999 and ₹1,999. Match the selected cycle to the checkout and saved expiry.
  - Click an Enroll button while signed out and verify sign-in returns to `/plans`.
- [ ] **5. Fallback Redirect (`/upgrade`)**:
  - Open `/upgrade` and verify it takes the guest to `/plans`.

---

### Flow 2: Authenticated Student Learning & Play Journey
- [ ] **1. Dashboard (`/dashboard`)**:
  - Verify user welcome greeting, KPI stat cards, and "Upgrade to Academy Premium" banner for free users.
- [ ] **2. Subscription Checkout**:
  - Navigate to `/plans` while logged in.
  - Click Enroll on a tier, confirm the selected region and billing cycle, and open the configured sandbox checkout.
  - On payment completion, verify user receives notification in the notification bell (`/dashboard`).
- [ ] **3. Unlocked Content Verification**:
  - Navigate back to `/video-classes` -> verify previously locked tier videos are now unlocked and playable.
- [ ] **4. Live 1-on-1 P2P Chess (`/play`)**:
  - Select time control (e.g. `10+0 Rapid`) and color (`Random`).
  - Click "Create Match Room" -> verify room URL is generated (`/play/spar-xxxxxx`).
  - Copy invite link and open in an Incognito window.
  - Move pieces in both windows and verify the other board updates without a manual refresh.
- [ ] **5. 1-on-1 Private Coaching Booking (`/dashboard/book-session`)**:
  - Select coach, select available date & time slot.
  - Pick session tier (e.g. "Game Analysis Session").
  - Complete booking -> verify Google Meet link and session record appear in `/dashboard`.

---

### Flow 3: Coach & FIDE Master Journey
- [ ] **1. Coach Authentication**:
  - Verify a Coach lands at `/coach` and an Admin lands at `/admin`.
- [ ] **2. Student Batch Attendance (`/coach/attendance`)**:
  - Select active coaching batch (e.g. "Saturday Masterclass").
  - Mark students: `Present`, `Absent`, or `Late`.
  - Verify counter summaries and attendance sheet saving.
- [ ] **3. Game Review Hub (`/coach/reviews`)**:
  - View student submitted games, open annotated PGN board, submit coach feedback.
- [ ] **4. Private coaching availability**:
  - As Admin, save recurring slots in `/admin/collections/coach-availability`. Confirm the available slots appear for the student in Private Coaching.

---

### Flow 4: White-Label Academy Rebranding Flow
When selling or deploying for a new chess academy client:
- [ ] **1. Edit `src/config/academy.config.ts`**:
  - Change `name` to the new academy name.
  - Change `preset` (e.g. `'emerald'`, `'sapphire'`, `'crimson'`, `'gold'`).
  - Update `coach.name` and contact details.
- [ ] **2. Verify Visual Theme Propagation**:
  - Open `/`: Verify primary buttons, navbar accents, board theme dots, and footer text reflect the new brand color.
  - Open `/plans`: Verify Razorpay modal and badges reflect the new academy name and theme.
- [ ] **3. Verify Type Safety**: Run `pnpm exec tsc --noEmit` (ensure exit code 0).

---

## 4. Phase 3: Security & Edge Case Testing Flow

- [ ] **1. Video URL Protection**:
  - Log out or open incognito.
  - Make a `GET` request to `/routes/video-classes/<premium-id>/access`.
  - Verify response: `canAccess: false` and `videoClass.youtubeUrl === null`. Confirm raw YouTube URL is never exposed over the wire.
- [ ] **2. Rate Limiting Protection**:
  - Send 10 rapid POST requests to `/routes/create-razorpay-order`.
  - Verify requests beyond the limit return HTTP `429 Too Many Requests`.
- [ ] **3. Auth Brute-Force Lockout**:
  - Attempt 5 consecutive invalid logins on `/login`.
  - Verify account enters the 15-minute lockout cooldown.
- [ ] **4. Webhook Cryptographic Verification**:
  - Send a POST request to `/api/webhooks/razorpay` without `x-razorpay-signature` or with an invalid signature.
  - Verify the endpoint returns HTTP `400 Invalid webhook signature`.
- [ ] **5. Media Upload MIME Validation**:
  - In `/admin`, attempt to upload an unallowed file (e.g. `.exe` or `.html`).
  - Verify upload is rejected by MIME filter.
- [ ] **6. HTTP Security Headers**:
  - Inspect response headers on any route (`curl -I http://localhost:3000`).
  - Verify presence of `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, and `Strict-Transport-Security`.

---

## 5. Quick Verification Cheat Sheet

```bash
# 1. Typecheck
pnpm exec tsc --noEmit

# 2. Lint
pnpm run lint

# 3. Integration Tests
pnpm run test:int

# 4. Production Build
pnpm run build

# 5. Playwright E2E Browser Tests
pnpm run test:e2e
```

## 6. Public Pages, Dashboards, and Record Access

Open each linked check to record its outcome and evidence. Use `pnpm test:walkthrough --run qa-release --assist` for a full run on disposable local data. For an unattended run, use `--headless --record-blocked`, then resume supervised checks with `--resume --step <id> --retry --assist`.

### Module 19 — Public Website and Navigation

**[19-1](http://localhost:3000/test-guide/session?step=19-1) Can a guest browse without signing in?**

- **Role and start.** Guest at `/`.
- **Action.** Open Home, Courses, Video Classes, Branches, Puzzles, Events, Plans, Contact, Privacy, and Terms in a signed-out browser.
- **Expected.** Each page displays a public heading at its original URL.
- **Evidence.** Record the URLs checked and any sign-in prompt.

**[19-2](http://localhost:3000/test-guide/session?step=19-2) Can signed-in users still browse public catalogs?**

- **Role and start.** Student, Coach, and Admin at `/courses`.
- **Action.** Open Courses, Video Classes, and Tournaments as each role.
- **Expected.** All three roles can use the same public URLs.
- **Evidence.** Record the roles and final URLs.

**[19-3](http://localhost:3000/test-guide/session?step=19-3) Does the account menu offer one dashboard?**

- **Role and start.** Student, Coach, and Admin at `/`.
- **Action.** Open the public account or navigation menu at desktop and mobile widths as each role.
- **Expected.** One My Dashboard link is visible and points to that role’s portal.
- **Evidence.** Record the width and link destination for each role.

**[19-4](http://localhost:3000/test-guide/session?step=19-4) Who can register from a public tournament page?**

- **Role and start.** Guest, Student, Coach, and Admin at `/tournaments/walkthrough-paid-academy-cup`.
- **Action.** Open the disposable paid tournament as all four roles without starting checkout.
- **Expected.** All four can see the detail. Guests see sign-in, students see checkout, and staff see neither control.
- **Evidence.** Record which registration control each role saw.

### Module 20 — Private Dashboards and Sign-in

**[20-1](http://localhost:3000/test-guide/session?step=20-1) Do student pages stay inside the Student Dashboard?**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open Overview, Attendance, Classrooms, Quizzes, Private Coaching, and Fees.
- **Expected.** All six stay inside /dashboard and keep its navigation.
- **Evidence.** Record the URLs and visible navigation label.

**[20-2](http://localhost:3000/test-guide/session?step=20-2) Do coach pages stay inside the Coach Dashboard?**

- **Role and start.** Coach at `/coach`.
- **Action.** Open Overview, Students, Attendance, Classrooms, Game Reviews, Schedule, Tournaments, Exhibitions, and AI Tools.
- **Expected.** All nine stay inside /coach and keep its navigation.
- **Evidence.** Record the URLs and visible navigation label.

**[20-3](http://localhost:3000/test-guide/session?step=20-3) Do management pages stay inside Payload Admin?**

- **Role and start.** Admin at `/admin`.
- **Action.** Open the Admin Dashboard, Users, Branch Schedules, Tournament Pairings, Exhibitions, and Admin AI Tools.
- **Expected.** All six open inside /admin and show their management pages.
- **Evidence.** Record the URLs and visible headings.

**[20-4](http://localhost:3000/test-guide/session?step=20-4) What happens when someone opens another role’s dashboard?**

- **Role and start.** Student, Coach, and Admin at `/dashboard/fees`.
- **Action.** As each role, open a nested page in both other dashboards.
- **Expected.** All six attempts return to the signed-in role’s dashboard with an access notice.
- **Evidence.** Record the attempted URL, destination, and notice.

**[20-5](http://localhost:3000/test-guide/session?step=20-5) Does sign-in resume a private link?**

- **Role and start.** Guest signing in as Student, Coach, or Admin at `/dashboard/fees?payment=processing`.
- **Action.** From fresh sessions, open student fees with a payment status, coach schedule, and admin branch schedules. Sign in to each.
- **Expected.** Each sign-in resumes the original authorized page and preserves the student’s payment query.
- **Evidence.** Record the sign-in and final URLs without recording credentials.

**[20-6](http://localhost:3000/test-guide/session?step=20-6) Do old bookmarks reach their current pages?**

- **Role and start.** Student, Guardian, Coach, and Admin at `/attendance`.
- **Action.** Open the old attendance, classroom, quiz, booking, fee, and guardian links. Also try the coach and admin classroom bookmarks.
- **Expected.** Each bookmark resolves to the authorized portal page.
- **Evidence.** Record the old and final URLs for each role tested.

**[20-7](http://localhost:3000/test-guide/session?step=20-7) Which dashboard wins when an account has multiple roles?**

- **Role and start.** Multi-role test accounts at `/login`.
- **Action.** Sign in with the Admin + Coach + Student and Coach + Student fixtures. Then try a lower-priority portal.
- **Expected.** Admin wins for the first account and Coach wins for the second. Both lower-priority portals are denied.
- **Evidence.** Record the role combination and landing destination.

### Module 21 — Record Access and Handoffs

**[21-1](http://localhost:3000/test-guide/session?step=21-1) Does booking confirmation use the student’s own record?**

- **Role and start.** Student and another student at `/dashboard/book-session`.
- **Action.** Open the sample confirmation with a different topic in the query. Repeat as another student and check the record API.
- **Expected.** The owner sees the saved topic. The query cannot change it and the unrelated student cannot read the record.
- **Evidence.** Record the saved topic and the denied status.

**[21-2](http://localhost:3000/test-guide/session?step=21-2) Can only enrolled students open the sample classroom and quiz?**

- **Role and start.** Enrolled and unenrolled students at `/dashboard/classrooms`.
- **Action.** Open the seeded classroom and quiz as both students and request both records as the unenrolled student.
- **Expected.** The enrolled student opens both. The other student cannot read either record through the page or API.
- **Evidence.** Record the visible titles and the denied statuses.

**[21-3](http://localhost:3000/test-guide/session?step=21-3) Who can see the guardian report?**

- **Role and start.** Linked guardian and unlinked student at `/dashboard/guardian`.
- **Action.** Open the report and dashboard navigation as the linked guardian and an unlinked student.
- **Expected.** Only the linked guardian sees the report, note, and navigation link.
- **Evidence.** Record the report and link visibility for both accounts.

**[21-4](http://localhost:3000/test-guide/session?step=21-4) Can branch managers edit only assigned schedules?**

- **Role and start.** Branch manager and Admin at `/coach/schedule/branches`.
- **Action.** Open the manager’s schedules and try a direct write to a batch in another branch. Open branch schedules as Admin.
- **Expected.** The manager sees one branch and the unassigned write is denied. Admin sees both branches.
- **Evidence.** Record the branch names and write response status.

**[21-5](http://localhost:3000/test-guide/session?step=21-5) Do fees stay private and preserve the payment return?**

- **Role and start.** Student, another student, and Coach at `/fees?payment=processing`.
- **Action.** Open the legacy return as the student. Check fee visibility from another account and call checkout as Coach.
- **Expected.** The return retains its processing status. The fee is private and coach checkout is denied.
- **Evidence.** Record the final URL, fee visibility, and denied status. No payment is needed.

**[21-6](http://localhost:3000/test-guide/session?step=21-6) Does an exhibition invitation preserve its seat?**

- **Role and start.** Coach, invited student, and another student at `/coach/exhibitions`.
- **Action.** Join the sample exhibition board with the invite. Reload, then try the occupied board as another student.
- **Expected.** The invited student keeps the seat after reload and the unrelated student is denied.
- **Evidence.** Record the seat before and after reload and the outsider’s status.


## 7. Run the academy

Use one new disposable student and one test reference throughout. Start with the email used for the inquiry and registration. Record the student, guardian, coach, batch, classroom, fee and tournament IDs as you reach each stage. Carry those same records into the linked procedures. Standalone checks may use the seeded samples. During this sequence, enter your journey IDs in the evidence so the next person can follow the handoff.

Run against disposable local data and use configured provider sandboxes. Save record references and visible outcomes in the guide. Omit credentials and payment secrets from the evidence.

1. **Inquiry and sign-up.** [11-3](http://localhost:3000/test-guide/session?step=11-3), [1-1](http://localhost:3000/test-guide/session?step=1-1), [27-10](http://localhost:3000/test-guide/session?step=27-10).
2. **Enrollment and scheduling.** [27-2](http://localhost:3000/test-guide/session?step=27-2), [27-3](http://localhost:3000/test-guide/session?step=27-3), [24-10](http://localhost:3000/test-guide/session?step=24-10).
3. **Teaching and learning.** [27-6](http://localhost:3000/test-guide/session?step=27-6), [24-8](http://localhost:3000/test-guide/session?step=24-8), [24-5](http://localhost:3000/test-guide/session?step=24-5), [23-2](http://localhost:3000/test-guide/session?step=23-2), [23-6](http://localhost:3000/test-guide/session?step=23-6).
4. **Feedback and guardian reporting.** [25-5](http://localhost:3000/test-guide/session?step=25-5), [23-10](http://localhost:3000/test-guide/session?step=23-10).
5. **Private coaching, fees and receipts.** [27-4](http://localhost:3000/test-guide/session?step=27-4), [23-8](http://localhost:3000/test-guide/session?step=23-8), [28-5](http://localhost:3000/test-guide/session?step=28-5), [28-6](http://localhost:3000/test-guide/session?step=28-6), [28-8](http://localhost:3000/test-guide/session?step=28-8).
6. **Tournament and month-end.** [28-7](http://localhost:3000/test-guide/session?step=28-7), [25-7](http://localhost:3000/test-guide/session?step=25-7), [28-10](http://localhost:3000/test-guide/session?step=28-10).

The Student tabs are Overview, Classrooms, Attendance, Quizzes, Private Coaching, Fees, and Guardian when linked. Coach tabs are Overview, Students, Attendance, Classrooms, Game Reviews, Schedule, Tournaments, Exhibitions, and AI Tools. Assigned branch managers also use Schedule → Manage branch schedules. In Admin, use the collection and global links for academy records, payments, content, communications, and settings, plus the custom branch, tournament, exhibition, and AI views.

### Academy workflow coverage

Use the checks in this table to verify the handoff between roles. Keep the same disposable records across the walkthrough above, including when a standalone check also has a seeded example.

| Workflow | Starting state and handoff | Guide coverage |
| --- | --- | --- |
| ACAD-INQUIRY | A visitor finds the academy, submits an inquiry or signs up, and staff can take the next enrollment step. | 11-3, 1-1, 27-10, module 22 |
| ACAD-ENROLL | Admin enrolls the student and schedules an assigned coach. The student can see the applicable class. | 27-2, 27-3, 24-10, modules 23 and 24 |
| ACAD-TEACH | The assigned coach runs the lesson and records attendance. The student sees attendance and completes their assigned work. | 27-6, 24-8, 24-5, 23-2, 23-6, module 56 |
| ACAD-FEEDBACK | The coach gives feedback. A linked guardian sees the applicable report after signing in. | 25-5, 23-10 |
| ACAD-BOOK | A student requests private coaching and checks the saved booking. Staff can follow up. | 27-4, 23-8 |
| ACAD-BILL | Staff issue a fee, reconcile the payment and review receipts, memberships and opted-in WhatsApp reminders. | 28-5, 28-6, 28-8, modules 31 and 62 |
| ACAD-TOURNAMENT | Staff run academy operations and publish tournament results that guests can see. | 28-7, 25-7, 28-10 |
| ACAD-STAFF-APP | Coaches and admins install the app for their own role, reopen it to reach their work, and follow the staff sign-in flow when their session has expired. The public homepage keeps its own launch destination. | [63-1 through 63-13](http://localhost:3105/test-guide/session?step=63-1) |

### Record and resume a run

- Validate the guide with `pnpm test:walkthrough --coverage`.
- Run the catalog with `pnpm test:walkthrough --run academy-full --assist`. Use `--headless --record-blocked` to run local automation unattended. Set `QA_GUIDE_ORIGIN` and `QA_TARGET_ORIGIN` for the active disposable environment. Use the extended fixtures for the connected branch and billing workflows, and the replica-set demo for modules 56–61.
- Resume an unfinished check with `pnpm test:walkthrough --run academy-full --resume --step 23-5 --retry --assist`.
- Record **Pass** only when the expected outcome is observed. Use **Partial** for incomplete observations, **Blocked** for missing prerequisites, and **Fail** for an observed mismatch. Review `report.json` and `summary.md` in the run directory.

### Module 22 — Public website and content

**[22-1](http://localhost:3000/test-guide/session?step=22-1) Do homepage calls to action reach the advertised pages?**

- **Role and start.** Guest at `/`.
- **Action.** Open each visible primary call to action in a fresh guest session and return to Home.
- **Expected.** Each link opens its advertised destination and public content remains available.
- **Evidence.** Link text and final path.

**[22-2](http://localhost:3000/test-guide/session?step=22-2) Do public menus work on desktop and mobile?**

- **Role and start.** Guest at `/`.
- **Action.** Open each desktop menu and the narrow navigation drawer, then follow one header and footer link per section.
- **Expected.** Labels match the destination and the mobile menu closes after following a link.
- **Evidence.** Viewport, link labels and paths.

**[22-3](http://localhost:3000/test-guide/session?step=22-3) Can guests read published academy pages?**

- **Role and start.** Guest at `/`.
- **Action.** Open the published academy page fixture as a guest and then open a nonexistent page slug.
- **Expected.** Published content loads and the missing page shows a usable 404.
- **Evidence.** Page title and status for both paths.

**[22-4](http://localhost:3000/test-guide/session?step=22-4) Can guests find published content by title?**

- **Role and start.** Guest at `/search`.
- **Action.** Search for a distinctive word from a seeded article, then open the result.
- **Expected.** The matching published article is present and the result opens its detail.
- **Evidence.** Query, result title and final path.

**[22-5](http://localhost:3000/test-guide/session?step=22-5) What does search show with no useful query?**

- **Role and start.** Guest at `/search`.
- **Action.** Submit an empty search and try a unique string with no match.
- **Expected.** The field remains usable and an unmatched query shows an empty state.
- **Evidence.** Both inputs and the resulting messages.

**[22-6](http://localhost:3000/test-guide/session?step=22-6) Can readers browse article pages and detail?**

- **Role and start.** Guest at `/posts`.
- **Action.** Open a listed article, return, then use pagination when the fixture spans two pages.
- **Expected.** Cards open the correct articles and page two shows a different set.
- **Evidence.** Article title and page URLs.

**[22-7](http://localhost:3000/test-guide/session?step=22-7) Can prospective students inspect the curriculum?**

- **Role and start.** Guest at `/courses`.
- **Action.** Open a seeded course and expand or follow each displayed module and lesson link.
- **Expected.** Module names and lesson labels correspond to the published course. The sign-in links for a restricted lesson preserve that lesson as the return destination.
- **Evidence.** Course title and example lesson destinations.

**[22-8](http://localhost:3000/test-guide/session?step=22-8) Do previews distinguish free and premium video?**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open a free class and a paid class as a guest.
- **Expected.** The free class offers playback, and the paid class shows its public preview and membership action.
- **Evidence.** Both titles and visible controls.

**[22-9](http://localhost:3000/test-guide/session?step=22-9) Do public rankings display usable data?**

- **Role and start.** Guest at `/leaderboard`.
- **Action.** Open the rankings and use each available leaderboard control.
- **Expected.** Rows or a clear empty state appear for each view with meaningful labels.
- **Evidence.** View labels and one displayed row or empty message.

**[22-10](http://localhost:3000/test-guide/session?step=22-10) Can visitors reach policies and contact aliases?**

- **Role and start.** Guest at `/contact`.
- **Action.** Open Contact, Privacy, Terms, Refund Policy, and the existing contact and policy aliases.
- **Expected.** Public pages render, and aliases show the same content as their primary pages.
- **Evidence.** Original and final URLs.

### Module 23 — Student dashboard

**[23-1](http://localhost:3000/test-guide/session?step=23-1) Does Overview show the learner's next step?**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open Overview for the enrolled fixture with an upcoming class; follow its class or lesson link.
- **Expected.** The next activity and learning progress refer to the signed-in student.
- **Evidence.** Heading, activity and destination.

**[23-2](http://localhost:3000/test-guide/session?step=23-2) Does homework move from submission to revision?**

- **Role and start.** Student and assigned coach at `/dashboard`.
- **Action.** Open assigned homework, submit an answer, then read the coach's review and resubmit if the workflow offers revision.
- **Expected.** The learner sees the actual submission and coach's feedback after reload.
- **Evidence.** Assignment title and saved state at each step.

**[23-3](http://localhost:3000/test-guide/session?step=23-3) Do notifications retain their read state?**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open an unread fixture notification, follow its link, then reload.
- **Expected.** The destination is accessible and the item remains read.
- **Evidence.** Notification text, destination and unread count.

**[23-4](http://localhost:3000/test-guide/session?step=23-4) Can an enrolled student find and join class?**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Open the enrolled classroom from the list and compare with an unenrolled student.
- **Expected.** The enrolled user sees the class and its join controls; the other user cannot open it.
- **Evidence.** Classroom name and visibility for both users.

**[23-5](http://localhost:3000/test-guide/session?step=23-5) Do attendance and leave requests survive reload?**

- **Role and start.** Student and assigned coach at `/dashboard/attendance`.
- **Action.** Compare the attendance totals with a marked session. Submit future leave for an enrolled batch, reload, then check the assigned coach and an unrelated user.
- **Expected.** Totals match the session, leave is saved once, and only authorized accounts can read it.
- **Evidence.** Attendance values, leave reason, coach notification and unrelated account result.

**[23-6](http://localhost:3000/test-guide/session?step=23-6) Do quiz answers and scores stay with the student?**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Open an assigned quiz, check the incomplete form, submit known answers, then reload or repeat.
- **Expected.** The attempt follows the quiz controls and the recorded score matches the answers.
- **Evidence.** Quiz title, score and attempt state.

**[23-7](http://localhost:3000/test-guide/session?step=23-7) Can students select an available coach and slot?**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Switch between two fixture coaches and pick a date with an available slot.
- **Expected.** Availability updates for the selected coach and the chosen slot appears in the summary.
- **Evidence.** Coach, date, slot and summary.

**[23-8](http://localhost:3000/test-guide/session?step=23-8) Does private booking validate and confirm the saved record?**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Try to continue without required information, then book with a complete disposable fixture and reload its confirmation.
- **Expected.** Missing information is identified; the confirmed page shows the saved coach, time and topic.
- **Evidence.** Validation message and record details.

**[23-9](http://localhost:3000/test-guide/session?step=23-9) Does Fees identify the next action for each record?**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open the page with both outstanding and settled fees.
- **Expected.** The outstanding item offers payment when eligible and the settled one shows its recorded state.
- **Evidence.** Fee titles, amounts and displayed actions.

**[23-10](http://localhost:3000/test-guide/session?step=23-10) Can a guardian see separate reports for both linked students?**

- **Role and start.** Linked guardian and unlinked student at `/dashboard/guardian`.
- **Action.** Sign in with two linked students, open their available reports, then compare with an unlinked account.
- **Expected.** Each learner has a separate report section, and unlinked accounts get no reports.
- **Evidence.** Linked learner names, month and unlinked result.

### Module 24 — Coach dashboard and teaching

**[24-1](http://localhost:3000/test-guide/session?step=24-1) Does Coach Overview show today's work?**

- **Role and start.** Coach at `/coach`.
- **Action.** Open Coach Overview with scheduled sessions and pending reviews.
- **Expected.** The summary and shortcuts refer to the assigned sessions and review queue.
- **Evidence.** Session and review counts and destinations.

**[24-2](http://localhost:3000/test-guide/session?step=24-2) Can coaches search their roster by name, email and batch?**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Run separate searches using a student name, email and assigned batch label.
- **Expected.** Matching assigned students appear for each supported search and unrelated students stay absent.
- **Evidence.** Search terms and returned roster entries.

**[24-3](http://localhost:3000/test-guide/session?step=24-3) Do all plan filters refine the roster?**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open All Plans, Beginner, Intermediate, Advanced, and Free Tier, including a plan with no matching fixture.
- **Expected.** Each shown student matches the selected tier and empty results have a clear message.
- **Evidence.** Selected filters and counts.

**[24-4](http://localhost:3000/test-guide/session?step=24-4) Can a coach mark a full batch at once?**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Select an assigned batch and use bulk attendance controls, then save.
- **Expected.** Each selected attendee has the saved status in the reloaded session.
- **Evidence.** Batch, session and status totals.

**[24-5](http://localhost:3000/test-guide/session?step=24-5) Can a coach correct attendance and add a remark?**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Edit a saved session, change one learner's status, add a remark, and verify as that learner.
- **Expected.** Coach and Student show the same corrected status and remark.
- **Evidence.** Before and after values and student readback.

**[24-6](http://localhost:3000/test-guide/session?step=24-6) Is attendance restricted to the assigned coach?**

- **Role and start.** Assigned and unassigned coaches at `/coach/attendance`.
- **Action.** Open the same batch as its coach and a second unassigned coach.
- **Expected.** Only the assigned coach can view and edit the batch attendance.
- **Evidence.** Batch label, allowed view and denied view.

**[24-7](http://localhost:3000/test-guide/session?step=24-7) Do Classroom list and detail reflect coach assignment?**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** Open an assigned classroom from Coach navigation; compare with another coach.
- **Expected.** The assigned coach sees the classroom controls and the other coach cannot use them.
- **Evidence.** Class title and control access.

**[24-8](http://localhost:3000/test-guide/session?step=24-8) Does the board reach the student after reload?**

- **Role and start.** Coach and enrolled student at `/coach/classrooms`.
- **Action.** Move a piece in an assigned classroom as coach, then reload the enrolled student's classroom.
- **Expected.** The student sees the shared position and cannot make a coach-only board change.
- **Evidence.** Move, reloaded position and student controls.

**[24-9](http://localhost:3000/test-guide/session?step=24-9) Does Schedule group assigned batches by branch?**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** Open Schedule as two coaches with different assignments.
- **Expected.** Each sees the applicable branches, batch days and times.
- **Evidence.** Coach, branch and schedule labels.

**[24-10](http://localhost:3000/test-guide/session?step=24-10) Can managers edit only their branch without creating an overlap?**

- **Role and start.** Coach at `/coach/schedule/branches`.
- **Action.** Save a valid assigned schedule, reload, and try an overlapping entry on the same disposable branch.
- **Expected.** The valid schedule persists and the overlap is rejected.
- **Evidence.** Old and new schedule and overlap message.

### Module 25 — Coach reviews and competitions

**[25-1](http://localhost:3000/test-guide/session?step=25-1) Can coaches find a review by student or game?**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Search using a seeded learner and a distinctive game title.
- **Expected.** The appropriate assigned review is shown for each search.
- **Evidence.** Queries and visible review titles.

**[25-2](http://localhost:3000/test-guide/session?step=25-2) Do all review status filters work?**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Switch among all, pending, in review and completed.
- **Expected.** Each filter lists only the corresponding reviews or shows its empty state.
- **Evidence.** Status labels and matching entries.

**[25-3](http://localhost:3000/test-guide/session?step=25-3) Can a coach claim an assigned pending review?**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Open a pending review and claim it, then reload the detail.
- **Expected.** The saved coach assignment and new state appear.
- **Evidence.** Review ID, coach and saved state.

**[25-4](http://localhost:3000/test-guide/session?step=25-4) Can coaches save feedback and an annotated game?**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Add feedback, a study plan, and an annotated PGN to a disposable assigned review.
- **Expected.** All saved sections reappear after reload and the game viewer opens the intended position.
- **Evidence.** Saved section names and position.

**[25-5](http://localhost:3000/test-guide/session?step=25-5) Does completed feedback reach the student?**

- **Role and start.** Coach and student at `/coach/reviews`.
- **Action.** Complete a review and open the corresponding student dashboard in a separate session.
- **Expected.** The student can see their own completed feedback and next steps.
- **Evidence.** Review title, completion state and feedback excerpt.

**[25-6](http://localhost:3000/test-guide/session?step=25-6) Can a different coach open that private review?**

- **Role and start.** Assigned and unassigned coaches at `/coach/reviews`.
- **Action.** Compare the assigned coach with an unrelated coach using the same review link.
- **Expected.** Only the assigned coach sees private feedback or editing controls.
- **Evidence.** Both roles' visible outcomes.

**[25-7](http://localhost:3000/test-guide/session?step=25-7) Can staff publish a round and correct a result?**

- **Role and start.** Coach at `/coach/tournaments`.
- **Action.** Open a disposable event, publish a round, record a result and correct it.
- **Expected.** Standings reflect the corrected score after reload.
- **Evidence.** Round, original and corrected score.

**[25-8](http://localhost:3000/test-guide/session?step=25-8) What happens with stale edits and seat holds?**

- **Role and start.** Coach at `/coach/tournaments`.
- **Action.** Open the same event in two staff tabs and use available controls to make sequential edits. Confirm an active hold in the dedicated payment fixture.
- **Expected.** A stale edit cannot silently overwrite the saved result; active holds count toward capacity.
- **Evidence.** Saved score, conflict result and capacity.

**[25-9](http://localhost:3000/test-guide/session?step=25-9) Can staff set up an exhibition with valid board options?**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Try incomplete setup, then create a disposable exhibition with named boards and time settings.
- **Expected.** Only valid setup is accepted and each board is listed with its invite.
- **Evidence.** Validation message and saved board labels.

**[25-10](http://localhost:3000/test-guide/session?step=25-10) Are exhibition moves and clocks isolated by board?**

- **Role and start.** Coach and invited students at `/coach/exhibitions`.
- **Action.** Join two boards in one event, make a move on one and reload both.
- **Expected.** The played board keeps its move and clock state while the other stays independent.
- **Evidence.** Positions and clock evidence from both boards.

### Module 26 — Coach and Admin AI tools

**[26-1](http://localhost:3000/test-guide/session?step=26-1) Do both staff workspaces open their own AI Tools?**

- **Role and start.** Coach at `/coach/ai-tools` and Admin at `/admin/ai-tools`.
- **Action.** Open Coach and Admin AI Tools in their respective sessions and follow their workspace navigation.
- **Expected.** Both workspaces open the tools inside their own portal.
- **Evidence.** Headers and final URLs.

**[26-2](http://localhost:3000/test-guide/session?step=26-2) Does Curriculum generate a usable chess lesson?**

- **Role and start.** Coach at `/coach/ai-tools` and Admin at `/admin/ai-tools`.
- **Action.** In each staff workspace, provide a level and opening theme and submit with a configured model.
- **Expected.** Output includes the requested topic, level and actionable drills.
- **Evidence.** Workspace and a relevant drill.

**[26-3](http://localhost:3000/test-guide/session?step=26-3) Does Student Report reflect the selected student?**

- **Role and start.** Coach at `/coach/ai-tools` and Admin at `/admin/ai-tools`.
- **Action.** In both workspaces, select a permitted learner with fixture progress and generate a report.
- **Expected.** The report stays tied to that learner and reflects their progress.
- **Evidence.** Student fixture and matching report details.

**[26-4](http://localhost:3000/test-guide/session?step=26-4) Does the PGN annotator discuss the uploaded game?**

- **Role and start.** Coach at `/coach/ai-tools` and Admin at `/admin/ai-tools`.
- **Action.** In both workspaces, paste a valid short PGN and run annotation.
- **Expected.** The response refers to moves present in the supplied game.
- **Evidence.** Supplied move and corresponding annotation.

**[26-5](http://localhost:3000/test-guide/session?step=26-5) Can staff draft a targeted announcement?**

- **Role and start.** Coach at `/coach/ai-tools` and Admin at `/admin/ai-tools`.
- **Action.** Open Announcement in both workspaces and enter an audience and explicit event date.
- **Expected.** The draft includes that audience and date without publishing automatically.
- **Evidence.** Inputs and draft excerpt.

**[26-6](http://localhost:3000/test-guide/session?step=26-6) Do AI tabs validate required fields?**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Clear each required form field, then attempt to submit.
- **Expected.** The invalid input is identified and the form remains usable.
- **Evidence.** Tab names and validation messages.

**[26-7](http://localhost:3000/test-guide/session?step=26-7) Can staff copy the generated result?**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Generate a permitted result and use the offered copy control.
- **Expected.** The clipboard contains the displayed result and the interface confirms copying.
- **Evidence.** Copied excerpt and feedback label.

**[26-8](http://localhost:3000/test-guide/session?step=26-8) Can staff recover when generation is unavailable?**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Use the disposable offline AI fixture and submit a valid request.
- **Expected.** The visible fallback or error identifies the unavailable model and leaves input available.
- **Evidence.** Message and preserved input.

**[26-9](http://localhost:3000/test-guide/session?step=26-9) Can coaches pick only assigned students?**

- **Role and start.** Coach at `/coach/ai-tools` and Admin at `/admin/ai-tools`.
- **Action.** Compare the student picker as assigned coach and Admin; look for a known unassigned learner.
- **Expected.** Coach options are restricted to assigned learners and Admin can select the academy fixture.
- **Evidence.** Visible and hidden learners across both accounts.

**[26-10](http://localhost:3000/test-guide/session?step=26-10) Does successful generation create an audit record?**

- **Role and start.** Staff and Admin at `/admin/collections/audit-logs`.
- **Action.** Generate once with a configured sandbox, then open audit logs as Admin.
- **Expected.** The record shows the staff role and tool for that execution.
- **Evidence.** Tool, actor and matching audit time.

### Module 27 — Payload Admin and CMS

**[27-1](http://localhost:3000/test-guide/session?step=27-1) Can Admin reach all configured management areas?**

- **Role and start.** Admin at `/admin`.
- **Action.** Open each visible collection, global and custom operations link. Open a seeded record where one exists.
- **Expected.** The correct list, global settings or operations view loads, and private Admin navigation stays in /admin.
- **Evidence.** Area, URL and sample record or empty state.

**[27-2](http://localhost:3000/test-guide/session?step=27-2) Can Admin manage account roles and guardian links?**

- **Role and start.** Admin and guardian at `/admin/collections/users`.
- **Action.** Open a newly registered disposable user, verify Student role, create a guardian link and read it back.
- **Expected.** Role and linked learner persist and the guardian sees only that report.
- **Evidence.** User ID, saved roles and guardian readback.

**[27-3](http://localhost:3000/test-guide/session?step=27-3) Can Admin enroll a new student in an assigned branch?**

- **Role and start.** Admin, coach, and student at `/admin/collections/batches`.
- **Action.** Create or reconcile a disposable branch and batch, assign the coach and enroll the newly registered learner.
- **Expected.** Both enrolled student and assigned coach can open the same batch.
- **Evidence.** Branch, batch and two browser readbacks.

**[27-4](http://localhost:3000/test-guide/session?step=27-4) Does Admin availability reach private booking?**

- **Role and start.** Admin and student at `/admin/collections/coach-availability`.
- **Action.** Save recurring availability for an eligible coach and check private booking and the related booking record.
- **Expected.** The student sees matching slots and Admin can find the saved booking for that coach.
- **Evidence.** Schedule, slot and booking ID.

**[27-5](http://localhost:3000/test-guide/session?step=27-5) Can Admin connect course, video and progress records?**

- **Role and start.** Admin at `/admin/collections/courses`.
- **Action.** Open the three management areas, save or reconcile a disposable course and video, and read the enrolled learner's progress.
- **Expected.** The published content appears in its public catalog and learner progress is associated with the learner.
- **Evidence.** Course, video and progress records.

**[27-6](http://localhost:3000/test-guide/session?step=27-6) Can Admin provision teaching and assessment content?**

- **Role and start.** Admin and student at `/admin/collections/classrooms`.
- **Action.** Set up a classroom, quiz and homework assignment for the connected batch and open them as the enrolled student.
- **Expected.** The student sees only the named eligible content and can begin the work.
- **Evidence.** CMS IDs and student-visible titles.

**[27-7](http://localhost:3000/test-guide/session?step=27-7) Do draft, preview and publish work for Pages and Posts?**

- **Role and start.** Admin at `/admin/collections/pages`.
- **Action.** Create disposable drafts in both editors, preview, publish, and reload the public URLs.
- **Expected.** Guests see only published versions, and the CMS retains the edits after reload.
- **Evidence.** Draft and published URLs and titles.

**[27-8](http://localhost:3000/test-guide/session?step=27-8) Can Admin publish categorized content with an image?**

- **Role and start.** Admin at `/admin/collections/media`.
- **Action.** Upload an allowed test image, assign a category and use it in a disposable achievement.
- **Expected.** The image and category are saved and the achievement renders publicly.
- **Evidence.** Media entry, category and public detail.

**[27-9](http://localhost:3000/test-guide/session?step=27-9) Do navigation and branding changes reach the public site?**

- **Role and start.** Admin at `/admin`.
- **Action.** Edit disposable Header, Footer and Academy Branding values one at a time and inspect their public locations and search entry.
- **Expected.** Each saved change appears in the corresponding location; restore original values afterward.
- **Evidence.** Before, after and restored values.

**[27-10](http://localhost:3000/test-guide/session?step=27-10) Can Admin trace an inquiry and its related records?**

- **Role and start.** Admin at `/admin/collections/contact`.
- **Action.** Open the journey inquiry and inspect the notifications and audit records relevant to the test actions.
- **Expected.** The correct inquiry and attributable records can be found without exposing them publicly.
- **Evidence.** Inquiry reference and related record labels.

### Module 28 — Payments and academy operations

**[28-1](http://localhost:3000/test-guide/session?step=28-1) Do plans show the selected billing cycle and price?**

- **Role and start.** Student at `/plans`.
- **Action.** Switch monthly and yearly and select Intermediate using the appropriate payment preferences.
- **Expected.** The displayed price, billing cycle and checkout summary agree.
- **Evidence.** Both prices, selected currency and checkout summary.

**[28-2](http://localhost:3000/test-guide/session?step=28-2) Do payment choices match the selected region?**

- **Role and start.** Student at `/plans`.
- **Action.** Change the payment region or method where supported and compare the options.
- **Expected.** Supported choices are clear and unsupported choices cannot proceed.
- **Evidence.** Selections and displayed method or error.

**[28-3](http://localhost:3000/test-guide/session?step=28-3) Does membership activation unlock the correct lesson?**

- **Role and start.** Student at `/plans`.
- **Action.** Complete a configured sandbox subscription, then sign in again and play the previously locked lesson.
- **Expected.** The selected tier and correct expiry are saved, and the lesson becomes playable.
- **Evidence.** Cycle, expiry, receipt and lesson title.

**[28-4](http://localhost:3000/test-guide/session?step=28-4) Can a student recover from failed or cancelled checkout?**

- **Role and start.** Student at `/plans`.
- **Action.** Open a disposable checkout and cancel or use the provider's failure option.
- **Expected.** The site shows the outcome and leaves the previous entitlement intact.
- **Evidence.** Return message and before/after entitlement.

**[28-5](http://localhost:3000/test-guide/session?step=28-5) Does private coaching payment confirm the chosen slot?**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Complete a sandbox booking payment and open the saved confirmation.
- **Expected.** The paid booking is confirmed once for the selected coach and slot.
- **Evidence.** Sandbox reference and booking record.

**[28-6](http://localhost:3000/test-guide/session?step=28-6) Does a paid fee reconcile with the Admin ledger?**

- **Role and start.** Student at `/dashboard/fees` and Admin at `/admin/collections/academy-fees`.
- **Action.** Pay the journey fee in the sandbox and verify it as Student and Admin.
- **Expected.** Balance, transaction and receipt match between portals.
- **Evidence.** Fee ID, amount, status and receipt reference.

**[28-7](http://localhost:3000/test-guide/session?step=28-7) Is a paid event seat reserved for the buyer exactly once?**

- **Role and start.** Student at `/tournaments/walkthrough-paid-academy-cup`.
- **Action.** Complete sandbox tournament payment and reload the event and ledger.
- **Expected.** One entrant and one settled order remain for the buyer.
- **Evidence.** Registration count, paid order and public standings link.

**[28-8](http://localhost:3000/test-guide/session?step=28-8) Do repeated sandbox payment events settle once?**

- **Role and start.** Student at `/dashboard/fees` and Admin at `/admin/collections/academy-fees`.
- **Action.** Repeat a signed sandbox event using the existing local payment fixture and check the ledger.
- **Expected.** The order remains settled once and no receipt or fee entry duplicates.
- **Evidence.** Event reference and before/after counts.

**[28-9](http://localhost:3000/test-guide/session?step=28-9) Are payment settings restricted to Admin?**

- **Role and start.** Admin, Coach, and Student at `/admin`.
- **Action.** Open Payment Settings as Admin and compare the same page with Coach and Student.
- **Expected.** Only Admin can see the settings and sensitive fields remain protected as designed.
- **Evidence.** Role, destination and visible controls.

**[28-10](http://localhost:3000/test-guide/session?step=28-10) Does month-end maintenance create each record once?**

- **Role and start.** Admin, student, and guardian at `/admin`.
- **Action.** Run maintenance twice for the connected batch and guardian, then inspect issued fees, reminders and reports.
- **Expected.** One record of each expected kind exists for its period and authorized recipients can see it.
- **Evidence.** Period and counts after each run.

### Module 29 — Chess tools and game history

**[29-1](http://localhost:3000/test-guide/session?step=29-1) Can a guest create a sparring room and share its invite?**

- **Role and start.** Guest at `/play`.
- **Action.** Choose a time control and color, create a room, and open the invitation in another context.
- **Expected.** Each context sees its own seat in the same room.
- **Evidence.** Room path and player colors.

**[29-2](http://localhost:3000/test-guide/session?step=29-2) Do legal moves synchronize between two players?**

- **Role and start.** Guest at `/play`.
- **Action.** Play a legal move in each seat and compare both boards.
- **Expected.** Both views show the same position and player to move.
- **Evidence.** Moves and final position.

**[29-3](http://localhost:3000/test-guide/session?step=29-3) Can a player reconnect to the same seat and clock?**

- **Role and start.** Guest at `/play`.
- **Action.** Reload one active seat after a move and compare the board and clocks.
- **Expected.** Seat and position persist, and clocks remain consistent with elapsed time.
- **Evidence.** Seat, position and before/after clock readings.

**[29-4](http://localhost:3000/test-guide/session?step=29-4) Can a player switch computer color and start again?**

- **Role and start.** Guest at `/play/computer`.
- **Action.** Choose an opponent and color, play a legal move and reset the board.
- **Expected.** The computer responds legally and reset returns to the expected starting state.
- **Evidence.** Color, reply move and reset position.

**[29-5](http://localhost:3000/test-guide/session?step=29-5) Does the puzzle archive use the selected calendar date?**

- **Role and start.** Guest at `/puzzles`.
- **Action.** Open today's fixture and the adjacent seeded date using the picker.
- **Expected.** Each date resolves to its matching puzzle.
- **Evidence.** Selected dates and puzzle titles.

**[29-6](http://localhost:3000/test-guide/session?step=29-6) Do solved puzzles persist in the learner's history?**

- **Role and start.** Student at `/puzzles`.
- **Action.** Solve a seeded puzzle as an enrolled learner and reload the relevant progress view.
- **Expected.** Completion and history retain the single solved attempt.
- **Evidence.** Puzzle and final progress.

**[29-7](http://localhost:3000/test-guide/session?step=29-7) Can users correct an invalid FEN and continue editing?**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Enter an invalid FEN, then load a valid fixture and make an allowed board edit.
- **Expected.** Validation identifies the invalid position, and valid edits update the FEN.
- **Evidence.** Invalid message and before/after valid FEN.

**[29-8](http://localhost:3000/test-guide/session?step=29-8) Does game replay follow the keyboard and available variations?**

- **Role and start.** Guest at `/games`.
- **Action.** Open a seeded game, use Next and Previous with the keyboard, then inspect any available variation controls.
- **Expected.** The board or move list tracks navigation accurately.
- **Evidence.** Move numbers and positions.

**[29-9](http://localhost:3000/test-guide/session?step=29-9) Does PGN import handle malformed and repeated input?**

- **Role and start.** Admin at `/admin/collections/games`.
- **Action.** Import a valid test game and repeat it, then use malformed chess notation.
- **Expected.** The import reports parse errors and avoids duplicate game records.
- **Evidence.** Import results and record count.

**[29-10](http://localhost:3000/test-guide/session?step=29-10) Do refreshed archives stay with the linked player?**

- **Role and start.** Student at `/games/external`.
- **Action.** Refresh configured fixture histories, open the learner's game list, and compare an unrelated account.
- **Expected.** The linked account can see and replay its imported games, with no duplicates or access for the other account.
- **Evidence.** Archive source, counts and unrelated result.

### Module 30 — Release and role verification

**[30-1](http://localhost:3000/test-guide/session?step=30-1) Can each role navigate every portal tab on desktop and mobile?**

- **Role and start.** Student, Coach, and Admin at `/`.
- **Action.** For Student, Coach and Admin, use portal menus at desktop and mobile sizes and open every available tab.
- **Expected.** Each menu keeps its own portal and every visible destination opens.
- **Evidence.** Role, viewport and paths visited.

**[30-2](http://localhost:3000/test-guide/session?step=30-2) Do private deep links survive sign-in and stop at sign-out?**

- **Role and start.** Guest and Student at `/dashboard/fees`.
- **Action.** Open an authorized nested route as guest, sign in, then sign out and use browser Back.
- **Expected.** The intended route resumes after sign-in and private data stays protected after sign-out.
- **Evidence.** Initial, resumed and final URLs.

**[30-3](http://localhost:3000/test-guide/session?step=30-3) Are role boundaries consistent across pages and APIs?**

- **Role and start.** Student, Coach, and Admin at `/coach/schedule`.
- **Action.** Use synthetic accounts to compare authorized and unauthorized access to the same portal pages and scoped resources.
- **Expected.** Public links still work and private content appears only to the assigned role.
- **Evidence.** Role, page outcome and authorized status.

**[30-4](http://localhost:3000/test-guide/session?step=30-4) Are private records isolated between accounts with the same role?**

- **Role and start.** Student and unrelated student at `/dashboard/book-session`.
- **Action.** Compare a booking, fee and classroom as the owning and unrelated seeded student.
- **Expected.** The owner can open the records and the other student sees none of their private details.
- **Evidence.** Record references and outcomes per account.

**[30-5](http://localhost:3000/test-guide/session?step=30-5) How do private pages handle missing records?**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Follow a removed test classroom, quiz or booking link as its intended role.
- **Expected.** A usable missing-record state appears inside the portal or returns to an appropriate dashboard page.
- **Evidence.** Requested and final paths and message.

**[30-6](http://localhost:3000/test-guide/session?step=30-6) Do sparse and unavailable states explain the next step?**

- **Role and start.** Coach and student at `/coach/schedule`.
- **Action.** Open empty roster, schedule and booking views with dedicated fixtures; compare an offline feature.
- **Expected.** Each view shows an accurate empty or unavailable state and keeps working navigation.
- **Evidence.** Fixture, view and visible message.

**[30-7](http://localhost:3000/test-guide/session?step=30-7) Can the attendance form be completed with a keyboard?**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Tab to Request leave, open the dialog, use only the keyboard to complete or cancel it, and check restored focus.
- **Expected.** Labels are readable, focus remains within the dialog, and it returns to the trigger after closing.
- **Evidence.** Focus order, labels and any validation text.

**[30-8](http://localhost:3000/test-guide/session?step=30-8) Do key pages fit a narrow screen?**

- **Role and start.** Guest, Student, Coach, and Admin at `/`.
- **Action.** At 390px and 320px, open public navigation, student booking, coach attendance and an Admin list.
- **Expected.** Primary controls remain reachable and the page does not overflow horizontally.
- **Evidence.** Viewport, page and any scrolling container.

**[30-9](http://localhost:3000/test-guide/session?step=30-9) Does the sitemap include only public pages?**

- **Role and start.** Guest at `/sitemap.xml`.
- **Action.** Open the generated sitemap and inspect public entries and protected paths.
- **Expected.** Published public pages are represented, with private workspace and user-specific URLs excluded.
- **Evidence.** Example listed URLs and exclusion results.

**[30-10](http://localhost:3000/test-guide/session?step=30-10) Can QA find, save, resume and export a check?**

- **Role and start.** Local QA tester at `/test-guide`.
- **Action.** Find a new check using guide search, enter an observation, reload, resume and export evidence.
- **Expected.** The correct ID retains its saved outcome and the export includes it.
- **Evidence.** Search term, ID, restored state and export filename.

### Module 31 — Additional browser workflows and client demo

For a client presentation, run `pnpm demo:client` and open [the local academy demo](http://localhost:3105). It uses a separate loopback database and local media directory. Use `pnpm demo:client --serve-only` to reopen the seeded instance. The guide's Student, Coach and Admin accounts also work in that instance. The demo Guardian is `guardian@academy-demo.example` with password `DemoGuardian@2026`. Use the demo for a screen share. Payment and communication scenarios use fictional values.

Use these [demo sign-ins](http://localhost:3105/login) to compare memberships. Each account in this table uses `DemoStudent@2026`.

| Account | Email | What to show |
| --- | --- | --- |
| Free · Rohan Kapoor | `free@yourchessacademy.com` | Completed Board setup sample and the member lesson lock |
| Beginner · Meera Iyer | `beginner@yourchessacademy.com` | Riverside Foundations, a scored quiz, and the Beginner member lesson |
| Intermediate · Arjun Varma | `intermediate@yourchessacademy.com` | Westside Endgame Workshop and Active rook technique |
| Advanced · Isha Menon | `advanced@yourchessacademy.com` | Online Rapid Preparation, completed video progress, and Rapid endgame decisions |
| Expired Advanced · Kiran Desai | `expired@yourchessacademy.com` | Earlier quiz scores, a waived fee, and the membership lock on premium lessons |

The four tier examples have their own class, attendance, homework, quiz attempt, and fee records. To refresh a running demo, use `pnpm demo:client --seed-only`.

A short presentation path for **Your Chess Academy** is Home → Courses → Video Classes → **Board setup · Playback demo** → Tournaments. Then open **Pins, forks and safe king moves** as Aarav in Student → Classrooms, and show its quiz and attendance. In Coach → Students, search for **Ananya Rao**. In Guardian, open Aarav’s and Ananya’s separate reports. In Admin → Contacts, open **Beginner batch inquiry**. The live video provider is separate from this presentation instance.

**[31-1](http://localhost:3000/test-guide/session?step=31-1) Does resigning end the game for both players?**

- **Role and start.** Guest, two browsers at `/play`.
- **Action.** Open a sparring room from two browser contexts, play one move per seat, then have White resign. Reload Black's page and reopen the result from Recent Match History.
- **Expected.** Both show Black as the winner. The final board and result persist, and the lobby can reopen the match.
- **Evidence.** Winner, final board and result after reload.

**[31-2](http://localhost:3000/test-guide/session?step=31-2) Does the FEN studio load PGN and share the resulting position?**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Load malformed PGN, then a valid short game. Copy its FEN and inspect both Lichess links.
- **Expected.** Invalid notation leaves the board intact. The copied position and both links match the final board.
- **Evidence.** Input error, copied FEN and link paths.

**[31-3](http://localhost:3000/test-guide/session?step=31-3) Does game replay copy the current FEN and the full PGN?**

- **Role and start.** Guest at `/games`.
- **Action.** Open a game, step once, then copy FEN and PGN in sequence.
- **Expected.** FEN matches the displayed board. The PGN contains the full playable game.
- **Evidence.** Copied position and verified move count.

**[31-4](http://localhost:3000/test-guide/session?step=31-4) Can a student remove one saved external profile independently?**

- **Role and start.** Student at `/games/external`.
- **Action.** Save two test profiles, remove Chess.com, reload and switch to Lichess.
- **Expected.** The removed profile and its history control stay absent. The other profile remains linked.
- **Evidence.** Profile and history control state after reload.

**[31-5](http://localhost:3000/test-guide/session?step=31-5) Do single-class and class-pack prices reach checkout?**

- **Role and start.** Student at `/plans`.
- **Action.** Open Pay-Per-Class Sessions and inspect the single class, five-class pack and ten-class pack summaries.
- **Expected.** Each checkout has the selected package name and configured price.
- **Evidence.** Package titles and prices. Do not submit a payment.

**[31-6](http://localhost:3000/test-guide/session?step=31-6) Does a bank transfer draft leave payment pending?**

- **Role and start.** Student and Admin at `/plans`.
- **Action.** Start a demo monthly membership transfer with the WhatsApp handoff intercepted in the browser. Compare its reference to the ledger and check the learner's entitlement.
- **Expected.** The draft and pending ledger reference match. Membership is unchanged.
- **Evidence.** Pending reference, status and before/after membership. No money or message is sent.

**[31-7](http://localhost:3000/test-guide/session?step=31-7) Can a guest browse a populated client demo?**

- **Role and start.** Guest and Admin at `/courses`.
- **Action.** Open Courses, Video Classes, Games, Tournaments, Posts, and Achievements. Record seeded totals as Admin.
- **Expected.** All six catalogs open signed out and contain the demo records.
- **Evidence.** Visible pages and seeded collection totals.

**[31-8](http://localhost:3000/test-guide/session?step=31-8) Do the client demo accounts share connected records?**

- **Role and start.** Coach, Student, Guardian and Admin at `/dashboard`.
- **Action.** Open the demo coach roster, learner classroom and quiz, student fees, linked guardian report, and Admin branch list.
- **Expected.** The same demo learner and assigned academy records appear in their respective portals.
- **Evidence.** Learner, class, quiz, fee, guardian note and branch.

**[31-9](http://localhost:3000/test-guide/session?step=31-9) Does declining or accepting a draw update both chess boards?**

- **Role and start.** Guest in two browser contexts at `/play`.
- **Action.** In a sparring room, have White offer a draw and Black decline. Make a second offer, accept and reload.
- **Expected.** Declining leaves the game active. Accepting ends it for both players and preserves the final position after reload.
- **Evidence.** First offer state, accepted result and final board.

**[31-10](http://localhost:3000/test-guide/session?step=31-10) Does the board sound preference survive navigation and reload?**

- **Role and start.** Guest at `/puzzles`.
- **Action.** Mute board sounds in Puzzles, open and reload FEN Studio, then enable sound and return to Puzzles.
- **Expected.** Both pages reflect the same saved sound preference.
- **Evidence.** Button labels after mute, reload and re-enable.

#### WhatsApp fee reminders

For a local walkthrough, open module 31 in `/test-guide` on the client demo, or select checks `31-11,31-12,31-13,31-14,31-15` in the runner. The schedule and STOP check uses a separate disposable database and a simulated provider.

**[31-11](http://localhost:3000/test-guide/session?step=31-11) Can an admin test WhatsApp fee reminders and review the history?**

- **Role and start.** Admin on the local client demo at `/admin/whatsapp-fee-reminders`.
- **Action.** Check the connection, preview the sample message, send a test, and search delivery history for `January academy fee`.
- **Expected.** The page identifies simulation mode. The history shows the fictional student, a masked staff number, and `Simulated` status. The default schedule shows 3 days before, on the due date, and 3 days overdue at 8:30 a.m. IST.
- **Evidence.** Test confirmation, matching history row, and displayed stages.

**[31-12](http://localhost:3000/test-guide/session?step=31-12) Does the reminder schedule require a test before activation?**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** In the client demo, enter an unused template name and try to enable reminders. Save with reminders off and the overdue stage unchecked, then reload and restore the original settings.
- **Expected.** Activation is rejected for the untested template. The saved off and overdue settings persist after reload.
- **Evidence.** Activation error, saved settings after reload, and restoration.

**[31-13](http://localhost:3000/test-guide/session?step=31-13) Does replacing the WhatsApp billing number clear consent?**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** On a disposable learner record, save a fictional guardian number and record consent. Reopen the learner, replace the number and save. Remove the disposable learner when done.
- **Expected.** The original contact has a recorded consent date. The replacement number is saved with opt-in off and no consent date.
- **Evidence.** Recipient type, presence of the original consent date, and opt-in state after replacement. Mask the number in evidence.

**[31-14](http://localhost:3000/test-guide/session?step=31-14) Can guests, students, or coaches access WhatsApp fee reminders?**

- **Role and start.** Guest, Student, Coach at `/admin/whatsapp-fee-reminders`.
- **Action.** Open the Admin page and call its settings and test-send endpoints in separate guest, student and coach sessions.
- **Expected.** Guests reach Admin sign-in. Students and coaches return to their dashboards. All three sessions receive HTTP 403 from the endpoints.
- **Evidence.** Redirect destinations and response codes.

**[31-15](http://localhost:3000/test-guide/session?step=31-15) Does the scheduled job honor balances, consent, and delivery outcomes?**

- **Role and start.** Admin and local QA tester at `/admin/whatsapp-fee-reminders`.
- **Action.** Open the Admin page on the client demo. Run the four WhatsApp fee integration tests against a disposable loopback MongoDB fixture.
- **Expected.** All three reminder stages run once for eligible fees. Paid and waived fees are skipped. Signed STOP revokes consent for a shared number. Delivery status progresses and uncertain sends are flagged for review.
- **Evidence.** Simulation banner and the four integration test results.

### Set up live WhatsApp fee reminders

1. In WhatsApp Manager, create an approved Utility template using the body shown under **Template setup in WhatsApp Manager**. Choose five positional text variables. Add its name and language in Admin and save.
2. Set `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, and an approved `WHATSAPP_TEST_NUMBER` with its country code in the server environment. Give the token permission to manage the WhatsApp Business account and send messages. Configure the callback to the public HTTPS URL ending in `/api/webhooks/whatsapp`, and subscribe the sender’s WhatsApp Business account to `messages`. Confirm the existing daily maintenance cron and `CRON_SECRET` are configured. [Meta webhook setup](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/overview/)
3. Choose **Check connection**, then **Send test message**. Confirm the test arrived on the staff phone and **Refresh history** until it shows **Delivered** or **Read**.
4. Open each participating learner’s user record and add the approved billing contact. Use a parent or guardian for minors and record how they agreed to reminders. Enable the desired stages in Admin. Use **Delivery history** to investigate failed or uncertain sends. When someone asks to stop by another channel, clear their consent in Admin.

<!-- BEGIN expanded academy checks -->

### Module 32 — Public academy, enrollment and site information

**[32-1](http://localhost:3000/test-guide/session?step=32-1) Chess tools shows A Complete Chess Ecosystem**

- **Role and start.** Guest at `/tools`.
- **Action.** Open /tools and locate the A Complete Chess Ecosystem heading.
- **Expected.** The A Complete Chess Ecosystem heading is visible on the page for this role.
- **Evidence.** Record the visible A Complete Chess Ecosystem heading.

**[32-2](http://localhost:3000/test-guide/session?step=32-2) Learning roadmap shows The Road to Chess Mastery**

- **Role and start.** Guest at `/roadmap`.
- **Action.** Open /roadmap and locate the The Road to Chess Mastery heading.
- **Expected.** The The Road to Chess Mastery heading is visible on the page for this role.
- **Evidence.** Record the visible The Road to Chess Mastery heading.

**[32-3](http://localhost:3000/test-guide/session?step=32-3) Learning roadmap shows Beginner Foundations**

- **Role and start.** Guest at `/roadmap`.
- **Action.** Open /roadmap and locate the Beginner Foundations heading.
- **Expected.** The Beginner Foundations heading is visible on the page for this role.
- **Evidence.** Record the visible Beginner Foundations heading.

**[32-4](http://localhost:3000/test-guide/session?step=32-4) Learning roadmap shows Intermediate Tactician**

- **Role and start.** Guest at `/roadmap`.
- **Action.** Open /roadmap and locate the Intermediate Tactician heading.
- **Expected.** The Intermediate Tactician heading is visible on the page for this role.
- **Evidence.** Record the visible Intermediate Tactician heading.

**[32-5](http://localhost:3000/test-guide/session?step=32-5) Learning roadmap shows Advanced Strategist**

- **Role and start.** Guest at `/roadmap`.
- **Action.** Open /roadmap and locate the Advanced Strategist heading.
- **Expected.** The Advanced Strategist heading is visible on the page for this role.
- **Evidence.** Record the visible Advanced Strategist heading.

**[32-6](http://localhost:3000/test-guide/session?step=32-6) Learning roadmap shows Master / Tournament Elite**

- **Role and start.** Guest at `/roadmap`.
- **Action.** Open /roadmap and locate the Master / Tournament Elite heading.
- **Expected.** The Master / Tournament Elite heading is visible on the page for this role.
- **Evidence.** Record the visible Master / Tournament Elite heading.

**[32-7](http://localhost:3000/test-guide/session?step=32-7) Academy homepage shows Meet the coaching team**

- **Role and start.** Guest at `/`.
- **Action.** Open / and locate the Meet the coaching team heading.
- **Expected.** The Meet the coaching team heading is visible on the page for this role.
- **Evidence.** Record the visible Meet the coaching team heading.

**[32-8](http://localhost:3000/test-guide/session?step=32-8) Academy homepage shows Student achievements**

- **Role and start.** Guest at `/`.
- **Action.** Open / and locate the Student achievements heading.
- **Expected.** The Student achievements heading is visible on the page for this role.
- **Evidence.** Record the visible Student achievements heading.

**[32-9](http://localhost:3000/test-guide/session?step=32-9) Academy homepage shows Our four branches**

- **Role and start.** Guest at `/`.
- **Action.** Open / and locate the Our four branches heading.
- **Expected.** The Our four branches heading is visible on the page for this role.
- **Evidence.** Record the visible Our four branches heading.

**[32-10](http://localhost:3000/test-guide/session?step=32-10) Academy homepage shows Request a trial**

- **Role and start.** Guest at `/`.
- **Action.** Open / and locate the Request a trial button.
- **Expected.** The Request a trial button is visible on the page for this role.
- **Evidence.** Record the visible Request a trial button.

**[32-11](http://localhost:3000/test-guide/session?step=32-11) Events calendar shows Upcoming Tournaments & Events**

- **Role and start.** Guest at `/events`.
- **Action.** Open /events and locate the Upcoming Tournaments & Events heading.
- **Expected.** The Upcoming Tournaments & Events heading is visible on the page for this role.
- **Evidence.** Record the visible Upcoming Tournaments & Events heading.

**[32-12](http://localhost:3000/test-guide/session?step=32-12) Puzzle archive shows Puzzle Archive**

- **Role and start.** Guest at `/puzzles`.
- **Action.** Open /puzzles and locate the Puzzle Archive heading.
- **Expected.** The Puzzle Archive heading is visible on the page for this role.
- **Evidence.** Record the visible Puzzle Archive heading.

**[32-13](http://localhost:3000/test-guide/session?step=32-13) Frequently asked questions shows Who can join online classes?**

- **Role and start.** Guest at `/faq`.
- **Action.** Open /faq and locate the Who can join online classes? button.
- **Expected.** The Who can join online classes? button is visible on the page for this role.
- **Evidence.** Record the visible Who can join online classes? button.

**[32-14](http://localhost:3000/test-guide/session?step=32-14) Sign-in form shows Welcome Back**

- **Role and start.** Guest at `/login`.
- **Action.** Open /login and locate the Welcome Back heading.
- **Expected.** The Welcome Back heading is visible on the page for this role.
- **Evidence.** Record the visible Welcome Back heading.

**[32-15](http://localhost:3000/test-guide/session?step=32-15) Sign-in form shows Email Address**

- **Role and start.** Guest at `/login`.
- **Action.** Open /login and locate the Email Address label.
- **Expected.** The Email Address label is visible on the page for this role.
- **Evidence.** Record the visible Email Address label.

**[32-16](http://localhost:3000/test-guide/session?step=32-16) Sign-in form shows Password**

- **Role and start.** Guest at `/login`.
- **Action.** Open /login and locate the Password label.
- **Expected.** The Password label is visible on the page for this role.
- **Evidence.** Record the visible Password label.

**[32-17](http://localhost:3000/test-guide/session?step=32-17) Sign-in form shows Sign In to Account**

- **Role and start.** Guest at `/login`.
- **Action.** Open /login and locate the Sign In to Account button.
- **Expected.** The Sign In to Account button is visible on the page for this role.
- **Evidence.** Record the visible Sign In to Account button.

**[32-18](http://localhost:3000/test-guide/session?step=32-18) Application account form shows Full Name**

- **Role and start.** Guest at `/register`.
- **Action.** Open /register and locate the Full Name label.
- **Expected.** The Full Name label is visible on the page for this role.
- **Evidence.** Record the visible Full Name label.

**[32-19](http://localhost:3000/test-guide/session?step=32-19) Application account form shows Email**

- **Role and start.** Guest at `/register`.
- **Action.** Open /register and locate the Email label.
- **Expected.** The Email label is visible on the page for this role.
- **Evidence.** Record the visible Email label.

**[32-20](http://localhost:3000/test-guide/session?step=32-20) Application account form shows Password**

- **Role and start.** Guest at `/register`.
- **Action.** Open /register and locate the Password label.
- **Expected.** The Password label is visible on the page for this role.
- **Evidence.** Record the visible Password label.

**[32-21](http://localhost:3000/test-guide/session?step=32-21) New learner registration shows Create an Account**

- **Role and start.** Guest at `/register`.
- **Action.** Open /register and locate the Create an Account heading.
- **Expected.** The Create an Account heading is visible on the page for this role.
- **Evidence.** Record the visible Create an Account heading.

**[32-22](http://localhost:3000/test-guide/session?step=32-22) New learner registration shows Confirm Password**

- **Role and start.** Guest at `/register`.
- **Action.** Open /register and locate the Confirm Password label.
- **Expected.** The Confirm Password label is visible on the page for this role.
- **Evidence.** Record the visible Confirm Password label.

**[32-23](http://localhost:3000/test-guide/session?step=32-23) New learner registration shows Join Academy Now**

- **Role and start.** Guest at `/register`.
- **Action.** Open /register and locate the Join Academy Now button.
- **Expected.** The Join Academy Now button is visible on the page for this role.
- **Evidence.** Record the visible Join Academy Now button.

**[32-24](http://localhost:3000/test-guide/session?step=32-24) Admissions inquiry form shows Contact & Admissions**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Contact & Admissions heading.
- **Expected.** The Contact & Admissions heading is visible on the page for this role.
- **Evidence.** Record the visible Contact & Admissions heading.

**[32-25](http://localhost:3000/test-guide/session?step=32-25) Admissions inquiry form shows Academy Campus**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Academy Campus heading.
- **Expected.** The Academy Campus heading is visible on the page for this role.
- **Evidence.** Record the visible Academy Campus heading.

**[32-26](http://localhost:3000/test-guide/session?step=32-26) Admissions inquiry form shows Direct Phone & WhatsApp**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Direct Phone & WhatsApp heading.
- **Expected.** The Direct Phone & WhatsApp heading is visible on the page for this role.
- **Evidence.** Record the visible Direct Phone & WhatsApp heading.

**[32-27](http://localhost:3000/test-guide/session?step=32-27) Admissions inquiry form shows Official Admissions Email**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Official Admissions Email heading.
- **Expected.** The Official Admissions Email heading is visible on the page for this role.
- **Evidence.** Record the visible Official Admissions Email heading.

**[32-28](http://localhost:3000/test-guide/session?step=32-28) Admissions inquiry form shows Send us an Inquiry**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Send us an Inquiry heading.
- **Expected.** The Send us an Inquiry heading is visible on the page for this role.
- **Evidence.** Record the visible Send us an Inquiry heading.

**[32-29](http://localhost:3000/test-guide/session?step=32-29) Admissions inquiry form shows Book Free Assessment**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Book Free Assessment button.
- **Expected.** The Book Free Assessment button is visible on the page for this role.
- **Evidence.** Record the visible Book Free Assessment button.

**[32-30](http://localhost:3000/test-guide/session?step=32-30) Admissions inquiry form shows Beginner Foundation Course**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Beginner Foundation Course button.
- **Expected.** The Beginner Foundation Course button is visible on the page for this role.
- **Evidence.** Record the visible Beginner Foundation Course button.

**[32-31](http://localhost:3000/test-guide/session?step=32-31) Admissions inquiry form shows 1-on-1 Masterclass**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the 1-on-1 Masterclass button.
- **Expected.** The 1-on-1 Masterclass button is visible on the page for this role.
- **Evidence.** Record the visible 1-on-1 Masterclass button.

**[32-32](http://localhost:3000/test-guide/session?step=32-32) Admissions inquiry form shows Tournament Prep**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Tournament Prep button.
- **Expected.** The Tournament Prep button is visible on the page for this role.
- **Evidence.** Record the visible Tournament Prep button.

**[32-33](http://localhost:3000/test-guide/session?step=32-33) Admissions inquiry form shows General Inquiry**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the General Inquiry button.
- **Expected.** The General Inquiry button is visible on the page for this role.
- **Evidence.** Record the visible General Inquiry button.

**[32-34](http://localhost:3000/test-guide/session?step=32-34) Admissions inquiry form shows Your Name**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Your Name label.
- **Expected.** The Your Name label is visible on the page for this role.
- **Evidence.** Record the visible Your Name label.

**[32-35](http://localhost:3000/test-guide/session?step=32-35) Admissions inquiry form shows Email Address**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Email Address label.
- **Expected.** The Email Address label is visible on the page for this role.
- **Evidence.** Record the visible Email Address label.

**[32-36](http://localhost:3000/test-guide/session?step=32-36) Admissions inquiry form shows Phone / WhatsApp**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Phone / WhatsApp label.
- **Expected.** The Phone / WhatsApp label is visible on the page for this role.
- **Evidence.** Record the visible Phone / WhatsApp label.

**[32-37](http://localhost:3000/test-guide/session?step=32-37) Admissions inquiry form shows Subject**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Subject label.
- **Expected.** The Subject label is visible on the page for this role.
- **Evidence.** Record the visible Subject label.

**[32-38](http://localhost:3000/test-guide/session?step=32-38) Admissions inquiry form shows Detailed Message**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Detailed Message label.
- **Expected.** The Detailed Message label is visible on the page for this role.
- **Evidence.** Record the visible Detailed Message label.

**[32-39](http://localhost:3000/test-guide/session?step=32-39) Admissions inquiry form shows Send Message**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact and locate the Send Message button.
- **Expected.** The Send Message button is visible on the page for this role.
- **Evidence.** Record the visible Send Message button.

**[32-40](http://localhost:3000/test-guide/session?step=32-40) Monthly coaching fees shows Coaching fees**

- **Role and start.** Guest at `/plans`.
- **Action.** Open /plans and locate the Coaching fees heading.
- **Expected.** The Coaching fees heading is visible on the page for this role.
- **Evidence.** Record the visible Coaching fees heading.

**[32-41](http://localhost:3000/test-guide/session?step=32-41) Monthly coaching fees shows In person**

- **Role and start.** Guest at `/plans`.
- **Action.** Open /plans and locate the In person heading.
- **Expected.** The In person heading is visible on the page for this role.
- **Evidence.** Record the visible In person heading.

**[32-42](http://localhost:3000/test-guide/session?step=32-42) Monthly coaching fees shows Online worldwide**

- **Role and start.** Guest at `/plans`.
- **Action.** Open /plans and locate the Online worldwide heading.
- **Expected.** The Online worldwide heading is visible on the page for this role.
- **Evidence.** Record the visible Online worldwide heading.

**[32-43](http://localhost:3000/test-guide/session?step=32-43) Monthly coaching fees shows ₹700**

- **Role and start.** Guest at `/plans`.
- **Action.** Open /plans and locate the ₹700 content.
- **Expected.** The ₹700 content is visible on the page for this role.
- **Evidence.** Record the visible ₹700 text.

**[32-44](http://localhost:3000/test-guide/session?step=32-44) Monthly coaching fees shows ₹2,000–₹7,000**

- **Role and start.** Guest at `/plans`.
- **Action.** Open /plans and locate the ₹2,000–₹7,000 content.
- **Expected.** The ₹2,000–₹7,000 content is visible on the page for this role.
- **Evidence.** Record the visible ₹2,000–₹7,000 text.

**[32-45](http://localhost:3000/test-guide/session?step=32-45) Monthly coaching fees shows Arrange payment on WhatsApp**

- **Role and start.** Guest at `/plans`.
- **Action.** Open /plans and locate the Arrange payment on WhatsApp link.
- **Expected.** The Arrange payment on WhatsApp link is visible on the page for this role.
- **Evidence.** Record the visible Arrange payment on WhatsApp link.

**[32-46](http://localhost:3000/test-guide/session?step=32-46) Monthly coaching fees shows Ask about private coaching rates**

- **Role and start.** Guest at `/plans`.
- **Action.** Open /plans and locate the Ask about private coaching rates link.
- **Expected.** The Ask about private coaching rates link is visible on the page for this role.
- **Evidence.** Record the visible Ask about private coaching rates link.

**[32-47](http://localhost:3000/test-guide/session?step=32-47) Public homepage fits a 390-pixel mobile viewport**

- **Role and start.** Guest at `/`.
- **Action.** Open / at 390 by 844 pixels and check the Chanakkya Chess Academy heading and horizontal scrolling.
- **Expected.** The Chanakkya Chess Academy heading is visible and the page fits the viewport.
- **Evidence.** Record viewport and document widths and the visible heading.

**[32-48](http://localhost:3000/test-guide/session?step=32-48) Pricing page fits a 390-pixel mobile viewport**

- **Role and start.** Guest at `/plans`.
- **Action.** Open /plans at 390 by 844 pixels and check the Coaching fees heading and horizontal scrolling.
- **Expected.** The Coaching fees heading is visible and the page fits the viewport.
- **Evidence.** Record viewport and document widths and the visible heading.

**[32-49](http://localhost:3000/test-guide/session?step=32-49) Public Invest in Your Chess Excellence is available to student**

- **Role and start.** Student at `/plans`.
- **Action.** Open /plans in a student session and check the address and page content.
- **Expected.** The session stays on /plans and displays the Invest in Your Chess Excellence page.
- **Evidence.** Record the address and visible feature heading.

**[32-50](http://localhost:3000/test-guide/session?step=32-50) Public Invest in Your Chess Excellence is available to coach**

- **Role and start.** Coach at `/plans`.
- **Action.** Open /plans in a coach session and check the address and page content.
- **Expected.** The session stays on /plans and displays the Invest in Your Chess Excellence page.
- **Evidence.** Record the address and visible feature heading.

**[32-51](http://localhost:3000/test-guide/session?step=32-51) Public Invest in Your Chess Excellence is available to admin**

- **Role and start.** Admin at `/plans`.
- **Action.** Open /plans in a admin session and check the address and page content.
- **Expected.** The session stays on /plans and displays the Invest in Your Chess Excellence page.
- **Evidence.** Record the address and visible feature heading.

**[32-52](http://localhost:3000/test-guide/session?step=32-52) Admissions on a phone fits a 390-pixel mobile viewport**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact at 390 by 844 pixels and check the Send us an Inquiry heading and horizontal scrolling.
- **Expected.** The Send us an Inquiry heading is visible and the page fits the viewport.
- **Evidence.** Record viewport and document widths and the visible heading.

**[32-53](http://localhost:3000/test-guide/session?step=32-53) New learner registration fits a 390-pixel mobile viewport**

- **Role and start.** Guest at `/register`.
- **Action.** Open /register at 390 by 844 pixels and check the Create an Account heading and horizontal scrolling.
- **Expected.** The Create an Account heading is visible and the page fits the viewport.
- **Evidence.** Record viewport and document widths and the visible heading.

**[32-54](http://localhost:3000/test-guide/session?step=32-54) Contact the coach shows Call +91 96292 23331**

- **Role and start.** Guest at `/plans`.
- **Action.** Open /plans and locate the Call +91 96292 23331 link.
- **Expected.** The Call +91 96292 23331 link is visible on the page for this role.
- **Evidence.** Record the visible Call +91 96292 23331 link.


### Module 33 — Public curriculum, competitions and school news

**[33-1](http://localhost:3000/test-guide/session?step=33-1) Curriculum catalog shows Structured learning paths from Chanakkya Chess Academy**

- **Role and start.** Guest at `/courses`.
- **Action.** Open /courses and locate the Structured learning paths from Chanakkya Chess Academy content.
- **Expected.** The Structured learning paths from Chanakkya Chess Academy content is visible on the page for this role.
- **Evidence.** Record the visible Structured learning paths from Chanakkya Chess Academy text.

**[33-2](http://localhost:3000/test-guide/session?step=33-2) Curriculum catalog shows Courses Coming Soon**

- **Role and start.** Guest at `/courses`.
- **Action.** Open /courses and locate the Courses Coming Soon heading.
- **Expected.** The Courses Coming Soon heading is visible on the page for this role.
- **Evidence.** Record the visible Courses Coming Soon heading.

**[33-3](http://localhost:3000/test-guide/session?step=33-3) Curriculum catalog shows Our structured course library is being prepared**

- **Role and start.** Guest at `/courses`.
- **Action.** Open /courses and locate the Our structured course library is being prepared content.
- **Expected.** The Our structured course library is being prepared content is visible on the page for this role.
- **Evidence.** Record the visible Our structured course library is being prepared text.

**[33-4](http://localhost:3000/test-guide/session?step=33-4) Curriculum catalog shows Browse Video Classes Instead**

- **Role and start.** Guest at `/courses`.
- **Action.** Open /courses and locate the Browse Video Classes Instead link.
- **Expected.** The Browse Video Classes Instead link is visible on the page for this role.
- **Evidence.** Record the visible Browse Video Classes Instead link.

**[33-5](http://localhost:3000/test-guide/session?step=33-5) Course library shows Chess Courses**

- **Role and start.** Guest at `/courses`.
- **Action.** Open /courses and locate the Chess Courses heading.
- **Expected.** The Chess Courses heading is visible on the page for this role.
- **Evidence.** Record the visible Chess Courses heading.

**[33-6](http://localhost:3000/test-guide/session?step=33-6) Video learning options shows Login to Access**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the Login to Access link.
- **Expected.** The Login to Access link is visible on the page for this role.
- **Evidence.** Record the visible Login to Access link.

**[33-7](http://localhost:3000/test-guide/session?step=33-7) Video learning options shows Browse Lessons**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the Browse Lessons link.
- **Expected.** The Browse Lessons link is visible on the page for this role.
- **Evidence.** Record the visible Browse Lessons link.

**[33-8](http://localhost:3000/test-guide/session?step=33-8) Video learning options shows View Plans**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the View Plans link.
- **Expected.** The View Plans link is visible on the page for this role.
- **Evidence.** Record the visible View Plans link.

**[33-9](http://localhost:3000/test-guide/session?step=33-9) Video learning options shows Comprehensive video library**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the Comprehensive video library content.
- **Expected.** The Comprehensive video library content is visible on the page for this role.
- **Evidence.** Record the visible Comprehensive video library text.

**[33-10](http://localhost:3000/test-guide/session?step=33-10) Unpublished lessons shows No lessons found**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the No lessons found heading.
- **Expected.** The No lessons found heading is visible on the page for this role.
- **Evidence.** Record the visible No lessons found heading.

**[33-11](http://localhost:3000/test-guide/session?step=33-11) Unpublished lessons shows Try using broader terms**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the Try using broader terms content.
- **Expected.** The Try using broader terms content is visible on the page for this role.
- **Evidence.** Record the visible Try using broader terms text.

**[33-12](http://localhost:3000/test-guide/session?step=33-12) Unpublished lessons shows Clear all filters**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the Clear all filters button.
- **Expected.** The Clear all filters button is visible on the page for this role.
- **Evidence.** Record the visible Clear all filters button.

**[33-13](http://localhost:3000/test-guide/session?step=33-13) Video difficulty filter selects all**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Choose all in the difficulty list.
- **Expected.** The selected level persists and the lesson results resolve.
- **Evidence.** Record the selected difficulty and the empty library message.

**[33-14](http://localhost:3000/test-guide/session?step=33-14) Video difficulty filter selects beginner**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Choose beginner in the difficulty list.
- **Expected.** The selected level persists and the lesson results resolve.
- **Evidence.** Record the selected difficulty and the empty library message.

**[33-15](http://localhost:3000/test-guide/session?step=33-15) Video difficulty filter selects intermediate**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Choose intermediate in the difficulty list.
- **Expected.** The selected level persists and the lesson results resolve.
- **Evidence.** Record the selected difficulty and the empty library message.

**[33-16](http://localhost:3000/test-guide/session?step=33-16) Video difficulty filter selects advanced**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Choose advanced in the difficulty list.
- **Expected.** The selected level persists and the lesson results resolve.
- **Evidence.** Record the selected difficulty and the empty library message.

**[33-17](http://localhost:3000/test-guide/session?step=33-17) Video browsing controls shows Master Chess with Video Lessons**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the Master Chess with Video Lessons heading.
- **Expected.** The Master Chess with Video Lessons heading is visible on the page for this role.
- **Evidence.** Record the visible Master Chess with Video Lessons heading.

**[33-18](http://localhost:3000/test-guide/session?step=33-18) Video browsing controls shows All Categories**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the All Categories button.
- **Expected.** The All Categories button is visible on the page for this role.
- **Evidence.** Record the visible All Categories button.

**[33-19](http://localhost:3000/test-guide/session?step=33-19) Video browsing controls shows Opening**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the Opening button.
- **Expected.** The Opening button is visible on the page for this role.
- **Evidence.** Record the visible Opening button.

**[33-20](http://localhost:3000/test-guide/session?step=33-20) Video browsing controls shows Middlegame**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the Middlegame button.
- **Expected.** The Middlegame button is visible on the page for this role.
- **Evidence.** Record the visible Middlegame button.

**[33-21](http://localhost:3000/test-guide/session?step=33-21) Video browsing controls shows Endgame**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the Endgame button.
- **Expected.** The Endgame button is visible on the page for this role.
- **Evidence.** Record the visible Endgame button.

**[33-22](http://localhost:3000/test-guide/session?step=33-22) Video browsing controls shows Tactics**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the Tactics button.
- **Expected.** The Tactics button is visible on the page for this role.
- **Evidence.** Record the visible Tactics button.

**[33-23](http://localhost:3000/test-guide/session?step=33-23) Video browsing controls shows Strategy**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the Strategy button.
- **Expected.** The Strategy button is visible on the page for this role.
- **Evidence.** Record the visible Strategy button.

**[33-24](http://localhost:3000/test-guide/session?step=33-24) Video browsing controls shows Analysis**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the Analysis button.
- **Expected.** The Analysis button is visible on the page for this role.
- **Evidence.** Record the visible Analysis button.

**[33-25](http://localhost:3000/test-guide/session?step=33-25) Video browsing controls shows What would you like to learn today?**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes and locate the What would you like to learn today? placeholder.
- **Expected.** The What would you like to learn today? placeholder is visible on the page for this role.
- **Evidence.** Record the visible What would you like to learn today? placeholder.

**[33-26](http://localhost:3000/test-guide/session?step=33-26) Public school articles shows Articles & Chess Insights**

- **Role and start.** Guest at `/posts`.
- **Action.** Open /posts and locate the Articles & Chess Insights heading.
- **Expected.** The Articles & Chess Insights heading is visible on the page for this role.
- **Evidence.** Record the visible Articles & Chess Insights heading.

**[33-27](http://localhost:3000/test-guide/session?step=33-27) Public school articles shows Articles Coming Soon**

- **Role and start.** Guest at `/posts`.
- **Action.** Open /posts and locate the Articles Coming Soon heading.
- **Expected.** The Articles Coming Soon heading is visible on the page for this role.
- **Evidence.** Record the visible Articles Coming Soon heading.

**[33-28](http://localhost:3000/test-guide/session?step=33-28) Public school articles shows Our coaches are preparing new strategy guides**

- **Role and start.** Guest at `/posts`.
- **Action.** Open /posts and locate the Our coaches are preparing new strategy guides content.
- **Expected.** The Our coaches are preparing new strategy guides content is visible on the page for this role.
- **Evidence.** Record the visible Our coaches are preparing new strategy guides text.

**[33-29](http://localhost:3000/test-guide/session?step=33-29) Public school articles shows Explore Courses**

- **Role and start.** Guest at `/posts`.
- **Action.** Open /posts and locate the Explore Courses link.
- **Expected.** The Explore Courses link is visible on the page for this role.
- **Evidence.** Record the visible Explore Courses link.

**[33-30](http://localhost:3000/test-guide/session?step=33-30) Public school articles shows Solve Daily Puzzle**

- **Role and start.** Guest at `/posts`.
- **Action.** Open /posts and locate the Solve Daily Puzzle link.
- **Expected.** The Solve Daily Puzzle link is visible on the page for this role.
- **Evidence.** Record the visible Solve Daily Puzzle link.

**[33-31](http://localhost:3000/test-guide/session?step=33-31) Public site search shows Search**

- **Role and start.** Guest at `/search`.
- **Action.** Open /search and locate the Search heading.
- **Expected.** The Search heading is visible on the page for this role.
- **Evidence.** Record the visible Search heading.

**[33-32](http://localhost:3000/test-guide/session?step=33-32) Public site search shows Search**

- **Role and start.** Guest at `/search`.
- **Action.** Open /search and locate the Search placeholder.
- **Expected.** The Search placeholder is visible on the page for this role.
- **Evidence.** Record the visible Search placeholder.

**[33-33](http://localhost:3000/test-guide/session?step=33-33) Search and clear an unmatched video query**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Search for an unpublished lesson, then clear all filters.
- **Expected.** The empty response appears and clearing resets the search.
- **Evidence.** Record the search text before and after reset.

**[33-34](http://localhost:3000/test-guide/session?step=33-34) Public tournament calendar shows Riverside Junior Rapid**

- **Role and start.** Student at `/tournaments`.
- **Action.** Open /tournaments and locate the Riverside Junior Rapid link.
- **Expected.** The Riverside Junior Rapid link is visible on the page for this role.
- **Evidence.** Record the visible Riverside Junior Rapid link.

**[33-35](http://localhost:3000/test-guide/session?step=33-35) Public rapid event shows Riverside Junior Rapid**

- **Role and start.** Student at `/tournaments/riverside-junior-rapid`.
- **Action.** Open /tournaments/riverside-junior-rapid and locate the Riverside Junior Rapid heading.
- **Expected.** The Riverside Junior Rapid heading is visible on the page for this role.
- **Evidence.** Record the visible Riverside Junior Rapid heading.

**[33-36](http://localhost:3000/test-guide/session?step=33-36) Course catalog opens Browse Video Classes Instead**

- **Role and start.** Guest at `/courses`.
- **Action.** Open /courses, open the Browse Video Classes Instead link in another tab and check the destination.
- **Expected.** The link opens /video-classes on this site.
- **Evidence.** Record the link label and browser destination.

**[33-37](http://localhost:3000/test-guide/session?step=33-37) Public Free Chess Orientation is available to student**

- **Role and start.** Student at `/courses/free-chess-orientation`.
- **Action.** Open /courses/free-chess-orientation in a student session and check the address and page content.
- **Expected.** The session stays on /courses/free-chess-orientation and displays the Free Chess Orientation page.
- **Evidence.** Record the address and visible feature heading.

**[33-38](http://localhost:3000/test-guide/session?step=33-38) Public Free Chess Orientation is available to coach**

- **Role and start.** Coach at `/courses/free-chess-orientation`.
- **Action.** Open /courses/free-chess-orientation in a coach session and check the address and page content.
- **Expected.** The session stays on /courses/free-chess-orientation and displays the Free Chess Orientation page.
- **Evidence.** Record the address and visible feature heading.

**[33-39](http://localhost:3000/test-guide/session?step=33-39) Public Free Chess Orientation is available to admin**

- **Role and start.** Admin at `/courses/free-chess-orientation`.
- **Action.** Open /courses/free-chess-orientation in a admin session and check the address and page content.
- **Expected.** The session stays on /courses/free-chess-orientation and displays the Free Chess Orientation page.
- **Evidence.** Record the address and visible feature heading.

**[33-40](http://localhost:3000/test-guide/session?step=33-40) Public Riverside Junior Rapid is available to student**

- **Role and start.** Student at `/tournaments/riverside-junior-rapid`.
- **Action.** Open /tournaments/riverside-junior-rapid in a student session and check the address and page content.
- **Expected.** The session stays on /tournaments/riverside-junior-rapid and displays the Riverside Junior Rapid page.
- **Evidence.** Record the address and visible feature heading.

**[33-41](http://localhost:3000/test-guide/session?step=33-41) Public Riverside Junior Rapid is available to coach**

- **Role and start.** Coach at `/tournaments/riverside-junior-rapid`.
- **Action.** Open /tournaments/riverside-junior-rapid in a coach session and check the address and page content.
- **Expected.** The session stays on /tournaments/riverside-junior-rapid and displays the Riverside Junior Rapid page.
- **Evidence.** Record the address and visible feature heading.

**[33-42](http://localhost:3000/test-guide/session?step=33-42) Public Riverside Junior Rapid is available to admin**

- **Role and start.** Admin at `/tournaments/riverside-junior-rapid`.
- **Action.** Open /tournaments/riverside-junior-rapid in a admin session and check the address and page content.
- **Expected.** The session stays on /tournaments/riverside-junior-rapid and displays the Riverside Junior Rapid page.
- **Evidence.** Record the address and visible feature heading.

**[33-43](http://localhost:3000/test-guide/session?step=33-43) Public Articles & Chess Insights is available to student**

- **Role and start.** Student at `/posts`.
- **Action.** Open /posts in a student session and check the address and page content.
- **Expected.** The session stays on /posts and displays the Articles & Chess Insights page.
- **Evidence.** Record the address and visible feature heading.

**[33-44](http://localhost:3000/test-guide/session?step=33-44) Public Articles & Chess Insights is available to coach**

- **Role and start.** Coach at `/posts`.
- **Action.** Open /posts in a coach session and check the address and page content.
- **Expected.** The session stays on /posts and displays the Articles & Chess Insights page.
- **Evidence.** Record the address and visible feature heading.

**[33-45](http://localhost:3000/test-guide/session?step=33-45) Public Articles & Chess Insights is available to admin**

- **Role and start.** Admin at `/posts`.
- **Action.** Open /posts in a admin session and check the address and page content.
- **Expected.** The session stays on /posts and displays the Articles & Chess Insights page.
- **Evidence.** Record the address and visible feature heading.

**[33-46](http://localhost:3000/test-guide/session?step=33-46) Curriculum cards fits a 390-pixel mobile viewport**

- **Role and start.** Guest at `/courses`.
- **Action.** Open /courses at 390 by 844 pixels and check the Chess Courses heading and horizontal scrolling.
- **Expected.** The Chess Courses heading is visible and the page fits the viewport.
- **Evidence.** Record viewport and document widths and the visible heading.

**[33-47](http://localhost:3000/test-guide/session?step=33-47) Recorded video catalog fits a 390-pixel mobile viewport**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes at 390 by 844 pixels and check the Master Chess with Video Lessons heading and horizontal scrolling.
- **Expected.** The Master Chess with Video Lessons heading is visible and the page fits the viewport.
- **Evidence.** Record viewport and document widths and the visible heading.


### Module 34 — Public board tools, games and practice

**[34-1](http://localhost:3000/test-guide/session?step=34-1) Daily puzzle practice shows Reset**

- **Role and start.** Guest at `/puzzles`.
- **Action.** Open /puzzles and locate the Reset button.
- **Expected.** The Reset button is visible on the page for this role.
- **Evidence.** Record the visible Reset button.

**[34-2](http://localhost:3000/test-guide/session?step=34-2) Daily puzzle practice shows Hint**

- **Role and start.** Guest at `/puzzles`.
- **Action.** Open /puzzles and locate the Hint button.
- **Expected.** The Hint button is visible on the page for this role.
- **Evidence.** Record the visible Hint button.

**[34-3](http://localhost:3000/test-guide/session?step=34-3) Daily puzzle practice shows View Solution & Walkthrough**

- **Role and start.** Guest at `/puzzles`.
- **Action.** Open /puzzles and locate the View Solution & Walkthrough button.
- **Expected.** The View Solution & Walkthrough button is visible on the page for this role.
- **Evidence.** Record the visible View Solution & Walkthrough button.

**[34-4](http://localhost:3000/test-guide/session?step=34-4) Daily puzzle practice shows Mute board sound effects**

- **Role and start.** Guest at `/puzzles`.
- **Action.** Open /puzzles and locate the Mute board sound effects button.
- **Expected.** The Mute board sound effects button is visible on the page for this role.
- **Evidence.** Record the visible Mute board sound effects button.

**[34-5](http://localhost:3000/test-guide/session?step=34-5) FEN and PGN studio shows Game notation (PGN)**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Game notation (PGN) label.
- **Expected.** The Game notation (PGN) label is visible on the page for this role.
- **Evidence.** Record the visible Game notation (PGN) label.

**[34-6](http://localhost:3000/test-guide/session?step=34-6) FEN and PGN studio shows Load PGN**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Load PGN button.
- **Expected.** The Load PGN button is visible on the page for this role.
- **Evidence.** Record the visible Load PGN button.

**[34-7](http://localhost:3000/test-guide/session?step=34-7) FEN and PGN studio shows Mute board sound effects**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Mute board sound effects button.
- **Expected.** The Mute board sound effects button is visible on the page for this role.
- **Evidence.** Record the visible Mute board sound effects button.

**[34-8](http://localhost:3000/test-guide/session?step=34-8) Tournament game explorer shows Tournament & Student Games**

- **Role and start.** Student at `/games`.
- **Action.** Open /games and locate the Tournament & Student Games heading.
- **Expected.** The Tournament & Student Games heading is visible on the page for this role.
- **Evidence.** Record the visible Tournament & Student Games heading.

**[34-9](http://localhost:3000/test-guide/session?step=34-9) Tournament game explorer shows Popular Tournaments**

- **Role and start.** Student at `/games`.
- **Action.** Open /games and locate the Popular Tournaments button.
- **Expected.** The Popular Tournaments button is visible on the page for this role.
- **Evidence.** Record the visible Popular Tournaments button.

**[34-10](http://localhost:3000/test-guide/session?step=34-10) Tournament game explorer shows Student Games**

- **Role and start.** Student at `/games`.
- **Action.** Open /games and locate the Student Games button.
- **Expected.** The Student Games button is visible on the page for this role.
- **Evidence.** Record the visible Student Games button.

**[34-11](http://localhost:3000/test-guide/session?step=34-11) Tournament game explorer shows Masterclasses**

- **Role and start.** Student at `/games`.
- **Action.** Open /games and locate the Masterclasses button.
- **Expected.** The Masterclasses button is visible on the page for this role.
- **Evidence.** Record the visible Masterclasses button.

**[34-12](http://localhost:3000/test-guide/session?step=34-12) Tournament game explorer shows Saved**

- **Role and start.** Student at `/games`.
- **Action.** Open /games and locate the Saved button.
- **Expected.** The Saved button is visible on the page for this role.
- **Evidence.** Record the visible Saved button.

**[34-13](http://localhost:3000/test-guide/session?step=34-13) Tournament game explorer shows Search player, opening, event**

- **Role and start.** Student at `/games`.
- **Action.** Open /games and locate the Search player, opening, event placeholder.
- **Expected.** The Search player, opening, event placeholder is visible on the page for this role.
- **Evidence.** Record the visible Search player, opening, event placeholder.

**[34-14](http://localhost:3000/test-guide/session?step=34-14) Tournament game explorer shows 1-0**

- **Role and start.** Student at `/games`.
- **Action.** Open /games and locate the 1-0 button.
- **Expected.** The 1-0 button is visible on the page for this role.
- **Evidence.** Record the visible 1-0 button.

**[34-15](http://localhost:3000/test-guide/session?step=34-15) Tournament game explorer shows 0-1**

- **Role and start.** Student at `/games`.
- **Action.** Open /games and locate the 0-1 button.
- **Expected.** The 0-1 button is visible on the page for this role.
- **Evidence.** Record the visible 0-1 button.

**[34-16](http://localhost:3000/test-guide/session?step=34-16) Tournament game explorer shows Review Chess.com or Lichess games**

- **Role and start.** Student at `/games`.
- **Action.** Open /games and locate the Review Chess.com or Lichess games link.
- **Expected.** The Review Chess.com or Lichess games link is visible on the page for this role.
- **Evidence.** Record the visible Review Chess.com or Lichess games link.

**[34-17](http://localhost:3000/test-guide/session?step=34-17) External game review entry point shows Review external games**

- **Role and start.** Student at `/games/external`.
- **Action.** Open /games/external and locate the Review external games heading.
- **Expected.** The Review external games heading is visible on the page for this role.
- **Evidence.** Record the visible Review external games heading.

**[34-18](http://localhost:3000/test-guide/session?step=34-18) External game review entry point shows Games archive**

- **Role and start.** Student at `/games/external`.
- **Action.** Open /games/external and locate the Games archive link.
- **Expected.** The Games archive link is visible on the page for this role.
- **Evidence.** Record the visible Games archive link.

**[34-19](http://localhost:3000/test-guide/session?step=34-19) External game review entry point shows Practice today**

- **Role and start.** Student at `/games/external`.
- **Action.** Open /games/external and locate the Practice today content.
- **Expected.** The Practice today content is visible on the page for this role.
- **Evidence.** Record the visible Practice today text.

**[34-20](http://localhost:3000/test-guide/session?step=34-20) Position editor controls shows Board Editor & Position Analysis**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Board Editor & Position Analysis heading.
- **Expected.** The Board Editor & Position Analysis heading is visible on the page for this role.
- **Evidence.** Record the visible Board Editor & Position Analysis heading.

**[34-21](http://localhost:3000/test-guide/session?step=34-21) Position editor controls shows AI Grandmaster Breakdown**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the AI Grandmaster Breakdown heading.
- **Expected.** The AI Grandmaster Breakdown heading is visible on the page for this role.
- **Evidence.** Record the visible AI Grandmaster Breakdown heading.

**[34-22](http://localhost:3000/test-guide/session?step=34-22) Position editor controls shows Import PGN**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Import PGN heading.
- **Expected.** The Import PGN heading is visible on the page for this role.
- **Evidence.** Record the visible Import PGN heading.

**[34-23](http://localhost:3000/test-guide/session?step=34-23) Position editor controls shows Undo**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Undo button.
- **Expected.** The Undo button is visible on the page for this role.
- **Evidence.** Record the visible Undo button.

**[34-24](http://localhost:3000/test-guide/session?step=34-24) Position editor controls shows Redo**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Redo button.
- **Expected.** The Redo button is visible on the page for this role.
- **Evidence.** Record the visible Redo button.

**[34-25](http://localhost:3000/test-guide/session?step=34-25) Position editor controls shows Initial Board**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Initial Board button.
- **Expected.** The Initial Board button is visible on the page for this role.
- **Evidence.** Record the visible Initial Board button.

**[34-26](http://localhost:3000/test-guide/session?step=34-26) Position editor controls shows Clear Board**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Clear Board button.
- **Expected.** The Clear Board button is visible on the page for this role.
- **Evidence.** Record the visible Clear Board button.

**[34-27](http://localhost:3000/test-guide/session?step=34-27) Position editor controls shows Copy FEN**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Copy FEN button.
- **Expected.** The Copy FEN button is visible on the page for this role.
- **Evidence.** Record the visible Copy FEN button.

**[34-28](http://localhost:3000/test-guide/session?step=34-28) Position editor controls shows Free Edit Mode**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Free Edit Mode content.
- **Expected.** The Free Edit Mode content is visible on the page for this role.
- **Evidence.** Record the visible Free Edit Mode text.

**[34-29](http://localhost:3000/test-guide/session?step=34-29) Position editor controls shows Paste or type FEN string here**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Paste or type FEN string here placeholder.
- **Expected.** The Paste or type FEN string here placeholder is visible on the page for this role.
- **Evidence.** Record the visible Paste or type FEN string here placeholder.

**[34-30](http://localhost:3000/test-guide/session?step=34-30) Position editor controls shows Lichess Analysis**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Lichess Analysis link.
- **Expected.** The Lichess Analysis link is visible on the page for this role.
- **Evidence.** Record the visible Lichess Analysis link.

**[34-31](http://localhost:3000/test-guide/session?step=34-31) Position editor controls shows Lichess Editor**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter and locate the Lichess Editor link.
- **Expected.** The Lichess Editor link is visible on the page for this role.
- **Evidence.** Record the visible Lichess Editor link.

**[34-32](http://localhost:3000/test-guide/session?step=34-32) Friend game lobby shows Play Chess with a Friend**

- **Role and start.** Student at `/play`.
- **Action.** Open /play and locate the Play Chess with a Friend heading.
- **Expected.** The Play Chess with a Friend heading is visible on the page for this role.
- **Evidence.** Record the visible Play Chess with a Friend heading.

**[34-33](http://localhost:3000/test-guide/session?step=34-33) Friend game lobby shows Choose Time Control**

- **Role and start.** Student at `/play`.
- **Action.** Open /play and locate the Choose Time Control heading.
- **Expected.** The Choose Time Control heading is visible on the page for this role.
- **Evidence.** Record the visible Choose Time Control heading.

**[34-34](http://localhost:3000/test-guide/session?step=34-34) Friend game lobby shows Select Your Color**

- **Role and start.** Student at `/play`.
- **Action.** Open /play and locate the Select Your Color heading.
- **Expected.** The Select Your Color heading is visible on the page for this role.
- **Evidence.** Record the visible Select Your Color heading.

**[34-35](http://localhost:3000/test-guide/session?step=34-35) Friend game lobby shows Your Player Name**

- **Role and start.** Student at `/play`.
- **Action.** Open /play and locate the Your Player Name heading.
- **Expected.** The Your Player Name heading is visible on the page for this role.
- **Evidence.** Record the visible Your Player Name heading.

**[34-36](http://localhost:3000/test-guide/session?step=34-36) Friend game lobby shows Standard rapid match**

- **Role and start.** Student at `/play`.
- **Action.** Open /play and locate the Standard rapid match button.
- **Expected.** The Standard rapid match button is visible on the page for this role.
- **Evidence.** Record the visible Standard rapid match button.

**[34-37](http://localhost:3000/test-guide/session?step=34-37) Friend game lobby shows 5 min + 3 sec increment**

- **Role and start.** Student at `/play`.
- **Action.** Open /play and locate the 5 min + 3 sec increment button.
- **Expected.** The 5 min + 3 sec increment button is visible on the page for this role.
- **Evidence.** Record the visible 5 min + 3 sec increment button.

**[34-38](http://localhost:3000/test-guide/session?step=34-38) Friend game lobby shows Pure analysis**

- **Role and start.** Student at `/play`.
- **Action.** Open /play and locate the Pure analysis button.
- **Expected.** The Pure analysis button is visible on the page for this role.
- **Evidence.** Record the visible Pure analysis button.

**[34-39](http://localhost:3000/test-guide/session?step=34-39) Friend game lobby shows Enter your name or handle**

- **Role and start.** Student at `/play`.
- **Action.** Open /play and locate the Enter your name or handle placeholder.
- **Expected.** The Enter your name or handle placeholder is visible on the page for this role.
- **Evidence.** Record the visible Enter your name or handle placeholder.

**[34-40](http://localhost:3000/test-guide/session?step=34-40) Friend game lobby shows Play against Stockfish**

- **Role and start.** Student at `/play`.
- **Action.** Open /play and locate the Play against Stockfish link.
- **Expected.** The Play against Stockfish link is visible on the page for this role.
- **Evidence.** Record the visible Play against Stockfish link.

**[34-41](http://localhost:3000/test-guide/session?step=34-41) Computer game lobby shows Play against Stockfish**

- **Role and start.** Student at `/play/computer`.
- **Action.** Open /play/computer and locate the Play against Stockfish heading.
- **Expected.** The Play against Stockfish heading is visible on the page for this role.
- **Evidence.** Record the visible Play against Stockfish heading.

**[34-42](http://localhost:3000/test-guide/session?step=34-42) Computer game lobby shows Opponent**

- **Role and start.** Student at `/play/computer`.
- **Action.** Open /play/computer and locate the Opponent label.
- **Expected.** The Opponent label is visible on the page for this role.
- **Evidence.** Record the visible Opponent label.

**[34-43](http://localhost:3000/test-guide/session?step=34-43) Computer game lobby shows Play as**

- **Role and start.** Student at `/play/computer`.
- **Action.** Open /play/computer and locate the Play as label.
- **Expected.** The Play as label is visible on the page for this role.
- **Evidence.** Record the visible Play as label.

**[34-44](http://localhost:3000/test-guide/session?step=34-44) Computer game lobby shows Stockfish level**

- **Role and start.** Student at `/play/computer`.
- **Action.** Open /play/computer and locate the Stockfish level label.
- **Expected.** The Stockfish level label is visible on the page for this role.
- **Evidence.** Record the visible Stockfish level label.

**[34-45](http://localhost:3000/test-guide/session?step=34-45) Computer game lobby shows Start game**

- **Role and start.** Student at `/play/computer`.
- **Action.** Open /play/computer and locate the Start game button.
- **Expected.** The Start game button is visible on the page for this role.
- **Evidence.** Record the visible Start game button.

**[34-46](http://localhost:3000/test-guide/session?step=34-46) Computer game lobby shows Play with a friend**

- **Role and start.** Student at `/play/computer`.
- **Action.** Open /play/computer and locate the Play with a friend link.
- **Expected.** The Play with a friend link is visible on the page for this role.
- **Evidence.** Record the visible Play with a friend link.

**[34-47](http://localhost:3000/test-guide/session?step=34-47) Academy standings shows Academy Leaderboard**

- **Role and start.** Guest at `/leaderboard`.
- **Action.** Open /leaderboard and locate the Academy Leaderboard heading.
- **Expected.** The Academy Leaderboard heading is visible on the page for this role.
- **Evidence.** Record the visible Academy Leaderboard heading.

**[34-48](http://localhost:3000/test-guide/session?step=34-48) Academy standings shows Puzzle Champions**

- **Role and start.** Guest at `/leaderboard`.
- **Action.** Open /leaderboard and locate the Puzzle Champions heading.
- **Expected.** The Puzzle Champions heading is visible on the page for this role.
- **Evidence.** Record the visible Puzzle Champions heading.

**[34-49](http://localhost:3000/test-guide/session?step=34-49) Academy standings shows Attendance Stars**

- **Role and start.** Guest at `/leaderboard`.
- **Action.** Open /leaderboard and locate the Attendance Stars heading.
- **Expected.** The Attendance Stars heading is visible on the page for this role.
- **Evidence.** Record the visible Attendance Stars heading.

**[34-50](http://localhost:3000/test-guide/session?step=34-50) Game explorer finds the seeded Catalan opening**

- **Role and start.** Student at `/games`.
- **Action.** Search the tournament and student game archive for Catalan Opening.
- **Expected.** Catalan Opening is visible after the interaction.
- **Evidence.** Record the link after completing the browser action.

**[34-51](http://localhost:3000/test-guide/session?step=34-51) Board flip changes the orientation label**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Click Flip (White) in the position editor.
- **Expected.** Flip (Black) is visible after the interaction.
- **Evidence.** Record the button after completing the browser action.

**[34-52](http://localhost:3000/test-guide/session?step=34-52) Puzzle sound toggle announces the new preference**

- **Role and start.** Guest at `/puzzles`.
- **Action.** Mute puzzle board sound and observe the inverse control.
- **Expected.** Enable board sound effects is visible after the interaction.
- **Evidence.** Record the button after completing the browser action.

**[34-53](http://localhost:3000/test-guide/session?step=34-53) Friend lobby opens Play against Stockfish**

- **Role and start.** Student at `/play`.
- **Action.** Open /play, open the Play against Stockfish link in another tab and check the destination.
- **Expected.** The link opens /play/computer on this site.
- **Evidence.** Record the link label and browser destination.

**[34-54](http://localhost:3000/test-guide/session?step=34-54) Computer lobby opens Play with a friend**

- **Role and start.** Student at `/play/computer`.
- **Action.** Open /play/computer, open the Play with a friend link in another tab and check the destination.
- **Expected.** The link opens /play on this site.
- **Evidence.** Record the link label and browser destination.

**[34-55](http://localhost:3000/test-guide/session?step=34-55) Game archive opens Review external games**

- **Role and start.** Student at `/games`.
- **Action.** Open /games, open the Review external games link in another tab and check the destination.
- **Expected.** The link opens /games/external on this site.
- **Evidence.** Record the link label and browser destination.

**[34-56](http://localhost:3000/test-guide/session?step=34-56) Friend game lobby fits a 390-pixel mobile viewport**

- **Role and start.** Student at `/play`.
- **Action.** Open /play at 390 by 844 pixels and check the Play Chess with a Friend heading and horizontal scrolling.
- **Expected.** The Play Chess with a Friend heading is visible and the page fits the viewport.
- **Evidence.** Record viewport and document widths and the visible heading.


### Module 35 — Student portal overview, navigation and personal learning

**[35-1](http://localhost:3000/test-guide/session?step=35-1) Student learning overview shows Student Dashboard**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Student Dashboard heading.
- **Expected.** The Student Dashboard heading is visible on the page for this role.
- **Evidence.** Record the visible Student Dashboard heading.

**[35-2](http://localhost:3000/test-guide/session?step=35-2) Student learning overview shows My Batches**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the My Batches heading.
- **Expected.** The My Batches heading is visible on the page for this role.
- **Evidence.** Record the visible My Batches heading.

**[35-3](http://localhost:3000/test-guide/session?step=35-3) Student learning overview shows Homework**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Homework heading.
- **Expected.** The Homework heading is visible on the page for this role.
- **Evidence.** Record the visible Homework heading.

**[35-4](http://localhost:3000/test-guide/session?step=35-4) Student learning overview shows Game Reviews**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Game Reviews heading.
- **Expected.** The Game Reviews heading is visible on the page for this role.
- **Evidence.** Record the visible Game Reviews heading.

**[35-5](http://localhost:3000/test-guide/session?step=35-5) Student learning overview shows Practice & Play**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Practice & Play heading.
- **Expected.** The Practice & Play heading is visible on the page for this role.
- **Evidence.** Record the visible Practice & Play heading.

**[35-6](http://localhost:3000/test-guide/session?step=35-6) Student learning overview shows Daily Puzzle**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Daily Puzzle heading.
- **Expected.** The Daily Puzzle heading is visible on the page for this role.
- **Evidence.** Record the visible Daily Puzzle heading.

**[35-7](http://localhost:3000/test-guide/session?step=35-7) Student learning overview shows Play a Friend**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Play a Friend heading.
- **Expected.** The Play a Friend heading is visible on the page for this role.
- **Evidence.** Record the visible Play a Friend heading.

**[35-8](http://localhost:3000/test-guide/session?step=35-8) Student learning overview shows Video Classes**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Video Classes heading.
- **Expected.** The Video Classes heading is visible on the page for this role.
- **Evidence.** Record the visible Video Classes heading.

**[35-9](http://localhost:3000/test-guide/session?step=35-9) Student learning overview shows Games Explorer**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Games Explorer heading.
- **Expected.** The Games Explorer heading is visible on the page for this role.
- **Evidence.** Record the visible Games Explorer heading.

**[35-10](http://localhost:3000/test-guide/session?step=35-10) Student learning overview shows Payment settings**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Payment settings heading.
- **Expected.** The Payment settings heading is visible on the page for this role.
- **Evidence.** Record the visible Payment settings heading.

**[35-11](http://localhost:3000/test-guide/session?step=35-11) Student learning overview shows Upcoming 1-on-1 Classes**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Upcoming 1-on-1 Classes heading.
- **Expected.** The Upcoming 1-on-1 Classes heading is visible on the page for this role.
- **Evidence.** Record the visible Upcoming 1-on-1 Classes heading.

**[35-12](http://localhost:3000/test-guide/session?step=35-12) Student learning overview shows Advanced Training Sampler**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Advanced Training Sampler heading.
- **Expected.** The Advanced Training Sampler heading is visible on the page for this role.
- **Evidence.** Record the visible Advanced Training Sampler heading.

**[35-13](http://localhost:3000/test-guide/session?step=35-13) Student learning overview shows Riverside Foundations**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Riverside Foundations content.
- **Expected.** The Riverside Foundations content is visible on the page for this role.
- **Evidence.** Record the visible Riverside Foundations text.

**[35-14](http://localhost:3000/test-guide/session?step=35-14) Student learning overview shows Westside Endgame Workshop**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Westside Endgame Workshop content.
- **Expected.** The Westside Endgame Workshop content is visible on the page for this role.
- **Evidence.** Record the visible Westside Endgame Workshop text.

**[35-15](http://localhost:3000/test-guide/session?step=35-15) Student learning overview shows Online Rapid Preparation**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Online Rapid Preparation content.
- **Expected.** The Online Rapid Preparation content is visible on the page for this role.
- **Evidence.** Record the visible Online Rapid Preparation text.

**[35-16](http://localhost:3000/test-guide/session?step=35-16) Student learning overview shows Active**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Active button.
- **Expected.** The Active button is visible on the page for this role.
- **Evidence.** Record the visible Active button.

**[35-17](http://localhost:3000/test-guide/session?step=35-17) Student learning overview shows Reviewed**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Reviewed button.
- **Expected.** The Reviewed button is visible on the page for this role.
- **Evidence.** Record the visible Reviewed button.

**[35-18](http://localhost:3000/test-guide/session?step=35-18) Student learning overview shows All (6)**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the All (6) button.
- **Expected.** The All (6) button is visible on the page for this role.
- **Evidence.** Record the visible All (6) button.

**[35-19](http://localhost:3000/test-guide/session?step=35-19) Student learning overview shows Preferred payment region**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Preferred payment region label.
- **Expected.** The Preferred payment region label is visible on the page for this role.
- **Evidence.** Record the visible Preferred payment region label.

**[35-20](http://localhost:3000/test-guide/session?step=35-20) Student learning overview shows Live Attendance**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard and locate the Live Attendance link.
- **Expected.** The Live Attendance link is visible on the page for this role.
- **Evidence.** Record the visible Live Attendance link.

**[35-21](http://localhost:3000/test-guide/session?step=35-21) Student Dashboard opens Live Classrooms**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard, open the Live Classrooms link in another tab and check the destination.
- **Expected.** The link opens /dashboard/classrooms on this site.
- **Evidence.** Record the link label and browser destination.

**[35-22](http://localhost:3000/test-guide/session?step=35-22) Student Dashboard opens Quizzes**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard, open the Quizzes link in another tab and check the destination.
- **Expected.** The link opens /dashboard/quizzes on this site.
- **Evidence.** Record the link label and browser destination.

**[35-23](http://localhost:3000/test-guide/session?step=35-23) Student Dashboard opens My Attendance**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard, open the My Attendance link in another tab and check the destination.
- **Expected.** The link opens /dashboard/attendance on this site.
- **Evidence.** Record the link label and browser destination.

**[35-24](http://localhost:3000/test-guide/session?step=35-24) Student Dashboard opens Private Coaching**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard, open the Private Coaching link in another tab and check the destination.
- **Expected.** The link opens /dashboard/book-session on this site.
- **Evidence.** Record the link label and browser destination.

**[35-25](http://localhost:3000/test-guide/session?step=35-25) Student Dashboard opens Academy Fees**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard, open the Academy Fees link in another tab and check the destination.
- **Expected.** The link opens /dashboard/fees on this site.
- **Evidence.** Record the link label and browser destination.

**[35-26](http://localhost:3000/test-guide/session?step=35-26) Student fees fits a 390-pixel mobile viewport**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees at 390 by 844 pixels and check the Academy fees heading and horizontal scrolling.
- **Expected.** The Academy fees heading is visible and the page fits the viewport.
- **Evidence.** Record viewport and document widths and the visible heading.


### Module 36 — Student class, homework, assessments, fees and guardian reports

**[36-1](http://localhost:3000/test-guide/session?step=36-1) Student classrooms shows Live classrooms**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Open /dashboard/classrooms and locate the Live classrooms heading.
- **Expected.** The Live classrooms heading is visible on the page for this role.
- **Evidence.** Record the visible Live classrooms heading.

**[36-2](http://localhost:3000/test-guide/session?step=36-2) Student classrooms shows Forks and double attacks**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Open /dashboard/classrooms and locate the Forks and double attacks heading.
- **Expected.** The Forks and double attacks heading is visible on the page for this role.
- **Evidence.** Record the visible Forks and double attacks heading.

**[36-3](http://localhost:3000/test-guide/session?step=36-3) Student classrooms shows Rook endgame technique**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Open /dashboard/classrooms and locate the Rook endgame technique heading.
- **Expected.** The Rook endgame technique heading is visible on the page for this role.
- **Evidence.** Record the visible Rook endgame technique heading.

**[36-4](http://localhost:3000/test-guide/session?step=36-4) Student classrooms shows Pins, forks and safe king moves**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Open /dashboard/classrooms and locate the Pins, forks and safe king moves heading.
- **Expected.** The Pins, forks and safe king moves heading is visible on the page for this role.
- **Evidence.** Record the visible Pins, forks and safe king moves heading.

**[36-5](http://localhost:3000/test-guide/session?step=36-5) Student classrooms shows Convert a rook endgame**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Open /dashboard/classrooms and locate the Convert a rook endgame heading.
- **Expected.** The Convert a rook endgame heading is visible on the page for this role.
- **Evidence.** Record the visible Convert a rook endgame heading.

**[36-6](http://localhost:3000/test-guide/session?step=36-6) Student classrooms shows Calculate under the rapid clock**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Open /dashboard/classrooms and locate the Calculate under the rapid clock heading.
- **Expected.** The Calculate under the rapid clock heading is visible on the page for this role.
- **Evidence.** Record the visible Calculate under the rapid clock heading.

**[36-7](http://localhost:3000/test-guide/session?step=36-7) Student classrooms shows Upcoming & Live**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Open /dashboard/classrooms and locate the Upcoming & Live button.
- **Expected.** The Upcoming & Live button is visible on the page for this role.
- **Evidence.** Record the visible Upcoming & Live button.

**[36-8](http://localhost:3000/test-guide/session?step=36-8) Student classrooms shows Past Sessions**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Open /dashboard/classrooms and locate the Past Sessions button.
- **Expected.** The Past Sessions button is visible on the page for this role.
- **Evidence.** Record the visible Past Sessions button.

**[36-9](http://localhost:3000/test-guide/session?step=36-9) Available academy quizzes shows Academy quizzes**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Open /dashboard/quizzes and locate the Academy quizzes heading.
- **Expected.** The Academy quizzes heading is visible on the page for this role.
- **Evidence.** Record the visible Academy quizzes heading.

**[36-10](http://localhost:3000/test-guide/session?step=36-10) Available academy quizzes shows Forks and double attacks quiz**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Open /dashboard/quizzes and locate the Forks and double attacks quiz link.
- **Expected.** The Forks and double attacks quiz link is visible on the page for this role.
- **Evidence.** Record the visible Forks and double attacks quiz link.

**[36-11](http://localhost:3000/test-guide/session?step=36-11) Available academy quizzes shows Convert a rook endgame quiz**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Open /dashboard/quizzes and locate the Convert a rook endgame quiz link.
- **Expected.** The Convert a rook endgame quiz link is visible on the page for this role.
- **Evidence.** Record the visible Convert a rook endgame quiz link.

**[36-12](http://localhost:3000/test-guide/session?step=36-12) Available academy quizzes shows Calculate under the rapid clock quiz**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Open /dashboard/quizzes and locate the Calculate under the rapid clock quiz link.
- **Expected.** The Calculate under the rapid clock quiz link is visible on the page for this role.
- **Evidence.** Record the visible Calculate under the rapid clock quiz link.

**[36-13](http://localhost:3000/test-guide/session?step=36-13) Quiz progress shows Ready to take**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Open /dashboard/quizzes and locate the Ready to take heading.
- **Expected.** The Ready to take heading is visible on the page for this role.
- **Evidence.** Record the visible Ready to take heading.

**[36-14](http://localhost:3000/test-guide/session?step=36-14) Quiz progress shows Planning under time pressure practice quiz**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Open /dashboard/quizzes and locate the Planning under time pressure practice quiz link.
- **Expected.** The Planning under time pressure practice quiz link is visible on the page for this role.
- **Evidence.** Record the visible Planning under time pressure practice quiz link.

**[36-15](http://localhost:3000/test-guide/session?step=36-15) Quiz progress shows Rook endgame technique quiz**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Open /dashboard/quizzes and locate the Rook endgame technique quiz link.
- **Expected.** The Rook endgame technique quiz link is visible on the page for this role.
- **Evidence.** Record the visible Rook endgame technique quiz link.

**[36-16](http://localhost:3000/test-guide/session?step=36-16) Student fee records shows Academy fees**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees and locate the Academy fees heading.
- **Expected.** The Academy fees heading is visible on the page for this role.
- **Evidence.** Record the visible Academy fees heading.

**[36-17](http://localhost:3000/test-guide/session?step=36-17) Student fee records shows Saturday Tactics Club academy fee**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees and locate the Saturday Tactics Club academy fee content.
- **Expected.** The Saturday Tactics Club academy fee content is visible on the page for this role.
- **Evidence.** Record the visible Saturday Tactics Club academy fee text.

**[36-18](http://localhost:3000/test-guide/session?step=36-18) Student fee records shows Wednesday Endgame Lab academy fee**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees and locate the Wednesday Endgame Lab academy fee content.
- **Expected.** The Wednesday Endgame Lab academy fee content is visible on the page for this role.
- **Evidence.** Record the visible Wednesday Endgame Lab academy fee text.

**[36-19](http://localhost:3000/test-guide/session?step=36-19) Student fee records shows Sunday Tournament Squad academy fee**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees and locate the Sunday Tournament Squad academy fee content.
- **Expected.** The Sunday Tournament Squad academy fee content is visible on the page for this role.
- **Evidence.** Record the visible Sunday Tournament Squad academy fee text.

**[36-20](http://localhost:3000/test-guide/session?step=36-20) Student fee records shows paid**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees and locate the paid content.
- **Expected.** The paid content is visible on the page for this role.
- **Evidence.** Record the visible paid text.

**[36-21](http://localhost:3000/test-guide/session?step=36-21) Student fee records shows Pay**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees and locate the Pay button.
- **Expected.** The Pay button is visible on the page for this role.
- **Evidence.** Record the visible Pay button.

**[36-22](http://localhost:3000/test-guide/session?step=36-22) Fee workspace shows Due & Overdue**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees and locate the Due & Overdue heading.
- **Expected.** The Due & Overdue heading is visible on the page for this role.
- **Evidence.** Record the visible Due & Overdue heading.

**[36-23](http://localhost:3000/test-guide/session?step=36-23) Fee workspace shows Payment History**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees and locate the Payment History heading.
- **Expected.** The Payment History heading is visible on the page for this role.
- **Evidence.** Record the visible Payment History heading.

**[36-24](http://localhost:3000/test-guide/session?step=36-24) Fee workspace shows Payment settings**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees and locate the Payment settings heading.
- **Expected.** The Payment settings heading is visible on the page for this role.
- **Evidence.** Record the visible Payment settings heading.

**[36-25](http://localhost:3000/test-guide/session?step=36-25) Fee workspace shows Preferred payment region**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees and locate the Preferred payment region label.
- **Expected.** The Preferred payment region label is visible on the page for this role.
- **Evidence.** Record the visible Preferred payment region label.

**[36-26](http://localhost:3000/test-guide/session?step=36-26) Private coaching booking shows Book Your 1-on-1 Chess Class**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session and locate the Book Your 1-on-1 Chess Class heading.
- **Expected.** The Book Your 1-on-1 Chess Class heading is visible on the page for this role.
- **Evidence.** Record the visible Book Your 1-on-1 Chess Class heading.

**[36-27](http://localhost:3000/test-guide/session?step=36-27) Private coaching booking shows Select Coaching Format & Duration**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session and locate the Select Coaching Format & Duration heading.
- **Expected.** The Select Coaching Format & Duration heading is visible on the page for this role.
- **Evidence.** Record the visible Select Coaching Format & Duration heading.

**[36-28](http://localhost:3000/test-guide/session?step=36-28) Private coaching booking shows Personalized 1-on-1 Coaching**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session and locate the Personalized 1-on-1 Coaching heading.
- **Expected.** The Personalized 1-on-1 Coaching heading is visible on the page for this role.
- **Evidence.** Record the visible Personalized 1-on-1 Coaching heading.

**[36-29](http://localhost:3000/test-guide/session?step=36-29) Private coaching booking shows Quick Focus Session**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session and locate the Quick Focus Session heading.
- **Expected.** The Quick Focus Session heading is visible on the page for this role.
- **Evidence.** Record the visible Quick Focus Session heading.

**[36-30](http://localhost:3000/test-guide/session?step=36-30) Private coaching booking shows Deep-Dive Masterclass**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session and locate the Deep-Dive Masterclass heading.
- **Expected.** The Deep-Dive Masterclass heading is visible on the page for this role.
- **Evidence.** Record the visible Deep-Dive Masterclass heading.

**[36-31](http://localhost:3000/test-guide/session?step=36-31) Private coaching booking shows Monthly 4-Session Pack**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session and locate the Monthly 4-Session Pack heading.
- **Expected.** The Monthly 4-Session Pack heading is visible on the page for this role.
- **Evidence.** Record the visible Monthly 4-Session Pack heading.

**[36-32](http://localhost:3000/test-guide/session?step=36-32) Private coaching booking shows Choose Your Chess Topic / Focus Area**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session and locate the Choose Your Chess Topic / Focus Area heading.
- **Expected.** The Choose Your Chess Topic / Focus Area heading is visible on the page for this role.
- **Evidence.** Record the visible Choose Your Chess Topic / Focus Area heading.

**[36-33](http://localhost:3000/test-guide/session?step=36-33) Private coaching booking shows Opening Repertoire & Prep**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session and locate the Opening Repertoire & Prep heading.
- **Expected.** The Opening Repertoire & Prep heading is visible on the page for this role.
- **Evidence.** Record the visible Opening Repertoire & Prep heading.

**[36-34](http://localhost:3000/test-guide/session?step=36-34) Private coaching booking shows Middlegame Strategy & Planning**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session and locate the Middlegame Strategy & Planning heading.
- **Expected.** The Middlegame Strategy & Planning heading is visible on the page for this role.
- **Evidence.** Record the visible Middlegame Strategy & Planning heading.

**[36-35](http://localhost:3000/test-guide/session?step=36-35) Private coaching booking shows Choose Coach**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session and locate the Choose Coach content.
- **Expected.** The Choose Coach content is visible on the page for this role.
- **Evidence.** Record the visible Choose Coach text.

**[36-36](http://localhost:3000/test-guide/session?step=36-36) Private coaching booking shows Choose Day**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session and locate the Choose Day content.
- **Expected.** The Choose Day content is visible on the page for this role.
- **Evidence.** Record the visible Choose Day text.

**[36-37](http://localhost:3000/test-guide/session?step=36-37) Private coaching booking shows Your Head Coach**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session and locate the Your Head Coach button.
- **Expected.** The Your Head Coach button is visible on the page for this role.
- **Evidence.** Record the visible Your Head Coach button.

**[36-38](http://localhost:3000/test-guide/session?step=36-38) Student leave workflow shows My leave requests**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open /dashboard/attendance and locate the My leave requests heading.
- **Expected.** The My leave requests heading is visible on the page for this role.
- **Evidence.** Record the visible My leave requests heading.

**[36-39](http://localhost:3000/test-guide/session?step=36-39) Linked guardian reports shows Guardian progress reports**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** Open /dashboard/guardian and locate the Guardian progress reports heading.
- **Expected.** The Guardian progress reports heading is visible on the page for this role.
- **Evidence.** Record the visible Guardian progress reports heading.

**[36-40](http://localhost:3000/test-guide/session?step=36-40) Linked guardian reports shows Ananya Rao**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** Open /dashboard/guardian and locate the Ananya Rao button.
- **Expected.** The Ananya Rao button is visible on the page for this role.
- **Evidence.** Record the visible Ananya Rao button.

**[36-41](http://localhost:3000/test-guide/session?step=36-41) Linked guardian reports shows Aarav Mehta**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** Open /dashboard/guardian and locate the Aarav Mehta button.
- **Expected.** The Aarav Mehta button is visible on the page for this role.
- **Evidence.** Record the visible Aarav Mehta button.

**[36-42](http://localhost:3000/test-guide/session?step=36-42) Linked guardian reports shows Monthly Reports**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** Open /dashboard/guardian and locate the Monthly Reports content.
- **Expected.** The Monthly Reports content is visible on the page for this role.
- **Evidence.** Record the visible Monthly Reports text.

**[36-43](http://localhost:3000/test-guide/session?step=36-43) Guardian can switch to Aarav’s linked report**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** Select the Aarav Mehta learner tab in Guardian reports.
- **Expected.** Aarav Mehta is visible after the interaction.
- **Evidence.** Record the heading after completing the browser action.

**[36-44](http://localhost:3000/test-guide/session?step=36-44) Student quiz cards fits a 390-pixel mobile viewport**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Open /dashboard/quizzes at 390 by 844 pixels and check the Academy quizzes heading and horizontal scrolling.
- **Expected.** The Academy quizzes heading is visible and the page fits the viewport.
- **Evidence.** Record viewport and document widths and the visible heading.


### Module 37 — Coach dashboard, assigned roster and classroom delivery

**[37-1](http://localhost:3000/test-guide/session?step=37-1) Coach overview shows Coach Dashboard**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach and locate the Coach Dashboard heading.
- **Expected.** The Coach Dashboard heading is visible on the page for this role.
- **Evidence.** Record the visible Coach Dashboard heading.

**[37-2](http://localhost:3000/test-guide/session?step=37-2) Coach overview shows Upcoming 1-on-1 sessions**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach and locate the Upcoming 1-on-1 sessions heading.
- **Expected.** The Upcoming 1-on-1 sessions heading is visible on the page for this role.
- **Evidence.** Record the visible Upcoming 1-on-1 sessions heading.

**[37-3](http://localhost:3000/test-guide/session?step=37-3) Coach overview shows My active batches**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach and locate the My active batches heading.
- **Expected.** The My active batches heading is visible on the page for this role.
- **Evidence.** Record the visible My active batches heading.

**[37-4](http://localhost:3000/test-guide/session?step=37-4) Coach overview shows Riverside Foundations**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach and locate the Riverside Foundations heading.
- **Expected.** The Riverside Foundations heading is visible on the page for this role.
- **Evidence.** Record the visible Riverside Foundations heading.

**[37-5](http://localhost:3000/test-guide/session?step=37-5) Coach overview shows Westside Endgame Workshop**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach and locate the Westside Endgame Workshop heading.
- **Expected.** The Westside Endgame Workshop heading is visible on the page for this role.
- **Evidence.** Record the visible Westside Endgame Workshop heading.

**[37-6](http://localhost:3000/test-guide/session?step=37-6) Coach overview shows Online Rapid Preparation**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach and locate the Online Rapid Preparation heading.
- **Expected.** The Online Rapid Preparation heading is visible on the page for this role.
- **Evidence.** Record the visible Online Rapid Preparation heading.

**[37-7](http://localhost:3000/test-guide/session?step=37-7) Assigned student roster shows My students**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students and locate the My students heading.
- **Expected.** The My students heading is visible on the page for this role.
- **Evidence.** Record the visible My students heading.

**[37-8](http://localhost:3000/test-guide/session?step=37-8) Assigned student roster shows Roster**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students and locate the Roster button.
- **Expected.** The Roster button is visible on the page for this role.
- **Evidence.** Record the visible Roster button.

**[37-9](http://localhost:3000/test-guide/session?step=37-9) Assigned student roster shows Homework Tracker**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students and locate the Homework Tracker button.
- **Expected.** The Homework Tracker button is visible on the page for this role.
- **Evidence.** Record the visible Homework Tracker button.

**[37-10](http://localhost:3000/test-guide/session?step=37-10) Assigned student roster shows Search students or groups**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students and locate the Search students or groups placeholder.
- **Expected.** The Search students or groups placeholder is visible on the page for this role.
- **Evidence.** Record the visible Search students or groups placeholder.

**[37-11](http://localhost:3000/test-guide/session?step=37-11) Assigned student roster shows Filter by batch**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students and locate the Filter by batch label.
- **Expected.** The Filter by batch label is visible on the page for this role.
- **Evidence.** Record the visible Filter by batch label.

**[37-12](http://localhost:3000/test-guide/session?step=37-12) Assigned student roster shows All Plans**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students and locate the All Plans button.
- **Expected.** The All Plans button is visible on the page for this role.
- **Evidence.** Record the visible All Plans button.

**[37-13](http://localhost:3000/test-guide/session?step=37-13) Assigned student roster shows Beginner**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students and locate the Beginner button.
- **Expected.** The Beginner button is visible on the page for this role.
- **Evidence.** Record the visible Beginner button.

**[37-14](http://localhost:3000/test-guide/session?step=37-14) Assigned student roster shows Intermediate**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students and locate the Intermediate button.
- **Expected.** The Intermediate button is visible on the page for this role.
- **Evidence.** Record the visible Intermediate button.

**[37-15](http://localhost:3000/test-guide/session?step=37-15) Assigned student roster shows Advanced**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students and locate the Advanced button.
- **Expected.** The Advanced button is visible on the page for this role.
- **Evidence.** Record the visible Advanced button.

**[37-16](http://localhost:3000/test-guide/session?step=37-16) Assigned student roster shows Free Tier**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students and locate the Free Tier button.
- **Expected.** The Free Tier button is visible on the page for this role.
- **Evidence.** Record the visible Free Tier button.

**[37-17](http://localhost:3000/test-guide/session?step=37-17) Assigned student roster shows Membership Plan**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students and locate the Membership Plan column.
- **Expected.** The Membership Plan column is visible on the page for this role.
- **Evidence.** Record the visible Membership Plan column.

**[37-18](http://localhost:3000/test-guide/session?step=37-18) Assigned student roster shows Enrolled Batches**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students and locate the Enrolled Batches column.
- **Expected.** The Enrolled Batches column is visible on the page for this role.
- **Evidence.** Record the visible Enrolled Batches column.

**[37-19](http://localhost:3000/test-guide/session?step=37-19) Assigned student roster shows Copy Email**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students and locate the Copy Email button.
- **Expected.** The Copy Email button is visible on the page for this role.
- **Evidence.** Record the visible Copy Email button.

**[37-20](http://localhost:3000/test-guide/session?step=37-20) Coach can find Meera by name**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Search the assigned roster for Meera Iyer.
- **Expected.** Meera Iyer is visible after the interaction.
- **Evidence.** Record the text after completing the browser action.

**[37-21](http://localhost:3000/test-guide/session?step=37-21) Coach can find an enrolled learner by email**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Search the assigned roster for the Intermediate membership email.
- **Expected.** Arjun Varma is visible after the interaction.
- **Evidence.** Record the text after completing the browser action.

**[37-22](http://localhost:3000/test-guide/session?step=37-22) Advanced plan filter retains the advanced demo learner**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Click the Advanced membership filter in the Coach roster.
- **Expected.** Isha Menon is visible after the interaction.
- **Evidence.** Record the text after completing the browser action.

**[37-23](http://localhost:3000/test-guide/session?step=37-23) Coach Dashboard opens Game Reviews**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach, open the Game Reviews link in another tab and check the destination.
- **Expected.** The link opens /coach/reviews on this site.
- **Evidence.** Record the link label and browser destination.

**[37-24](http://localhost:3000/test-guide/session?step=37-24) Coach Dashboard opens My Students**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach, open the My Students link in another tab and check the destination.
- **Expected.** The link opens /coach/students on this site.
- **Evidence.** Record the link label and browser destination.

**[37-25](http://localhost:3000/test-guide/session?step=37-25) Coach Dashboard opens Attendance Hub**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach, open the Attendance Hub link in another tab and check the destination.
- **Expected.** The link opens /coach/attendance on this site.
- **Evidence.** Record the link label and browser destination.

**[37-26](http://localhost:3000/test-guide/session?step=37-26) Coach Dashboard opens Live Classrooms**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach, open the Live Classrooms link in another tab and check the destination.
- **Expected.** The link opens /coach/classrooms on this site.
- **Evidence.** Record the link label and browser destination.

**[37-27](http://localhost:3000/test-guide/session?step=37-27) Coach Dashboard opens Schedule**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach, open the Schedule link in another tab and check the destination.
- **Expected.** The link opens /coach/schedule on this site.
- **Evidence.** Record the link label and browser destination.

**[37-28](http://localhost:3000/test-guide/session?step=37-28) Coach Dashboard opens Tournaments**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach, open the Tournaments link in another tab and check the destination.
- **Expected.** The link opens /coach/tournaments on this site.
- **Evidence.** Record the link label and browser destination.

**[37-29](http://localhost:3000/test-guide/session?step=37-29) Coach Dashboard opens Exhibitions**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach, open the Exhibitions link in another tab and check the destination.
- **Expected.** The link opens /coach/exhibitions on this site.
- **Evidence.** Record the link label and browser destination.

**[37-30](http://localhost:3000/test-guide/session?step=37-30) Coach Dashboard opens Coaching AI Tools**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach, open the Coaching AI Tools link in another tab and check the destination.
- **Expected.** The link opens /coach/ai-tools on this site.
- **Evidence.** Record the link label and browser destination.


### Module 38 — Coach attendance, homework, schedules, reviews and events

**[38-1](http://localhost:3000/test-guide/session?step=38-1) Coach classrooms shows Live classrooms**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** Open /coach/classrooms and locate the Live classrooms heading.
- **Expected.** The Live classrooms heading is visible on the page for this role.
- **Evidence.** Record the visible Live classrooms heading.

**[38-2](http://localhost:3000/test-guide/session?step=38-2) Coach classrooms shows Pins, forks and safe king moves**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** Open /coach/classrooms and locate the Pins, forks and safe king moves heading.
- **Expected.** The Pins, forks and safe king moves heading is visible on the page for this role.
- **Evidence.** Record the visible Pins, forks and safe king moves heading.

**[38-3](http://localhost:3000/test-guide/session?step=38-3) Coach classrooms shows Convert a rook endgame**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** Open /coach/classrooms and locate the Convert a rook endgame heading.
- **Expected.** The Convert a rook endgame heading is visible on the page for this role.
- **Evidence.** Record the visible Convert a rook endgame heading.

**[38-4](http://localhost:3000/test-guide/session?step=38-4) Coach classrooms shows Calculate under the rapid clock**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** Open /coach/classrooms and locate the Calculate under the rapid clock heading.
- **Expected.** The Calculate under the rapid clock heading is visible on the page for this role.
- **Evidence.** Record the visible Calculate under the rapid clock heading.

**[38-5](http://localhost:3000/test-guide/session?step=38-5) Coach exhibition management shows Riverside Coach Challenge**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Open /coach/exhibitions and locate the Riverside Coach Challenge content.
- **Expected.** The Riverside Coach Challenge content is visible on the page for this role.
- **Evidence.** Record the visible Riverside Coach Challenge text.

**[38-6](http://localhost:3000/test-guide/session?step=38-6) Attendance workspace shows Attendance Hub**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance and locate the Attendance Hub heading.
- **Expected.** The Attendance Hub heading is visible on the page for this role.
- **Evidence.** Record the visible Attendance Hub heading.

**[38-7](http://localhost:3000/test-guide/session?step=38-7) Attendance workspace shows Coach Attendance Workspace**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance and locate the Coach Attendance Workspace heading.
- **Expected.** The Coach Attendance Workspace heading is visible on the page for this role.
- **Evidence.** Record the visible Coach Attendance Workspace heading.

**[38-8](http://localhost:3000/test-guide/session?step=38-8) Attendance workspace shows Student leave requests**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance and locate the Student leave requests heading.
- **Expected.** The Student leave requests heading is visible on the page for this role.
- **Evidence.** Record the visible Student leave requests heading.

**[38-9](http://localhost:3000/test-guide/session?step=38-9) Attendance workspace shows Select Batch**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance and locate the Select Batch content.
- **Expected.** The Select Batch content is visible on the page for this role.
- **Evidence.** Record the visible Select Batch text.

**[38-10](http://localhost:3000/test-guide/session?step=38-10) Attendance workspace shows Session Date**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance and locate the Session Date content.
- **Expected.** The Session Date content is visible on the page for this role.
- **Evidence.** Record the visible Session Date text.

**[38-11](http://localhost:3000/test-guide/session?step=38-11) Attendance workspace shows Session Topic**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance and locate the Session Topic label.
- **Expected.** The Session Topic label is visible on the page for this role.
- **Evidence.** Record the visible Session Topic label.

**[38-12](http://localhost:3000/test-guide/session?step=38-12) Attendance workspace shows Coach Notes**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance and locate the Coach Notes label.
- **Expected.** The Coach Notes label is visible on the page for this role.
- **Evidence.** Record the visible Coach Notes label.

**[38-13](http://localhost:3000/test-guide/session?step=38-13) Attendance workspace shows Mark All Present**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance and locate the Mark All Present button.
- **Expected.** The Mark All Present button is visible on the page for this role.
- **Evidence.** Record the visible Mark All Present button.

**[38-14](http://localhost:3000/test-guide/session?step=38-14) Attendance workspace shows Mark All Absent**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance and locate the Mark All Absent button.
- **Expected.** The Mark All Absent button is visible on the page for this role.
- **Evidence.** Record the visible Mark All Absent button.

**[38-15](http://localhost:3000/test-guide/session?step=38-15) Attendance workspace shows Search student**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance and locate the Search student placeholder.
- **Expected.** The Search student placeholder is visible on the page for this role.
- **Evidence.** Record the visible Search student placeholder.

**[38-16](http://localhost:3000/test-guide/session?step=38-16) Attendance workspace shows Save & Finalize Attendance**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance and locate the Save & Finalize Attendance button.
- **Expected.** The Save & Finalize Attendance button is visible on the page for this role.
- **Evidence.** Record the visible Save & Finalize Attendance button.

**[38-17](http://localhost:3000/test-guide/session?step=38-17) Review queue shows Game Review Queue**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Open /coach/reviews and locate the Game Review Queue heading.
- **Expected.** The Game Review Queue heading is visible on the page for this role.
- **Evidence.** Record the visible Game Review Queue heading.

**[38-18](http://localhost:3000/test-guide/session?step=38-18) Review queue shows Search by student, game title, or note**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Open /coach/reviews and locate the Search by student, game title, or note placeholder.
- **Expected.** The Search by student, game title, or note placeholder is visible on the page for this role.
- **Evidence.** Record the visible Search by student, game title, or note placeholder.

**[38-19](http://localhost:3000/test-guide/session?step=38-19) Review queue shows Pending**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Open /coach/reviews and locate the Pending button.
- **Expected.** The Pending button is visible on the page for this role.
- **Evidence.** Record the visible Pending button.

**[38-20](http://localhost:3000/test-guide/session?step=38-20) Review queue shows In Progress**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Open /coach/reviews and locate the In Progress button.
- **Expected.** The In Progress button is visible on the page for this role.
- **Evidence.** Record the visible In Progress button.

**[38-21](http://localhost:3000/test-guide/session?step=38-21) Review queue shows Completed**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Open /coach/reviews and locate the Completed button.
- **Expected.** The Completed button is visible on the page for this role.
- **Evidence.** Record the visible Completed button.

**[38-22](http://localhost:3000/test-guide/session?step=38-22) Review queue shows Sort: Newest**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Open /coach/reviews and locate the Sort: Newest button.
- **Expected.** The Sort: Newest button is visible on the page for this role.
- **Evidence.** Record the visible Sort: Newest button.

**[38-23](http://localhost:3000/test-guide/session?step=38-23) Coach schedule shows Academy schedule**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** Open /coach/schedule and locate the Academy schedule heading.
- **Expected.** The Academy schedule heading is visible on the page for this role.
- **Evidence.** Record the visible Academy schedule heading.

**[38-24](http://localhost:3000/test-guide/session?step=38-24) Coach schedule shows Weekly Timetable**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** Open /coach/schedule and locate the Weekly Timetable button.
- **Expected.** The Weekly Timetable button is visible on the page for this role.
- **Evidence.** Record the visible Weekly Timetable button.

**[38-25](http://localhost:3000/test-guide/session?step=38-25) Coach schedule shows By Branch**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** Open /coach/schedule and locate the By Branch button.
- **Expected.** The By Branch button is visible on the page for this role.
- **Evidence.** Record the visible By Branch button.

**[38-26](http://localhost:3000/test-guide/session?step=38-26) Coach tournament pairing workspace shows Tournament pairings**

- **Role and start.** Coach at `/coach/tournaments`.
- **Action.** Open /coach/tournaments and locate the Tournament pairings heading.
- **Expected.** The Tournament pairings heading is visible on the page for this role.
- **Evidence.** Record the visible Tournament pairings heading.

**[38-27](http://localhost:3000/test-guide/session?step=38-27) Coach tournament pairing workspace shows No academy tournaments configured yet**

- **Role and start.** Coach at `/coach/tournaments`.
- **Action.** Open /coach/tournaments and locate the No academy tournaments configured yet heading.
- **Expected.** The No academy tournaments configured yet heading is visible on the page for this role.
- **Evidence.** Record the visible No academy tournaments configured yet heading.

**[38-28](http://localhost:3000/test-guide/session?step=38-28) Coach exhibition controls shows Host an exhibition**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Open /coach/exhibitions and locate the Host an exhibition heading.
- **Expected.** The Host an exhibition heading is visible on the page for this role.
- **Evidence.** Record the visible Host an exhibition heading.

**[38-29](http://localhost:3000/test-guide/session?step=38-29) Coach exhibition controls shows Your exhibitions**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Open /coach/exhibitions and locate the Your exhibitions heading.
- **Expected.** The Your exhibitions heading is visible on the page for this role.
- **Evidence.** Record the visible Your exhibitions heading.

**[38-30](http://localhost:3000/test-guide/session?step=38-30) Coach exhibition controls shows Exhibition name**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Open /coach/exhibitions and locate the Exhibition name label.
- **Expected.** The Exhibition name label is visible on the page for this role.
- **Evidence.** Record the visible Exhibition name label.

**[38-31](http://localhost:3000/test-guide/session?step=38-31) Coach exhibition controls shows Number of boards**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Open /coach/exhibitions and locate the Number of boards label.
- **Expected.** The Number of boards label is visible on the page for this role.
- **Evidence.** Record the visible Number of boards label.

**[38-32](http://localhost:3000/test-guide/session?step=38-32) Coach exhibition controls shows Time per player**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Open /coach/exhibitions and locate the Time per player label.
- **Expected.** The Time per player label is visible on the page for this role.
- **Evidence.** Record the visible Time per player label.

**[38-33](http://localhost:3000/test-guide/session?step=38-33) Coach exhibition controls shows Create exhibition**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Open /coach/exhibitions and locate the Create exhibition button.
- **Expected.** The Create exhibition button is visible on the page for this role.
- **Evidence.** Record the visible Create exhibition button.

**[38-34](http://localhost:3000/test-guide/session?step=38-34) Coach exhibition controls shows Host board**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Open /coach/exhibitions and locate the Host board link.
- **Expected.** The Host board link is visible on the page for this role.
- **Evidence.** Record the visible Host board link.

**[38-35](http://localhost:3000/test-guide/session?step=38-35) Coaching AI desk shows Coaching AI Tools**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools and locate the Coaching AI Tools heading.
- **Expected.** The Coaching AI Tools heading is visible on the page for this role.
- **Evidence.** Record the visible Coaching AI Tools heading.

**[38-36](http://localhost:3000/test-guide/session?step=38-36) Coaching AI desk shows Course Curriculum Planner**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools and locate the Course Curriculum Planner button.
- **Expected.** The Course Curriculum Planner button is visible on the page for this role.
- **Evidence.** Record the visible Course Curriculum Planner button.

**[38-37](http://localhost:3000/test-guide/session?step=38-37) Coaching AI desk shows Student Evaluation & Report**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools and locate the Student Evaluation & Report button.
- **Expected.** The Student Evaluation & Report button is visible on the page for this role.
- **Evidence.** Record the visible Student Evaluation & Report button.

**[38-38](http://localhost:3000/test-guide/session?step=38-38) Coaching AI desk shows PGN Annotator & Auditor**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools and locate the PGN Annotator & Auditor button.
- **Expected.** The PGN Annotator & Auditor button is visible on the page for this role.
- **Evidence.** Record the visible PGN Annotator & Auditor button.

**[38-39](http://localhost:3000/test-guide/session?step=38-39) Coaching AI desk shows Tournament Broadcast Drafter**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools and locate the Tournament Broadcast Drafter button.
- **Expected.** The Tournament Broadcast Drafter button is visible on the page for this role.
- **Evidence.** Record the visible Tournament Broadcast Drafter button.

**[38-40](http://localhost:3000/test-guide/session?step=38-40) Coaching AI desk shows Load Sample**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools and locate the Load Sample button.
- **Expected.** The Load Sample button is visible on the page for this role.
- **Evidence.** Record the visible Load Sample button.

**[38-41](http://localhost:3000/test-guide/session?step=38-41) Coaching AI desk shows Syllabus Generation Parameters**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools and locate the Syllabus Generation Parameters heading.
- **Expected.** The Syllabus Generation Parameters heading is visible on the page for this role.
- **Evidence.** Record the visible Syllabus Generation Parameters heading.

**[38-42](http://localhost:3000/test-guide/session?step=38-42) Coaching AI desk shows Target Level**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools and locate the Target Level label.
- **Expected.** The Target Level label is visible on the page for this role.
- **Evidence.** Record the visible Target Level label.

**[38-43](http://localhost:3000/test-guide/session?step=38-43) Coaching AI desk shows Core Chess Topic**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools and locate the Core Chess Topic label.
- **Expected.** The Core Chess Topic label is visible on the page for this role.
- **Evidence.** Record the visible Core Chess Topic label.

**[38-44](http://localhost:3000/test-guide/session?step=38-44) Coaching AI desk shows Duration (Weeks)**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools and locate the Duration (Weeks) label.
- **Expected.** The Duration (Weeks) label is visible on the page for this role.
- **Evidence.** Record the visible Duration (Weeks) label.

**[38-45](http://localhost:3000/test-guide/session?step=38-45) Coaching AI desk shows Pedagogical Focus**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools and locate the Pedagogical Focus label.
- **Expected.** The Pedagogical Focus label is visible on the page for this role.
- **Evidence.** Record the visible Pedagogical Focus label.

**[38-46](http://localhost:3000/test-guide/session?step=38-46) Coaching AI desk shows Generate Structured Course**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools and locate the Generate Structured Course button.
- **Expected.** The Generate Structured Course button is visible on the page for this role.
- **Evidence.** Record the visible Generate Structured Course button.

**[38-47](http://localhost:3000/test-guide/session?step=38-47) Coach review queue fits a 390-pixel mobile viewport**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Open /coach/reviews at 390 by 844 pixels and check the Game Review Queue heading and horizontal scrolling.
- **Expected.** The Game Review Queue heading is visible and the page fits the viewport.
- **Evidence.** Record viewport and document widths and the visible heading.

**[38-48](http://localhost:3000/test-guide/session?step=38-48) Coach timetable fits a 390-pixel mobile viewport**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** Open /coach/schedule at 390 by 844 pixels and check the Academy schedule heading and horizontal scrolling.
- **Expected.** The Academy schedule heading is visible and the page fits the viewport.
- **Evidence.** Record viewport and document widths and the visible heading.

**[38-49](http://localhost:3000/test-guide/session?step=38-49) Coach review search can find Aarav’s assigned game review**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Enter Aarav Mehta in the review queue search.
- **Expected.** Aarav Mehta is visible after the interaction.
- **Evidence.** Record the heading after completing the browser action.


### Module 39 — Admin admissions, learners and attendance

**[39-1](http://localhost:3000/test-guide/session?step=39-1) Learner record shows name**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** Open /admin/collections/users/create and locate the name editor.
- **Expected.** The name editor is visible on the page for this role.
- **Evidence.** Record the visible name field.

**[39-2](http://localhost:3000/test-guide/session?step=39-2) Learner record shows email**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** Open /admin/collections/users/create and locate the email editor.
- **Expected.** The email editor is visible on the page for this role.
- **Evidence.** Record the visible email field.

**[39-3](http://localhost:3000/test-guide/session?step=39-3) Learner record shows password**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** Open /admin/collections/users/create and locate the password editor.
- **Expected.** The password editor is visible on the page for this role.
- **Evidence.** Record the visible password field.

**[39-4](http://localhost:3000/test-guide/session?step=39-4) Learner record shows roles**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** Open /admin/collections/users/create and locate the roles editor.
- **Expected.** The roles editor is visible on the page for this role.
- **Evidence.** Record the visible roles field.

**[39-5](http://localhost:3000/test-guide/session?step=39-5) Learner record shows guardians**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** Open /admin/collections/users/create and locate the guardians editor.
- **Expected.** The guardians editor is visible on the page for this role.
- **Evidence.** Record the visible guardians field.

**[39-6](http://localhost:3000/test-guide/session?step=39-6) Learner record shows guardian report note**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** Open /admin/collections/users/create and locate the guardian report note editor.
- **Expected.** The guardian report note editor is visible on the page for this role.
- **Evidence.** Record the visible guardian report note field.

**[39-7](http://localhost:3000/test-guide/session?step=39-7) Learner record shows plan**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** Open /admin/collections/users/create and locate the plan editor.
- **Expected.** The plan editor is visible on the page for this role.
- **Evidence.** Record the visible plan field.

**[39-8](http://localhost:3000/test-guide/session?step=39-8) Learner record shows is premium**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** Open /admin/collections/users/create and locate the is premium editor.
- **Expected.** The is premium editor is visible on the page for this role.
- **Evidence.** Record the visible is premium field.

**[39-9](http://localhost:3000/test-guide/session?step=39-9) Learner record shows subscription expires at**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** Open /admin/collections/users/create and locate the subscription expires at editor.
- **Expected.** The subscription expires at editor is visible on the page for this role.
- **Evidence.** Record the visible subscription expires at field.

**[39-10](http://localhost:3000/test-guide/session?step=39-10) Learner record shows billing cycle**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** Open /admin/collections/users/create and locate the billing cycle editor.
- **Expected.** The billing cycle editor is visible on the page for this role.
- **Evidence.** Record the visible billing cycle field.

**[39-11](http://localhost:3000/test-guide/session?step=39-11) Learner directory shows Name**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** Open /admin/collections/users and locate the Name column.
- **Expected.** The Name column is visible on the page for this role.
- **Evidence.** Record the visible Name column.

**[39-12](http://localhost:3000/test-guide/session?step=39-12) Learner directory shows Email**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** Open /admin/collections/users and locate the Email column.
- **Expected.** The Email column is visible on the page for this role.
- **Evidence.** Record the visible Email column.

**[39-13](http://localhost:3000/test-guide/session?step=39-13) Branch record shows name**

- **Role and start.** Admin at `/admin/collections/branches/create`.
- **Action.** Open /admin/collections/branches/create and locate the name editor.
- **Expected.** The name editor is visible on the page for this role.
- **Evidence.** Record the visible name field.

**[39-14](http://localhost:3000/test-guide/session?step=39-14) Branch record shows location**

- **Role and start.** Admin at `/admin/collections/branches/create`.
- **Action.** Open /admin/collections/branches/create and locate the location editor.
- **Expected.** The location editor is visible on the page for this role.
- **Evidence.** Record the visible location field.

**[39-15](http://localhost:3000/test-guide/session?step=39-15) Branch record shows managers**

- **Role and start.** Admin at `/admin/collections/branches/create`.
- **Action.** Open /admin/collections/branches/create and locate the managers editor.
- **Expected.** The managers editor is visible on the page for this role.
- **Evidence.** Record the visible managers field.

**[39-16](http://localhost:3000/test-guide/session?step=39-16) Batch enrollment shows name**

- **Role and start.** Admin at `/admin/collections/batches/create`.
- **Action.** Open /admin/collections/batches/create and locate the name editor.
- **Expected.** The name editor is visible on the page for this role.
- **Evidence.** Record the visible name field.

**[39-17](http://localhost:3000/test-guide/session?step=39-17) Batch enrollment shows branch**

- **Role and start.** Admin at `/admin/collections/batches/create`.
- **Action.** Open /admin/collections/batches/create and locate the branch editor.
- **Expected.** The branch editor is visible on the page for this role.
- **Evidence.** Record the visible branch field.

**[39-18](http://localhost:3000/test-guide/session?step=39-18) Batch enrollment shows level**

- **Role and start.** Admin at `/admin/collections/batches/create`.
- **Action.** Open /admin/collections/batches/create and locate the level editor.
- **Expected.** The level editor is visible on the page for this role.
- **Evidence.** Record the visible level field.

**[39-19](http://localhost:3000/test-guide/session?step=39-19) Batch enrollment shows schedule days**

- **Role and start.** Admin at `/admin/collections/batches/create`.
- **Action.** Open /admin/collections/batches/create and locate the schedule days editor.
- **Expected.** The schedule days editor is visible on the page for this role.
- **Evidence.** Record the visible schedule days field.

**[39-20](http://localhost:3000/test-guide/session?step=39-20) Batch enrollment shows timing**

- **Role and start.** Admin at `/admin/collections/batches/create`.
- **Action.** Open /admin/collections/batches/create and locate the timing editor.
- **Expected.** The timing editor is visible on the page for this role.
- **Evidence.** Record the visible timing field.

**[39-21](http://localhost:3000/test-guide/session?step=39-21) Batch enrollment shows starts at local**

- **Role and start.** Admin at `/admin/collections/batches/create`.
- **Action.** Open /admin/collections/batches/create and locate the starts at local editor.
- **Expected.** The starts at local editor is visible on the page for this role.
- **Evidence.** Record the visible starts at local field.

**[39-22](http://localhost:3000/test-guide/session?step=39-22) Batch enrollment shows ends at local**

- **Role and start.** Admin at `/admin/collections/batches/create`.
- **Action.** Open /admin/collections/batches/create and locate the ends at local editor.
- **Expected.** The ends at local editor is visible on the page for this role.
- **Evidence.** Record the visible ends at local field.

**[39-23](http://localhost:3000/test-guide/session?step=39-23) Batch enrollment shows coaches**

- **Role and start.** Admin at `/admin/collections/batches/create`.
- **Action.** Open /admin/collections/batches/create and locate the coaches editor.
- **Expected.** The coaches editor is visible on the page for this role.
- **Evidence.** Record the visible coaches field.

**[39-24](http://localhost:3000/test-guide/session?step=39-24) Batch enrollment shows students**

- **Role and start.** Admin at `/admin/collections/batches/create`.
- **Action.** Open /admin/collections/batches/create and locate the students editor.
- **Expected.** The students editor is visible on the page for this role.
- **Evidence.** Record the visible students field.

**[39-25](http://localhost:3000/test-guide/session?step=39-25) Batch enrollment shows is active**

- **Role and start.** Admin at `/admin/collections/batches/create`.
- **Action.** Open /admin/collections/batches/create and locate the is active editor.
- **Expected.** The is active editor is visible on the page for this role.
- **Evidence.** Record the visible is active field.

**[39-26](http://localhost:3000/test-guide/session?step=39-26) Class attendance session shows session date**

- **Role and start.** Admin at `/admin/collections/attendance-sessions/create`.
- **Action.** Open /admin/collections/attendance-sessions/create and locate the session date editor.
- **Expected.** The session date editor is visible on the page for this role.
- **Evidence.** Record the visible session date field.

**[39-27](http://localhost:3000/test-guide/session?step=39-27) Class attendance session shows batch**

- **Role and start.** Admin at `/admin/collections/attendance-sessions/create`.
- **Action.** Open /admin/collections/attendance-sessions/create and locate the batch editor.
- **Expected.** The batch editor is visible on the page for this role.
- **Evidence.** Record the visible batch field.

**[39-28](http://localhost:3000/test-guide/session?step=39-28) Class attendance session shows coach**

- **Role and start.** Admin at `/admin/collections/attendance-sessions/create`.
- **Action.** Open /admin/collections/attendance-sessions/create and locate the coach editor.
- **Expected.** The coach editor is visible on the page for this role.
- **Evidence.** Record the visible coach field.

**[39-29](http://localhost:3000/test-guide/session?step=39-29) Class attendance session shows topic**

- **Role and start.** Admin at `/admin/collections/attendance-sessions/create`.
- **Action.** Open /admin/collections/attendance-sessions/create and locate the topic editor.
- **Expected.** The topic editor is visible on the page for this role.
- **Evidence.** Record the visible topic field.

**[39-30](http://localhost:3000/test-guide/session?step=39-30) Class attendance session shows notes**

- **Role and start.** Admin at `/admin/collections/attendance-sessions/create`.
- **Action.** Open /admin/collections/attendance-sessions/create and locate the notes editor.
- **Expected.** The notes editor is visible on the page for this role.
- **Evidence.** Record the visible notes field.

**[39-31](http://localhost:3000/test-guide/session?step=39-31) Attendance record shows session**

- **Role and start.** Admin at `/admin/collections/attendance-records/create`.
- **Action.** Open /admin/collections/attendance-records/create and locate the session editor.
- **Expected.** The session editor is visible on the page for this role.
- **Evidence.** Record the visible session field.

**[39-32](http://localhost:3000/test-guide/session?step=39-32) Attendance record shows student**

- **Role and start.** Admin at `/admin/collections/attendance-records/create`.
- **Action.** Open /admin/collections/attendance-records/create and locate the student editor.
- **Expected.** The student editor is visible on the page for this role.
- **Evidence.** Record the visible student field.

**[39-33](http://localhost:3000/test-guide/session?step=39-33) Attendance record shows batch**

- **Role and start.** Admin at `/admin/collections/attendance-records/create`.
- **Action.** Open /admin/collections/attendance-records/create and locate the batch editor.
- **Expected.** The batch editor is visible on the page for this role.
- **Evidence.** Record the visible batch field.

**[39-34](http://localhost:3000/test-guide/session?step=39-34) Attendance record shows session date**

- **Role and start.** Admin at `/admin/collections/attendance-records/create`.
- **Action.** Open /admin/collections/attendance-records/create and locate the session date editor.
- **Expected.** The session date editor is visible on the page for this role.
- **Evidence.** Record the visible session date field.

**[39-35](http://localhost:3000/test-guide/session?step=39-35) Attendance record shows status**

- **Role and start.** Admin at `/admin/collections/attendance-records/create`.
- **Action.** Open /admin/collections/attendance-records/create and locate the status editor.
- **Expected.** The status editor is visible on the page for this role.
- **Evidence.** Record the visible status field.

**[39-36](http://localhost:3000/test-guide/session?step=39-36) Attendance record shows remarks**

- **Role and start.** Admin at `/admin/collections/attendance-records/create`.
- **Action.** Open /admin/collections/attendance-records/create and locate the remarks editor.
- **Expected.** The remarks editor is visible on the page for this role.
- **Evidence.** Record the visible remarks field.

**[39-37](http://localhost:3000/test-guide/session?step=39-37) Guardian report records student**

- **Role and start.** Admin at `/admin/collections/guardian-reports`.
- **Action.** Open /admin/collections/guardian-reports, open the first saved record, and inspect the student field.
- **Expected.** The saved record displays student.
- **Evidence.** Record the visible field label without copying personal data.

**[39-38](http://localhost:3000/test-guide/session?step=39-38) Guardian report records report month**

- **Role and start.** Admin at `/admin/collections/guardian-reports`.
- **Action.** Open /admin/collections/guardian-reports, open the first saved record, and inspect the report month field.
- **Expected.** The saved record displays report month.
- **Evidence.** Record the visible field label without copying personal data.

**[39-39](http://localhost:3000/test-guide/session?step=39-39) Guardian report records classes attended**

- **Role and start.** Admin at `/admin/collections/guardian-reports`.
- **Action.** Open /admin/collections/guardian-reports, open the first saved record, and inspect the classes attended field.
- **Expected.** The saved record displays classes attended.
- **Evidence.** Record the visible field label without copying personal data.

**[39-40](http://localhost:3000/test-guide/session?step=39-40) Guardian report records puzzles solved**

- **Role and start.** Admin at `/admin/collections/guardian-reports`.
- **Action.** Open /admin/collections/guardian-reports, open the first saved record, and inspect the puzzles solved field.
- **Expected.** The saved record displays puzzles solved.
- **Evidence.** Record the visible field label without copying personal data.

**[39-41](http://localhost:3000/test-guide/session?step=39-41) Guardian report records quizzes completed**

- **Role and start.** Admin at `/admin/collections/guardian-reports`.
- **Action.** Open /admin/collections/guardian-reports, open the first saved record, and inspect the quizzes completed field.
- **Expected.** The saved record displays quizzes completed.
- **Evidence.** Record the visible field label without copying personal data.

**[39-42](http://localhost:3000/test-guide/session?step=39-42) Guardian report records puzzle rating**

- **Role and start.** Admin at `/admin/collections/guardian-reports`.
- **Action.** Open /admin/collections/guardian-reports, open the first saved record, and inspect the puzzle rating field.
- **Expected.** The saved record displays puzzle rating.
- **Evidence.** Record the visible field label without copying personal data.

**[39-43](http://localhost:3000/test-guide/session?step=39-43) Leave request queue shows Student**

- **Role and start.** Admin at `/admin/collections/attendance-leave-requests`.
- **Action.** Open /admin/collections/attendance-leave-requests and locate the Student column.
- **Expected.** The Student column is visible on the page for this role.
- **Evidence.** Record the visible Student column.

**[39-44](http://localhost:3000/test-guide/session?step=39-44) Leave request queue shows Batch**

- **Role and start.** Admin at `/admin/collections/attendance-leave-requests`.
- **Action.** Open /admin/collections/attendance-leave-requests and locate the Batch column.
- **Expected.** The Batch column is visible on the page for this role.
- **Evidence.** Record the visible Batch column.

**[39-45](http://localhost:3000/test-guide/session?step=39-45) Leave request queue shows Date**

- **Role and start.** Admin at `/admin/collections/attendance-leave-requests`.
- **Action.** Open /admin/collections/attendance-leave-requests and locate the Date column.
- **Expected.** The Date column is visible on the page for this role.
- **Evidence.** Record the visible Date column.

**[39-46](http://localhost:3000/test-guide/session?step=39-46) Admission inquiries shows Name**

- **Role and start.** Admin at `/admin/collections/contact`.
- **Action.** Open /admin/collections/contact and locate the Name column.
- **Expected.** The Name column is visible on the page for this role.
- **Evidence.** Record the visible Name column.

**[39-47](http://localhost:3000/test-guide/session?step=39-47) Admission inquiries shows Email**

- **Role and start.** Admin at `/admin/collections/contact`.
- **Action.** Open /admin/collections/contact and locate the Email column.
- **Expected.** The Email column is visible on the page for this role.
- **Evidence.** Record the visible Email column.

**[39-48](http://localhost:3000/test-guide/session?step=39-48) Admission inquiries shows Subject**

- **Role and start.** Admin at `/admin/collections/contact`.
- **Action.** Open /admin/collections/contact and locate the Subject column.
- **Expected.** The Subject column is visible on the page for this role.
- **Evidence.** Record the visible Subject column.


### Module 40 — Admin fees, payments and coaching operations

**[40-1](http://localhost:3000/test-guide/session?step=40-1) Academy fee entry shows title**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** Open /admin/collections/academy-fees/create and locate the title editor.
- **Expected.** The title editor is visible on the page for this role.
- **Evidence.** Record the visible title field.

**[40-2](http://localhost:3000/test-guide/session?step=40-2) Academy fee entry shows student**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** Open /admin/collections/academy-fees/create and locate the student editor.
- **Expected.** The student editor is visible on the page for this role.
- **Evidence.** Record the visible student field.

**[40-3](http://localhost:3000/test-guide/session?step=40-3) Academy fee entry shows amount**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** Open /admin/collections/academy-fees/create and locate the amount editor.
- **Expected.** The amount editor is visible on the page for this role.
- **Evidence.** Record the visible amount field.

**[40-4](http://localhost:3000/test-guide/session?step=40-4) Academy fee entry shows currency**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** Open /admin/collections/academy-fees/create and locate the currency editor.
- **Expected.** The currency editor is visible on the page for this role.
- **Evidence.** Record the visible currency field.

**[40-5](http://localhost:3000/test-guide/session?step=40-5) Academy fee entry shows due on**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** Open /admin/collections/academy-fees/create and locate the due on editor.
- **Expected.** The due on editor is visible on the page for this role.
- **Evidence.** Record the visible due on field.

**[40-6](http://localhost:3000/test-guide/session?step=40-6) Academy fee entry shows status**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** Open /admin/collections/academy-fees/create and locate the status editor.
- **Expected.** The status editor is visible on the page for this role.
- **Evidence.** Record the visible status field.

**[40-7](http://localhost:3000/test-guide/session?step=40-7) Recurring fee setup shows title**

- **Role and start.** Admin at `/admin/collections/academy-fee-schedules/create`.
- **Action.** Open /admin/collections/academy-fee-schedules/create and locate the title editor.
- **Expected.** The title editor is visible on the page for this role.
- **Evidence.** Record the visible title field.

**[40-8](http://localhost:3000/test-guide/session?step=40-8) Recurring fee setup shows student**

- **Role and start.** Admin at `/admin/collections/academy-fee-schedules/create`.
- **Action.** Open /admin/collections/academy-fee-schedules/create and locate the student editor.
- **Expected.** The student editor is visible on the page for this role.
- **Evidence.** Record the visible student field.

**[40-9](http://localhost:3000/test-guide/session?step=40-9) Recurring fee setup shows amount**

- **Role and start.** Admin at `/admin/collections/academy-fee-schedules/create`.
- **Action.** Open /admin/collections/academy-fee-schedules/create and locate the amount editor.
- **Expected.** The amount editor is visible on the page for this role.
- **Evidence.** Record the visible amount field.

**[40-10](http://localhost:3000/test-guide/session?step=40-10) Recurring fee setup shows currency**

- **Role and start.** Admin at `/admin/collections/academy-fee-schedules/create`.
- **Action.** Open /admin/collections/academy-fee-schedules/create and locate the currency editor.
- **Expected.** The currency editor is visible on the page for this role.
- **Evidence.** Record the visible currency field.

**[40-11](http://localhost:3000/test-guide/session?step=40-11) Recurring fee setup shows starts in**

- **Role and start.** Admin at `/admin/collections/academy-fee-schedules/create`.
- **Action.** Open /admin/collections/academy-fee-schedules/create and locate the starts in editor.
- **Expected.** The starts in editor is visible on the page for this role.
- **Evidence.** Record the visible starts in field.

**[40-12](http://localhost:3000/test-guide/session?step=40-12) Recurring fee setup shows due day**

- **Role and start.** Admin at `/admin/collections/academy-fee-schedules/create`.
- **Action.** Open /admin/collections/academy-fee-schedules/create and locate the due day editor.
- **Expected.** The due day editor is visible on the page for this role.
- **Evidence.** Record the visible due day field.

**[40-13](http://localhost:3000/test-guide/session?step=40-13) Recurring fee setup shows active**

- **Role and start.** Admin at `/admin/collections/academy-fee-schedules/create`.
- **Action.** Open /admin/collections/academy-fee-schedules/create and locate the active editor.
- **Expected.** The active editor is visible on the page for this role.
- **Evidence.** Record the visible active field.

**[40-14](http://localhost:3000/test-guide/session?step=40-14) Payment ledger entry shows user**

- **Role and start.** Admin at `/admin/collections/payments/create`.
- **Action.** Open /admin/collections/payments/create and locate the user editor.
- **Expected.** The user editor is visible on the page for this role.
- **Evidence.** Record the visible user field.

**[40-15](http://localhost:3000/test-guide/session?step=40-15) Payment ledger entry shows amount**

- **Role and start.** Admin at `/admin/collections/payments/create`.
- **Action.** Open /admin/collections/payments/create and locate the amount editor.
- **Expected.** The amount editor is visible on the page for this role.
- **Evidence.** Record the visible amount field.

**[40-16](http://localhost:3000/test-guide/session?step=40-16) Payment ledger entry shows currency**

- **Role and start.** Admin at `/admin/collections/payments/create`.
- **Action.** Open /admin/collections/payments/create and locate the currency editor.
- **Expected.** The currency editor is visible on the page for this role.
- **Evidence.** Record the visible currency field.

**[40-17](http://localhost:3000/test-guide/session?step=40-17) Payment ledger entry shows status**

- **Role and start.** Admin at `/admin/collections/payments/create`.
- **Action.** Open /admin/collections/payments/create and locate the status editor.
- **Expected.** The status editor is visible on the page for this role.
- **Evidence.** Record the visible status field.

**[40-18](http://localhost:3000/test-guide/session?step=40-18) Payment ledger entry shows gateway**

- **Role and start.** Admin at `/admin/collections/payments/create`.
- **Action.** Open /admin/collections/payments/create and locate the gateway editor.
- **Expected.** The gateway editor is visible on the page for this role.
- **Evidence.** Record the visible gateway field.

**[40-19](http://localhost:3000/test-guide/session?step=40-19) Payment ledger entry shows booking type**

- **Role and start.** Admin at `/admin/collections/payments/create`.
- **Action.** Open /admin/collections/payments/create and locate the booking type editor.
- **Expected.** The booking type editor is visible on the page for this role.
- **Evidence.** Record the visible booking type field.

**[40-20](http://localhost:3000/test-guide/session?step=40-20) Payment ledger entry shows plan name**

- **Role and start.** Admin at `/admin/collections/payments/create`.
- **Action.** Open /admin/collections/payments/create and locate the plan name editor.
- **Expected.** The plan name editor is visible on the page for this role.
- **Evidence.** Record the visible plan name field.

**[40-21](http://localhost:3000/test-guide/session?step=40-21) Payment ledger entry shows order id**

- **Role and start.** Admin at `/admin/collections/payments/create`.
- **Action.** Open /admin/collections/payments/create and locate the order id editor.
- **Expected.** The order id editor is visible on the page for this role.
- **Evidence.** Record the visible order id field.

**[40-22](http://localhost:3000/test-guide/session?step=40-22) Payment ledger entry shows payment id**

- **Role and start.** Admin at `/admin/collections/payments/create`.
- **Action.** Open /admin/collections/payments/create and locate the payment id editor.
- **Expected.** The payment id editor is visible on the page for this role.
- **Evidence.** Record the visible payment id field.

**[40-23](http://localhost:3000/test-guide/session?step=40-23) Payment ledger entry shows failure reason**

- **Role and start.** Admin at `/admin/collections/payments/create`.
- **Action.** Open /admin/collections/payments/create and locate the failure reason editor.
- **Expected.** The failure reason editor is visible on the page for this role.
- **Evidence.** Record the visible failure reason field.

**[40-24](http://localhost:3000/test-guide/session?step=40-24) Payment ledger entry shows notes**

- **Role and start.** Admin at `/admin/collections/payments/create`.
- **Action.** Open /admin/collections/payments/create and locate the notes editor.
- **Expected.** The notes editor is visible on the page for this role.
- **Evidence.** Record the visible notes field.

**[40-25](http://localhost:3000/test-guide/session?step=40-25) Private coaching record shows student**

- **Role and start.** Admin at `/admin/collections/one-on-one-sessions/create`.
- **Action.** Open /admin/collections/one-on-one-sessions/create and locate the student editor.
- **Expected.** The student editor is visible on the page for this role.
- **Evidence.** Record the visible student field.

**[40-26](http://localhost:3000/test-guide/session?step=40-26) Private coaching record shows coach**

- **Role and start.** Admin at `/admin/collections/one-on-one-sessions/create`.
- **Action.** Open /admin/collections/one-on-one-sessions/create and locate the coach editor.
- **Expected.** The coach editor is visible on the page for this role.
- **Evidence.** Record the visible coach field.

**[40-27](http://localhost:3000/test-guide/session?step=40-27) Private coaching record shows scheduled at**

- **Role and start.** Admin at `/admin/collections/one-on-one-sessions/create`.
- **Action.** Open /admin/collections/one-on-one-sessions/create and locate the scheduled at editor.
- **Expected.** The scheduled at editor is visible on the page for this role.
- **Evidence.** Record the visible scheduled at field.

**[40-28](http://localhost:3000/test-guide/session?step=40-28) Private coaching record shows duration mins**

- **Role and start.** Admin at `/admin/collections/one-on-one-sessions/create`.
- **Action.** Open /admin/collections/one-on-one-sessions/create and locate the duration mins editor.
- **Expected.** The duration mins editor is visible on the page for this role.
- **Evidence.** Record the visible duration mins field.

**[40-29](http://localhost:3000/test-guide/session?step=40-29) Private coaching record shows session type**

- **Role and start.** Admin at `/admin/collections/one-on-one-sessions/create`.
- **Action.** Open /admin/collections/one-on-one-sessions/create and locate the session type editor.
- **Expected.** The session type editor is visible on the page for this role.
- **Evidence.** Record the visible session type field.

**[40-30](http://localhost:3000/test-guide/session?step=40-30) Private coaching record shows student goals**

- **Role and start.** Admin at `/admin/collections/one-on-one-sessions/create`.
- **Action.** Open /admin/collections/one-on-one-sessions/create and locate the student goals editor.
- **Expected.** The student goals editor is visible on the page for this role.
- **Evidence.** Record the visible student goals field.

**[40-31](http://localhost:3000/test-guide/session?step=40-31) Private coaching record shows pgn for review**

- **Role and start.** Admin at `/admin/collections/one-on-one-sessions/create`.
- **Action.** Open /admin/collections/one-on-one-sessions/create and locate the pgn for review editor.
- **Expected.** The pgn for review editor is visible on the page for this role.
- **Evidence.** Record the visible pgn for review field.

**[40-32](http://localhost:3000/test-guide/session?step=40-32) Private coaching record shows meet link**

- **Role and start.** Admin at `/admin/collections/one-on-one-sessions/create`.
- **Action.** Open /admin/collections/one-on-one-sessions/create and locate the meet link editor.
- **Expected.** The meet link editor is visible on the page for this role.
- **Evidence.** Record the visible meet link field.

**[40-33](http://localhost:3000/test-guide/session?step=40-33) Private coaching record shows status**

- **Role and start.** Admin at `/admin/collections/one-on-one-sessions/create`.
- **Action.** Open /admin/collections/one-on-one-sessions/create and locate the status editor.
- **Expected.** The status editor is visible on the page for this role.
- **Evidence.** Record the visible status field.

**[40-34](http://localhost:3000/test-guide/session?step=40-34) Private coaching record shows amount**

- **Role and start.** Admin at `/admin/collections/one-on-one-sessions/create`.
- **Action.** Open /admin/collections/one-on-one-sessions/create and locate the amount editor.
- **Expected.** The amount editor is visible on the page for this role.
- **Evidence.** Record the visible amount field.

**[40-35](http://localhost:3000/test-guide/session?step=40-35) Private coaching record shows payment currency**

- **Role and start.** Admin at `/admin/collections/one-on-one-sessions/create`.
- **Action.** Open /admin/collections/one-on-one-sessions/create and locate the payment currency editor.
- **Expected.** The payment currency editor is visible on the page for this role.
- **Evidence.** Record the visible payment currency field.

**[40-36](http://localhost:3000/test-guide/session?step=40-36) Fee ledger shows Student**

- **Role and start.** Admin at `/admin/collections/academy-fees`.
- **Action.** Open /admin/collections/academy-fees and locate the Student column.
- **Expected.** The Student column is visible on the page for this role.
- **Evidence.** Record the visible Student column.

**[40-37](http://localhost:3000/test-guide/session?step=40-37) Fee ledger shows Amount**

- **Role and start.** Admin at `/admin/collections/academy-fees`.
- **Action.** Open /admin/collections/academy-fees and locate the Amount column.
- **Expected.** The Amount column is visible on the page for this role.
- **Evidence.** Record the visible Amount column.

**[40-38](http://localhost:3000/test-guide/session?step=40-38) Fee ledger shows Currency**

- **Role and start.** Admin at `/admin/collections/academy-fees`.
- **Action.** Open /admin/collections/academy-fees and locate the Currency column.
- **Expected.** The Currency column is visible on the page for this role.
- **Evidence.** Record the visible Currency column.

**[40-39](http://localhost:3000/test-guide/session?step=40-39) Fee ledger shows Due On**

- **Role and start.** Admin at `/admin/collections/academy-fees`.
- **Action.** Open /admin/collections/academy-fees and locate the Due On column.
- **Expected.** The Due On column is visible on the page for this role.
- **Evidence.** Record the visible Due On column.

**[40-40](http://localhost:3000/test-guide/session?step=40-40) Fee ledger shows Status**

- **Role and start.** Admin at `/admin/collections/academy-fees`.
- **Action.** Open /admin/collections/academy-fees and locate the Status column.
- **Expected.** The Status column is visible on the page for this role.
- **Evidence.** Record the visible Status column.

**[40-41](http://localhost:3000/test-guide/session?step=40-41) Audit history shows Action**

- **Role and start.** Admin at `/admin/collections/audit-logs`.
- **Action.** Open /admin/collections/audit-logs and locate the Action column.
- **Expected.** The Action column is visible on the page for this role.
- **Evidence.** Record the visible Action column.

**[40-42](http://localhost:3000/test-guide/session?step=40-42) Audit history shows Severity**

- **Role and start.** Admin at `/admin/collections/audit-logs`.
- **Action.** Open /admin/collections/audit-logs and locate the Severity column.
- **Expected.** The Severity column is visible on the page for this role.
- **Evidence.** Record the visible Severity column.

**[40-43](http://localhost:3000/test-guide/session?step=40-43) Audit history shows User**

- **Role and start.** Admin at `/admin/collections/audit-logs`.
- **Action.** Open /admin/collections/audit-logs and locate the User column.
- **Expected.** The User column is visible on the page for this role.
- **Evidence.** Record the visible User column.

**[40-44](http://localhost:3000/test-guide/session?step=40-44) Fee reminder management shows WhatsApp Fee Reminders**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Open /admin/whatsapp-fee-reminders and locate the WhatsApp Fee Reminders heading.
- **Expected.** The WhatsApp Fee Reminders heading is visible on the page for this role.
- **Evidence.** Record the visible WhatsApp Fee Reminders heading.

**[40-45](http://localhost:3000/test-guide/session?step=40-45) Fee reminder management shows Check connection**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Open /admin/whatsapp-fee-reminders and locate the Check connection button.
- **Expected.** The Check connection button is visible on the page for this role.
- **Evidence.** Record the visible Check connection button.

**[40-46](http://localhost:3000/test-guide/session?step=40-46) Fee reminder management shows Send test message**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Open /admin/whatsapp-fee-reminders and locate the Send test message button.
- **Expected.** The Send test message button is visible on the page for this role.
- **Evidence.** Record the visible Send test message button.

**[40-47](http://localhost:3000/test-guide/session?step=40-47) Fee reminder management shows Message preview**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Open /admin/whatsapp-fee-reminders and locate the Message preview heading.
- **Expected.** The Message preview heading is visible on the page for this role.
- **Evidence.** Record the visible Message preview heading.

**[40-48](http://localhost:3000/test-guide/session?step=40-48) Fee reminder management shows Delivery history**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Open /admin/whatsapp-fee-reminders and locate the Delivery history heading.
- **Expected.** The Delivery history heading is visible on the page for this role.
- **Evidence.** Record the visible Delivery history heading.

**[40-49](http://localhost:3000/test-guide/session?step=40-49) Fee reminder management shows Refresh history**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Open /admin/whatsapp-fee-reminders and locate the Refresh history button.
- **Expected.** The Refresh history button is visible on the page for this role.
- **Evidence.** Record the visible Refresh history button.

**[40-50](http://localhost:3000/test-guide/session?step=40-50) Fee reminder management shows Search by student or fee**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Open /admin/whatsapp-fee-reminders and locate the Search by student or fee label.
- **Expected.** The Search by student or fee label is visible on the page for this role.
- **Evidence.** Record the visible Search by student or fee label.

**[40-51](http://localhost:3000/test-guide/session?step=40-51) Fee reminder management shows 8:30 a.m. IST**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Open /admin/whatsapp-fee-reminders and locate the 8:30 a.m. IST content.
- **Expected.** The 8:30 a.m. IST content is visible on the page for this role.
- **Evidence.** Record the visible 8:30 a.m. IST text.


### Module 41 — Admin curriculum, publishing and chess library

**[41-1](http://localhost:3000/test-guide/session?step=41-1) Course editor shows title**

- **Role and start.** Admin at `/admin/collections/courses/create`.
- **Action.** Open /admin/collections/courses/create and locate the title editor.
- **Expected.** The title editor is visible on the page for this role.
- **Evidence.** Record the visible title field.

**[41-2](http://localhost:3000/test-guide/session?step=41-2) Course editor shows description**

- **Role and start.** Admin at `/admin/collections/courses/create`.
- **Action.** Open /admin/collections/courses/create and locate the description editor.
- **Expected.** The description editor is visible on the page for this role.
- **Evidence.** Record the visible description field.

**[41-3](http://localhost:3000/test-guide/session?step=41-3) Course editor shows thumbnail**

- **Role and start.** Admin at `/admin/collections/courses/create`.
- **Action.** Open /admin/collections/courses/create and locate the thumbnail editor.
- **Expected.** The thumbnail editor is visible on the page for this role.
- **Evidence.** Record the visible thumbnail field.

**[41-4](http://localhost:3000/test-guide/session?step=41-4) Course editor shows level**

- **Role and start.** Admin at `/admin/collections/courses/create`.
- **Action.** Open /admin/collections/courses/create and locate the level editor.
- **Expected.** The level editor is visible on the page for this role.
- **Evidence.** Record the visible level field.

**[41-5](http://localhost:3000/test-guide/session?step=41-5) Course editor shows is premium**

- **Role and start.** Admin at `/admin/collections/courses/create`.
- **Action.** Open /admin/collections/courses/create and locate the is premium editor.
- **Expected.** The is premium editor is visible on the page for this role.
- **Evidence.** Record the visible is premium field.

**[41-6](http://localhost:3000/test-guide/session?step=41-6) Course editor shows estimated hours**

- **Role and start.** Admin at `/admin/collections/courses/create`.
- **Action.** Open /admin/collections/courses/create and locate the estimated hours editor.
- **Expected.** The estimated hours editor is visible on the page for this role.
- **Evidence.** Record the visible estimated hours field.

**[41-7](http://localhost:3000/test-guide/session?step=41-7) Course editor shows prerequisites**

- **Role and start.** Admin at `/admin/collections/courses/create`.
- **Action.** Open /admin/collections/courses/create and locate the prerequisites editor.
- **Expected.** The prerequisites editor is visible on the page for this role.
- **Evidence.** Record the visible prerequisites field.

**[41-8](http://localhost:3000/test-guide/session?step=41-8) Course editor shows is published**

- **Role and start.** Admin at `/admin/collections/courses/create`.
- **Action.** Open /admin/collections/courses/create and locate the is published editor.
- **Expected.** The is published editor is visible on the page for this role.
- **Evidence.** Record the visible is published field.

**[41-9](http://localhost:3000/test-guide/session?step=41-9) Course editor shows order**

- **Role and start.** Admin at `/admin/collections/courses/create`.
- **Action.** Open /admin/collections/courses/create and locate the order editor.
- **Expected.** The order editor is visible on the page for this role.
- **Evidence.** Record the visible order field.

**[41-10](http://localhost:3000/test-guide/session?step=41-10) Video lesson editor shows title**

- **Role and start.** Admin at `/admin/collections/video-classes/create`.
- **Action.** Open /admin/collections/video-classes/create and locate the title editor.
- **Expected.** The title editor is visible on the page for this role.
- **Evidence.** Record the visible title field.

**[41-11](http://localhost:3000/test-guide/session?step=41-11) Video lesson editor shows coach**

- **Role and start.** Admin at `/admin/collections/video-classes/create`.
- **Action.** Open /admin/collections/video-classes/create and locate the coach editor.
- **Expected.** The coach editor is visible on the page for this role.
- **Evidence.** Record the visible coach field.

**[41-12](http://localhost:3000/test-guide/session?step=41-12) Video lesson editor shows description**

- **Role and start.** Admin at `/admin/collections/video-classes/create`.
- **Action.** Open /admin/collections/video-classes/create and locate the description editor.
- **Expected.** The description editor is visible on the page for this role.
- **Evidence.** Record the visible description field.

**[41-13](http://localhost:3000/test-guide/session?step=41-13) Video lesson editor shows youtube url**

- **Role and start.** Admin at `/admin/collections/video-classes/create`.
- **Action.** Open /admin/collections/video-classes/create and locate the youtube url editor.
- **Expected.** The youtube url editor is visible on the page for this role.
- **Evidence.** Record the visible youtube url field.

**[41-14](http://localhost:3000/test-guide/session?step=41-14) Video lesson editor shows direct video url**

- **Role and start.** Admin at `/admin/collections/video-classes/create`.
- **Action.** Open /admin/collections/video-classes/create and locate the direct video url editor.
- **Expected.** The direct video url editor is visible on the page for this role.
- **Evidence.** Record the visible direct video url field.

**[41-15](http://localhost:3000/test-guide/session?step=41-15) Video lesson editor shows preview youtube url**

- **Role and start.** Admin at `/admin/collections/video-classes/create`.
- **Action.** Open /admin/collections/video-classes/create and locate the preview youtube url editor.
- **Expected.** The preview youtube url editor is visible on the page for this role.
- **Evidence.** Record the visible preview youtube url field.

**[41-16](http://localhost:3000/test-guide/session?step=41-16) Video lesson editor shows is premium**

- **Role and start.** Admin at `/admin/collections/video-classes/create`.
- **Action.** Open /admin/collections/video-classes/create and locate the is premium editor.
- **Expected.** The is premium editor is visible on the page for this role.
- **Evidence.** Record the visible is premium field.

**[41-17](http://localhost:3000/test-guide/session?step=41-17) Video lesson editor shows duration**

- **Role and start.** Admin at `/admin/collections/video-classes/create`.
- **Action.** Open /admin/collections/video-classes/create and locate the duration editor.
- **Expected.** The duration editor is visible on the page for this role.
- **Evidence.** Record the visible duration field.

**[41-18](http://localhost:3000/test-guide/session?step=41-18) Video lesson editor shows difficulty**

- **Role and start.** Admin at `/admin/collections/video-classes/create`.
- **Action.** Open /admin/collections/video-classes/create and locate the difficulty editor.
- **Expected.** The difficulty editor is visible on the page for this role.
- **Evidence.** Record the visible difficulty field.

**[41-19](http://localhost:3000/test-guide/session?step=41-19) Video lesson editor shows category**

- **Role and start.** Admin at `/admin/collections/video-classes/create`.
- **Action.** Open /admin/collections/video-classes/create and locate the category editor.
- **Expected.** The category editor is visible on the page for this role.
- **Evidence.** Record the visible category field.

**[41-20](http://localhost:3000/test-guide/session?step=41-20) Video lesson editor shows thumbnail**

- **Role and start.** Admin at `/admin/collections/video-classes/create`.
- **Action.** Open /admin/collections/video-classes/create and locate the thumbnail editor.
- **Expected.** The thumbnail editor is visible on the page for this role.
- **Evidence.** Record the visible thumbnail field.

**[41-21](http://localhost:3000/test-guide/session?step=41-21) Video lesson editor shows order**

- **Role and start.** Admin at `/admin/collections/video-classes/create`.
- **Action.** Open /admin/collections/video-classes/create and locate the order editor.
- **Expected.** The order editor is visible on the page for this role.
- **Evidence.** Record the visible order field.

**[41-22](http://localhost:3000/test-guide/session?step=41-22) Video lesson editor shows is published**

- **Role and start.** Admin at `/admin/collections/video-classes/create`.
- **Action.** Open /admin/collections/video-classes/create and locate the is published editor.
- **Expected.** The is published editor is visible on the page for this role.
- **Evidence.** Record the visible is published field.

**[41-23](http://localhost:3000/test-guide/session?step=41-23) Quiz publisher shows title**

- **Role and start.** Admin at `/admin/collections/quizzes/create`.
- **Action.** Open /admin/collections/quizzes/create and locate the title editor.
- **Expected.** The title editor is visible on the page for this role.
- **Evidence.** Record the visible title field.

**[41-24](http://localhost:3000/test-guide/session?step=41-24) Quiz publisher shows batch**

- **Role and start.** Admin at `/admin/collections/quizzes/create`.
- **Action.** Open /admin/collections/quizzes/create and locate the batch editor.
- **Expected.** The batch editor is visible on the page for this role.
- **Evidence.** Record the visible batch field.

**[41-25](http://localhost:3000/test-guide/session?step=41-25) Quiz publisher shows published**

- **Role and start.** Admin at `/admin/collections/quizzes/create`.
- **Action.** Open /admin/collections/quizzes/create and locate the published editor.
- **Expected.** The published editor is visible on the page for this role.
- **Evidence.** Record the visible published field.

**[41-26](http://localhost:3000/test-guide/session?step=41-26) Live classroom editor shows title**

- **Role and start.** Admin at `/admin/collections/classrooms/create`.
- **Action.** Open /admin/collections/classrooms/create and locate the title editor.
- **Expected.** The title editor is visible on the page for this role.
- **Evidence.** Record the visible title field.

**[41-27](http://localhost:3000/test-guide/session?step=41-27) Live classroom editor shows batch**

- **Role and start.** Admin at `/admin/collections/classrooms/create`.
- **Action.** Open /admin/collections/classrooms/create and locate the batch editor.
- **Expected.** The batch editor is visible on the page for this role.
- **Evidence.** Record the visible batch field.

**[41-28](http://localhost:3000/test-guide/session?step=41-28) Live classroom editor shows coach**

- **Role and start.** Admin at `/admin/collections/classrooms/create`.
- **Action.** Open /admin/collections/classrooms/create and locate the coach editor.
- **Expected.** The coach editor is visible on the page for this role.
- **Evidence.** Record the visible coach field.

**[41-29](http://localhost:3000/test-guide/session?step=41-29) Live classroom editor shows starts at**

- **Role and start.** Admin at `/admin/collections/classrooms/create`.
- **Action.** Open /admin/collections/classrooms/create and locate the starts at editor.
- **Expected.** The starts at editor is visible on the page for this role.
- **Evidence.** Record the visible starts at field.

**[41-30](http://localhost:3000/test-guide/session?step=41-30) Live classroom editor shows video url**

- **Role and start.** Admin at `/admin/collections/classrooms/create`.
- **Action.** Open /admin/collections/classrooms/create and locate the video url editor.
- **Expected.** The video url editor is visible on the page for this role.
- **Evidence.** Record the visible video url field.

**[41-31](http://localhost:3000/test-guide/session?step=41-31) Live classroom editor shows active**

- **Role and start.** Admin at `/admin/collections/classrooms/create`.
- **Action.** Open /admin/collections/classrooms/create and locate the active editor.
- **Expected.** The active editor is visible on the page for this role.
- **Evidence.** Record the visible active field.

**[41-32](http://localhost:3000/test-guide/session?step=41-32) Live classroom editor shows fen**

- **Role and start.** Admin at `/admin/collections/classrooms/create`.
- **Action.** Open /admin/collections/classrooms/create and locate the fen editor.
- **Expected.** The fen editor is visible on the page for this role.
- **Evidence.** Record the visible fen field.

**[41-33](http://localhost:3000/test-guide/session?step=41-33) Puzzle editor shows title**

- **Role and start.** Admin at `/admin/collections/daily-puzzles/create`.
- **Action.** Open /admin/collections/daily-puzzles/create and locate the title editor.
- **Expected.** The title editor is visible on the page for this role.
- **Evidence.** Record the visible title field.

**[41-34](http://localhost:3000/test-guide/session?step=41-34) Puzzle editor shows puzzle date**

- **Role and start.** Admin at `/admin/collections/daily-puzzles/create`.
- **Action.** Open /admin/collections/daily-puzzles/create and locate the puzzle date editor.
- **Expected.** The puzzle date editor is visible on the page for this role.
- **Evidence.** Record the visible puzzle date field.

**[41-35](http://localhost:3000/test-guide/session?step=41-35) Puzzle editor shows fen**

- **Role and start.** Admin at `/admin/collections/daily-puzzles/create`.
- **Action.** Open /admin/collections/daily-puzzles/create and locate the fen editor.
- **Expected.** The fen editor is visible on the page for this role.
- **Evidence.** Record the visible fen field.

**[41-36](http://localhost:3000/test-guide/session?step=41-36) Puzzle side to move is derived from the position**

- **Role and start.** Admin at `/admin/collections/daily-puzzles/create`.
- **Action.** Open the new puzzle editor and check that the FEN can be entered without a separate side-to-move control.
- **Expected.** The FEN input is visible. The system-managed side-to-move field does not appear in the form.
- **Evidence.** Record the visible FEN input and presence or absence of a separate side-to-move field.

**[41-37](http://localhost:3000/test-guide/session?step=41-37) Puzzle editor shows difficulty**

- **Role and start.** Admin at `/admin/collections/daily-puzzles/create`.
- **Action.** Open /admin/collections/daily-puzzles/create and locate the difficulty editor.
- **Expected.** The difficulty editor is visible on the page for this role.
- **Evidence.** Record the visible difficulty field.

**[41-38](http://localhost:3000/test-guide/session?step=41-38) Puzzle editor shows theme**

- **Role and start.** Admin at `/admin/collections/daily-puzzles/create`.
- **Action.** Open /admin/collections/daily-puzzles/create and locate the theme editor.
- **Expected.** The theme editor is visible on the page for this role.
- **Evidence.** Record the visible theme field.

**[41-39](http://localhost:3000/test-guide/session?step=41-39) Puzzle editor shows rating**

- **Role and start.** Admin at `/admin/collections/daily-puzzles/create`.
- **Action.** Open /admin/collections/daily-puzzles/create and locate the rating editor.
- **Expected.** The rating editor is visible on the page for this role.
- **Evidence.** Record the visible rating field.

**[41-40](http://localhost:3000/test-guide/session?step=41-40) Puzzle editor shows solution pgn**

- **Role and start.** Admin at `/admin/collections/daily-puzzles/create`.
- **Action.** Open /admin/collections/daily-puzzles/create and locate the solution pgn editor.
- **Expected.** The solution pgn editor is visible on the page for this role.
- **Evidence.** Record the visible solution pgn field.

**[41-41](http://localhost:3000/test-guide/session?step=41-41) Puzzle editor shows solution explanation**

- **Role and start.** Admin at `/admin/collections/daily-puzzles/create`.
- **Action.** Open /admin/collections/daily-puzzles/create and locate the solution explanation editor.
- **Expected.** The solution explanation editor is visible on the page for this role.
- **Evidence.** Record the visible solution explanation field.

**[41-42](http://localhost:3000/test-guide/session?step=41-42) Publishing category shows title**

- **Role and start.** Admin at `/admin/collections/categories/create`.
- **Action.** Open /admin/collections/categories/create and locate the title editor.
- **Expected.** The title editor is visible on the page for this role.
- **Evidence.** Record the visible title field.

**[41-43](http://localhost:3000/test-guide/session?step=41-43) Website page editor shows title**

- **Role and start.** Admin at `/admin/collections/pages/create`.
- **Action.** Open /admin/collections/pages/create and locate the title editor.
- **Expected.** The title editor is visible on the page for this role.
- **Evidence.** Record the visible title field.

**[41-44](http://localhost:3000/test-guide/session?step=41-44) Article editor shows title**

- **Role and start.** Admin at `/admin/collections/posts/create`.
- **Action.** Open /admin/collections/posts/create and locate the title editor.
- **Expected.** The title editor is visible on the page for this role.
- **Evidence.** Record the visible title field.

**[41-45](http://localhost:3000/test-guide/session?step=41-45) Media editor shows alt**

- **Role and start.** Admin at `/admin/collections/media/create`.
- **Action.** Open /admin/collections/media/create and locate the alt editor.
- **Expected.** The alt editor is visible on the page for this role.
- **Evidence.** Record the visible alt field.

**[41-46](http://localhost:3000/test-guide/session?step=41-46) Media editor shows caption**

- **Role and start.** Admin at `/admin/collections/media/create`.
- **Action.** Open /admin/collections/media/create and locate the caption editor.
- **Expected.** The caption editor is visible on the page for this role.
- **Evidence.** Record the visible caption field.

**[41-47](http://localhost:3000/test-guide/session?step=41-47) Video library shows Difficulty**

- **Role and start.** Admin at `/admin/collections/video-classes`.
- **Action.** Open /admin/collections/video-classes and locate the Difficulty column.
- **Expected.** The Difficulty column is visible on the page for this role.
- **Evidence.** Record the visible Difficulty column.

**[41-48](http://localhost:3000/test-guide/session?step=41-48) Video library shows Category**

- **Role and start.** Admin at `/admin/collections/video-classes`.
- **Action.** Open /admin/collections/video-classes and locate the Category column.
- **Expected.** The Category column is visible on the page for this role.
- **Evidence.** Record the visible Category column.

**[41-49](http://localhost:3000/test-guide/session?step=41-49) Video library shows Premium Content**

- **Role and start.** Admin at `/admin/collections/video-classes`.
- **Action.** Open /admin/collections/video-classes and locate the Premium Content column.
- **Expected.** The Premium Content column is visible on the page for this role.
- **Evidence.** Record the visible Premium Content column.

**[41-50](http://localhost:3000/test-guide/session?step=41-50) Video library shows Published**

- **Role and start.** Admin at `/admin/collections/video-classes`.
- **Action.** Open /admin/collections/video-classes and locate the Published column.
- **Expected.** The Published column is visible on the page for this role.
- **Evidence.** Record the visible Published column.

**[41-51](http://localhost:3000/test-guide/session?step=41-51) Curriculum catalog shows Title**

- **Role and start.** Admin at `/admin/collections/courses`.
- **Action.** Open /admin/collections/courses and locate the Title column.
- **Expected.** The Title column is visible on the page for this role.
- **Evidence.** Record the visible Title column.

**[41-52](http://localhost:3000/test-guide/session?step=41-52) Curriculum catalog shows Level**

- **Role and start.** Admin at `/admin/collections/courses`.
- **Action.** Open /admin/collections/courses and locate the Level column.
- **Expected.** The Level column is visible on the page for this role.
- **Evidence.** Record the visible Level column.

**[41-53](http://localhost:3000/test-guide/session?step=41-53) Curated game archive shows Title**

- **Role and start.** Admin at `/admin/collections/games`.
- **Action.** Open /admin/collections/games and locate the Title column.
- **Expected.** The Title column is visible on the page for this role.
- **Evidence.** Record the visible Title column.

**[41-54](http://localhost:3000/test-guide/session?step=41-54) Game feedback editor shows student**

- **Role and start.** Admin at `/admin/collections/game-reviews/create`.
- **Action.** Open /admin/collections/game-reviews/create and locate the student editor.
- **Expected.** The student editor is visible on the page for this role.
- **Evidence.** Record the visible student field.

**[41-55](http://localhost:3000/test-guide/session?step=41-55) Game feedback editor shows game**

- **Role and start.** Admin at `/admin/collections/game-reviews/create`.
- **Action.** Open /admin/collections/game-reviews/create and locate the game editor.
- **Expected.** The game editor is visible on the page for this role.
- **Evidence.** Record the visible game field.

**[41-56](http://localhost:3000/test-guide/session?step=41-56) Game feedback editor shows request note**

- **Role and start.** Admin at `/admin/collections/game-reviews/create`.
- **Action.** Open /admin/collections/game-reviews/create and locate the request note editor.
- **Expected.** The request note editor is visible on the page for this role.
- **Evidence.** Record the visible request note field.

**[41-57](http://localhost:3000/test-guide/session?step=41-57) Game feedback editor shows status**

- **Role and start.** Admin at `/admin/collections/game-reviews/create`.
- **Action.** Open /admin/collections/game-reviews/create and locate the status editor.
- **Expected.** The status editor is visible on the page for this role.
- **Evidence.** Record the visible status field.

**[41-58](http://localhost:3000/test-guide/session?step=41-58) Game feedback editor shows assigned coach**

- **Role and start.** Admin at `/admin/collections/game-reviews/create`.
- **Action.** Open /admin/collections/game-reviews/create and locate the assigned coach editor.
- **Expected.** The assigned coach editor is visible on the page for this role.
- **Evidence.** Record the visible assigned coach field.

**[41-59](http://localhost:3000/test-guide/session?step=41-59) Game feedback editor shows coach feedback**

- **Role and start.** Admin at `/admin/collections/game-reviews/create`.
- **Action.** Open /admin/collections/game-reviews/create and locate the coach feedback editor.
- **Expected.** The coach feedback editor is visible on the page for this role.
- **Evidence.** Record the visible coach feedback field.

**[41-60](http://localhost:3000/test-guide/session?step=41-60) Game feedback editor shows annotated pgn**

- **Role and start.** Admin at `/admin/collections/game-reviews/create`.
- **Action.** Open /admin/collections/game-reviews/create and locate the annotated pgn editor.
- **Expected.** The annotated pgn editor is visible on the page for this role.
- **Evidence.** Record the visible annotated pgn field.

**[41-61](http://localhost:3000/test-guide/session?step=41-61) Game feedback editor shows key mistakes**

- **Role and start.** Admin at `/admin/collections/game-reviews/create`.
- **Action.** Open /admin/collections/game-reviews/create and locate the key mistakes editor.
- **Expected.** The key mistakes editor is visible on the page for this role.
- **Evidence.** Record the visible key mistakes field.

**[41-62](http://localhost:3000/test-guide/session?step=41-62) Game feedback editor shows study plan**

- **Role and start.** Admin at `/admin/collections/game-reviews/create`.
- **Action.** Open /admin/collections/game-reviews/create and locate the study plan editor.
- **Expected.** The study plan editor is visible on the page for this role.
- **Evidence.** Record the visible study plan field.


### Module 42 — Admin competition and site settings

**[42-1](http://localhost:3000/test-guide/session?step=42-1) Tournament setup shows name**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the name editor.
- **Expected.** The name editor is visible on the page for this role.
- **Evidence.** Record the visible name field.

**[42-2](http://localhost:3000/test-guide/session?step=42-2) Tournament setup shows category**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the category editor.
- **Expected.** The category editor is visible on the page for this role.
- **Evidence.** Record the visible category field.

**[42-3](http://localhost:3000/test-guide/session?step=42-3) Tournament setup shows type**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the type editor.
- **Expected.** The type editor is visible on the page for this role.
- **Evidence.** Record the visible type field.

**[42-4](http://localhost:3000/test-guide/session?step=42-4) Tournament setup shows format**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the format editor.
- **Expected.** The format editor is visible on the page for this role.
- **Evidence.** Record the visible format field.

**[42-5](http://localhost:3000/test-guide/session?step=42-5) Tournament setup shows start date**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the start date editor.
- **Expected.** The start date editor is visible on the page for this role.
- **Evidence.** Record the visible start date field.

**[42-6](http://localhost:3000/test-guide/session?step=42-6) Tournament setup shows end date**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the end date editor.
- **Expected.** The end date editor is visible on the page for this role.
- **Evidence.** Record the visible end date field.

**[42-7](http://localhost:3000/test-guide/session?step=42-7) Tournament setup shows location**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the location editor.
- **Expected.** The location editor is visible on the page for this role.
- **Evidence.** Record the visible location field.

**[42-8](http://localhost:3000/test-guide/session?step=42-8) Tournament setup shows banner image**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the banner image editor.
- **Expected.** The banner image editor is visible on the page for this role.
- **Evidence.** Record the visible banner image field.

**[42-9](http://localhost:3000/test-guide/session?step=42-9) Tournament setup shows Tournament Description & Standings Summary**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the Tournament Description & Standings Summary content.
- **Expected.** The Tournament Description & Standings Summary content is visible on the page for this role.
- **Evidence.** Record the visible Tournament Description & Standings Summary text.

**[42-10](http://localhost:3000/test-guide/session?step=42-10) Tournament setup shows external link**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the external link editor.
- **Expected.** The external link editor is visible on the page for this role.
- **Evidence.** Record the visible external link field.

**[42-11](http://localhost:3000/test-guide/session?step=42-11) Tournament setup shows is featured**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the is featured editor.
- **Expected.** The is featured editor is visible on the page for this role.
- **Evidence.** Record the visible is featured field.

**[42-12](http://localhost:3000/test-guide/session?step=42-12) Tournament setup shows registration open**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the registration open editor.
- **Expected.** The registration open editor is visible on the page for this role.
- **Evidence.** Record the visible registration open field.

**[42-13](http://localhost:3000/test-guide/session?step=42-13) Tournament setup shows max participants**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the max participants editor.
- **Expected.** The max participants editor is visible on the page for this role.
- **Evidence.** Record the visible max participants field.

**[42-14](http://localhost:3000/test-guide/session?step=42-14) Tournament setup shows entry fee**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the entry fee editor.
- **Expected.** The entry fee editor is visible on the page for this role.
- **Evidence.** Record the visible entry fee field.

**[42-15](http://localhost:3000/test-guide/session?step=42-15) Tournament setup shows prize pool**

- **Role and start.** Admin at `/admin/collections/tournaments/create`.
- **Action.** Open /admin/collections/tournaments/create and locate the prize pool editor.
- **Expected.** The prize pool editor is visible on the page for this role.
- **Evidence.** Record the visible prize pool field.

**[42-16](http://localhost:3000/test-guide/session?step=42-16) Exhibition archive shows Simuls**

- **Role and start.** Admin at `/admin/collections/simuls`.
- **Action.** Open /admin/collections/simuls and locate the Simuls heading.
- **Expected.** The Simuls heading is visible on the page for this role.
- **Evidence.** Record the visible Simuls heading.

**[42-17](http://localhost:3000/test-guide/session?step=42-17) Exhibition archive shows Columns**

- **Role and start.** Admin at `/admin/collections/simuls`.
- **Action.** Open /admin/collections/simuls and locate the Columns button.
- **Expected.** The Columns button is visible on the page for this role.
- **Evidence.** Record the visible Columns button.

**[42-18](http://localhost:3000/test-guide/session?step=42-18) Exhibition archive shows Filters**

- **Role and start.** Admin at `/admin/collections/simuls`.
- **Action.** Open /admin/collections/simuls and locate the Filters button.
- **Expected.** The Filters button is visible on the page for this role.
- **Evidence.** Record the visible Filters button.

**[42-19](http://localhost:3000/test-guide/session?step=42-19) Exhibition archive shows Search by Title**

- **Role and start.** Admin at `/admin/collections/simuls`.
- **Action.** Open /admin/collections/simuls and locate the Search by Title placeholder.
- **Expected.** The Search by Title placeholder is visible on the page for this role.
- **Evidence.** Record the visible Search by Title placeholder.

**[42-20](http://localhost:3000/test-guide/session?step=42-20) Learner progress record shows user**

- **Role and start.** Admin at `/admin/collections/progress/create`.
- **Action.** Open /admin/collections/progress/create and locate the user editor.
- **Expected.** The user editor is visible on the page for this role.
- **Evidence.** Record the visible user field.

**[42-21](http://localhost:3000/test-guide/session?step=42-21) Learner progress record shows video class**

- **Role and start.** Admin at `/admin/collections/progress/create`.
- **Action.** Open /admin/collections/progress/create and locate the video class editor.
- **Expected.** The video class editor is visible on the page for this role.
- **Evidence.** Record the visible video class field.

**[42-22](http://localhost:3000/test-guide/session?step=42-22) Learner progress record shows course**

- **Role and start.** Admin at `/admin/collections/progress/create`.
- **Action.** Open /admin/collections/progress/create and locate the course editor.
- **Expected.** The course editor is visible on the page for this role.
- **Evidence.** Record the visible course field.

**[42-23](http://localhost:3000/test-guide/session?step=42-23) Learner progress record shows watch percent**

- **Role and start.** Admin at `/admin/collections/progress/create`.
- **Action.** Open /admin/collections/progress/create and locate the watch percent editor.
- **Expected.** The watch percent editor is visible on the page for this role.
- **Evidence.** Record the visible watch percent field.

**[42-24](http://localhost:3000/test-guide/session?step=42-24) Learner progress record shows completed at**

- **Role and start.** Admin at `/admin/collections/progress/create`.
- **Action.** Open /admin/collections/progress/create and locate the completed at editor.
- **Expected.** The completed at editor is visible on the page for this role.
- **Evidence.** Record the visible completed at field.

**[42-25](http://localhost:3000/test-guide/session?step=42-25) Learner progress record shows notes**

- **Role and start.** Admin at `/admin/collections/progress/create`.
- **Action.** Open /admin/collections/progress/create and locate the notes editor.
- **Expected.** The notes editor is visible on the page for this role.
- **Evidence.** Record the visible notes field.

**[42-26](http://localhost:3000/test-guide/session?step=42-26) Notification record shows user**

- **Role and start.** Admin at `/admin/collections/notifications/create`.
- **Action.** Open /admin/collections/notifications/create and locate the user editor.
- **Expected.** The user editor is visible on the page for this role.
- **Evidence.** Record the visible user field.

**[42-27](http://localhost:3000/test-guide/session?step=42-27) Notification record shows type**

- **Role and start.** Admin at `/admin/collections/notifications/create`.
- **Action.** Open /admin/collections/notifications/create and locate the type editor.
- **Expected.** The type editor is visible on the page for this role.
- **Evidence.** Record the visible type field.

**[42-28](http://localhost:3000/test-guide/session?step=42-28) Notification record shows message**

- **Role and start.** Admin at `/admin/collections/notifications/create`.
- **Action.** Open /admin/collections/notifications/create and locate the message editor.
- **Expected.** The message editor is visible on the page for this role.
- **Evidence.** Record the visible message field.

**[42-29](http://localhost:3000/test-guide/session?step=42-29) Notification record shows link**

- **Role and start.** Admin at `/admin/collections/notifications/create`.
- **Action.** Open /admin/collections/notifications/create and locate the link editor.
- **Expected.** The link editor is visible on the page for this role.
- **Evidence.** Record the visible link field.

**[42-30](http://localhost:3000/test-guide/session?step=42-30) Notification record shows is read**

- **Role and start.** Admin at `/admin/collections/notifications/create`.
- **Action.** Open /admin/collections/notifications/create and locate the is read editor.
- **Expected.** The is read editor is visible on the page for this role.
- **Evidence.** Record the visible is read field.

**[42-31](http://localhost:3000/test-guide/session?step=42-31) Achievement record shows title**

- **Role and start.** Admin at `/admin/collections/achievements/create`.
- **Action.** Open /admin/collections/achievements/create and locate the title editor.
- **Expected.** The title editor is visible on the page for this role.
- **Evidence.** Record the visible title field.

**[42-32](http://localhost:3000/test-guide/session?step=42-32) Achievement record shows student name**

- **Role and start.** Admin at `/admin/collections/achievements/create`.
- **Action.** Open /admin/collections/achievements/create and locate the student name editor.
- **Expected.** The student name editor is visible on the page for this role.
- **Evidence.** Record the visible student name field.

**[42-33](http://localhost:3000/test-guide/session?step=42-33) Achievement record shows description**

- **Role and start.** Admin at `/admin/collections/achievements/create`.
- **Action.** Open /admin/collections/achievements/create and locate the description editor.
- **Expected.** The description editor is visible on the page for this role.
- **Evidence.** Record the visible description field.

**[42-34](http://localhost:3000/test-guide/session?step=42-34) Achievement record shows image**

- **Role and start.** Admin at `/admin/collections/achievements/create`.
- **Action.** Open /admin/collections/achievements/create and locate the image editor.
- **Expected.** The image editor is visible on the page for this role.
- **Evidence.** Record the visible image field.

**[42-35](http://localhost:3000/test-guide/session?step=42-35) Branding settings shows display name**

- **Role and start.** Admin at `/admin/globals/academy-branding`.
- **Action.** Open /admin/globals/academy-branding and locate the display name editor.
- **Expected.** The display name editor is visible on the page for this role.
- **Evidence.** Record the visible display name field.

**[42-36](http://localhost:3000/test-guide/session?step=42-36) Branding settings shows logo**

- **Role and start.** Admin at `/admin/globals/academy-branding`.
- **Action.** Open /admin/globals/academy-branding and locate the logo editor.
- **Expected.** The logo editor is visible on the page for this role.
- **Evidence.** Record the visible logo field.

**[42-37](http://localhost:3000/test-guide/session?step=42-37) Branding settings shows canonical host**

- **Role and start.** Admin at `/admin/globals/academy-branding`.
- **Action.** Open /admin/globals/academy-branding and locate the canonical host editor.
- **Expected.** The canonical host editor is visible on the page for this role.
- **Evidence.** Record the visible canonical host field.

**[42-38](http://localhost:3000/test-guide/session?step=42-38) Branding settings shows dark accent**

- **Role and start.** Admin at `/admin/globals/academy-branding`.
- **Action.** Open /admin/globals/academy-branding and locate the dark accent editor.
- **Expected.** The dark accent editor is visible on the page for this role.
- **Evidence.** Record the visible dark accent field.

**[42-39](http://localhost:3000/test-guide/session?step=42-39) Branding settings shows light accent**

- **Role and start.** Admin at `/admin/globals/academy-branding`.
- **Action.** Open /admin/globals/academy-branding and locate the light accent editor.
- **Expected.** The light accent editor is visible on the page for this role.
- **Evidence.** Record the visible light accent field.

**[42-40](http://localhost:3000/test-guide/session?step=42-40) AI settings shows enabled**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** Open /admin/globals/ai-settings and locate the enabled editor.
- **Expected.** The enabled editor is visible on the page for this role.
- **Evidence.** Record the visible enabled field.

**[42-41](http://localhost:3000/test-guide/session?step=42-41) AI settings shows provider**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** Open /admin/globals/ai-settings and locate the provider editor.
- **Expected.** The provider editor is visible on the page for this role.
- **Evidence.** Record the visible provider field.

**[42-42](http://localhost:3000/test-guide/session?step=42-42) AI settings shows model**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** Open /admin/globals/ai-settings and locate the model editor.
- **Expected.** The model editor is visible on the page for this role.
- **Evidence.** Record the visible model field.

**[42-43](http://localhost:3000/test-guide/session?step=42-43) AI settings shows coach persona**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** Open /admin/globals/ai-settings and locate the coach persona editor.
- **Expected.** The coach persona editor is visible on the page for this role.
- **Evidence.** Record the visible coach persona field.

**[42-44](http://localhost:3000/test-guide/session?step=42-44) Payment configuration shows Fee Structure & Model**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** Open /admin/globals/payment-settings and locate the Fee Structure & Model content.
- **Expected.** The Fee Structure & Model content is visible on the page for this role.
- **Evidence.** Record the visible Fee Structure & Model text.

**[42-45](http://localhost:3000/test-guide/session?step=42-45) Payment configuration shows Bank & WhatsApp Transfer**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** Open /admin/globals/payment-settings and locate the Bank & WhatsApp Transfer content.
- **Expected.** The Bank & WhatsApp Transfer content is visible on the page for this role.
- **Evidence.** Record the visible Bank & WhatsApp Transfer text.

**[42-46](http://localhost:3000/test-guide/session?step=42-46) Payment configuration shows Checkout**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** Open /admin/globals/payment-settings and locate the Checkout content.
- **Expected.** The Checkout content is visible on the page for this role.
- **Evidence.** Record the visible Checkout text.

**[42-47](http://localhost:3000/test-guide/session?step=42-47) Payment configuration shows Save**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** Open /admin/globals/payment-settings and locate the Save button.
- **Expected.** The Save button is visible on the page for this role.
- **Evidence.** Record the visible Save button.

**[42-48](http://localhost:3000/test-guide/session?step=42-48) Public header navigation editor shows Header**

- **Role and start.** Admin at `/admin/globals/header`.
- **Action.** Open /admin/globals/header and locate the Header heading.
- **Expected.** The Header heading is visible on the page for this role.
- **Evidence.** Record the visible Header heading.

**[42-49](http://localhost:3000/test-guide/session?step=42-49) Public header navigation editor shows Nav Items**

- **Role and start.** Admin at `/admin/globals/header`.
- **Action.** Open /admin/globals/header and locate the Nav Items content.
- **Expected.** The Nav Items content is visible on the page for this role.
- **Evidence.** Record the visible Nav Items text.

**[42-50](http://localhost:3000/test-guide/session?step=42-50) Public footer navigation editor shows Footer**

- **Role and start.** Admin at `/admin/globals/footer`.
- **Action.** Open /admin/globals/footer and locate the Footer heading.
- **Expected.** The Footer heading is visible on the page for this role.
- **Evidence.** Record the visible Footer heading.

**[42-51](http://localhost:3000/test-guide/session?step=42-51) Public footer navigation editor shows Link Sections**

- **Role and start.** Admin at `/admin/globals/footer`.
- **Action.** Open /admin/globals/footer and locate the Link Sections content.
- **Expected.** The Link Sections content is visible on the page for this role.
- **Evidence.** Record the visible Link Sections text.


### Module 43 — Admin navigation and management handoffs

**[43-1](http://localhost:3000/test-guide/session?step=43-1) Admin Dashboard opens Branch Schedules**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Branch Schedules link in another tab and check the destination.
- **Expected.** The link opens /admin/branch-schedules on this site.
- **Evidence.** Record the link label and browser destination.

**[43-2](http://localhost:3000/test-guide/session?step=43-2) Admin Dashboard opens Tournament Pairings**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Tournament Pairings link in another tab and check the destination.
- **Expected.** The link opens /admin/tournament-pairings on this site.
- **Evidence.** Record the link label and browser destination.

**[43-3](http://localhost:3000/test-guide/session?step=43-3) Admin Dashboard opens Simultaneous Exhibitions**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Simultaneous Exhibitions link in another tab and check the destination.
- **Expected.** The link opens /admin/exhibitions on this site.
- **Evidence.** Record the link label and browser destination.

**[43-4](http://localhost:3000/test-guide/session?step=43-4) Admin Dashboard opens Admin AI Tools**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Admin AI Tools link in another tab and check the destination.
- **Expected.** The link opens /admin/ai-tools on this site.
- **Evidence.** Record the link label and browser destination.

**[43-5](http://localhost:3000/test-guide/session?step=43-5) Admin Dashboard opens WhatsApp Fee Reminders**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the WhatsApp Fee Reminders link in another tab and check the destination.
- **Expected.** The link opens /admin/whatsapp-fee-reminders on this site.
- **Evidence.** Record the link label and browser destination.

**[43-6](http://localhost:3000/test-guide/session?step=43-6) Admin Dashboard opens Academy Branding**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Academy Branding link in another tab and check the destination.
- **Expected.** The link opens /admin/globals/academy-branding on this site.
- **Evidence.** Record the link label and browser destination.

**[43-7](http://localhost:3000/test-guide/session?step=43-7) Admin Dashboard opens Payment Settings**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Payment Settings link in another tab and check the destination.
- **Expected.** The link opens /admin/globals/payment-settings on this site.
- **Evidence.** Record the link label and browser destination.

**[43-8](http://localhost:3000/test-guide/session?step=43-8) Admin Dashboard opens Users**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Users link in another tab and check the destination.
- **Expected.** The link opens /admin/collections/users on this site.
- **Evidence.** Record the link label and browser destination.

**[43-9](http://localhost:3000/test-guide/session?step=43-9) Admin Dashboard opens Academy Fees**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Academy Fees link in another tab and check the destination.
- **Expected.** The link opens /admin/collections/academy-fees on this site.
- **Evidence.** Record the link label and browser destination.

**[43-10](http://localhost:3000/test-guide/session?step=43-10) Admin Dashboard opens Audit Logs**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Audit Logs link in another tab and check the destination.
- **Expected.** The link opens /admin/collections/audit-logs on this site.
- **Evidence.** Record the link label and browser destination.

**[43-11](http://localhost:3000/test-guide/session?step=43-11) Admin management shortcuts shows Admin Dashboard**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin and locate the Admin Dashboard heading.
- **Expected.** The Admin Dashboard heading is visible on the page for this role.
- **Evidence.** Record the visible Admin Dashboard heading.

**[43-12](http://localhost:3000/test-guide/session?step=43-12) Admin management shortcuts shows Academy & Students**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin and locate the Academy & Students heading.
- **Expected.** The Academy & Students heading is visible on the page for this role.
- **Evidence.** Record the visible Academy & Students heading.

**[43-13](http://localhost:3000/test-guide/session?step=43-13) Admin management shortcuts shows Chess & Learning**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin and locate the Chess & Learning heading.
- **Expected.** The Chess & Learning heading is visible on the page for this role.
- **Evidence.** Record the visible Chess & Learning heading.

**[43-14](http://localhost:3000/test-guide/session?step=43-14) Admin management shortcuts shows Content & Media**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin and locate the Content & Media heading.
- **Expected.** The Content & Media heading is visible on the page for this role.
- **Evidence.** Record the visible Content & Media heading.

**[43-15](http://localhost:3000/test-guide/session?step=43-15) Admin management shortcuts shows Communications & Logs**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin and locate the Communications & Logs heading.
- **Expected.** The Communications & Logs heading is visible on the page for this role.
- **Evidence.** Record the visible Communications & Logs heading.

**[43-16](http://localhost:3000/test-guide/session?step=43-16) Admin management shortcuts shows Academy Admin**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin and locate the Academy Admin heading.
- **Expected.** The Academy Admin heading is visible on the page for this role.
- **Evidence.** Record the visible Academy Admin heading.

**[43-17](http://localhost:3000/test-guide/session?step=43-17) Academy-wide schedule editor shows Manage branch schedules**

- **Role and start.** Admin at `/admin/branch-schedules`.
- **Action.** Open /admin/branch-schedules and locate the Manage branch schedules heading.
- **Expected.** The Manage branch schedules heading is visible on the page for this role.
- **Evidence.** Record the visible Manage branch schedules heading.

**[43-18](http://localhost:3000/test-guide/session?step=43-18) Academy-wide schedule editor shows Online Academy**

- **Role and start.** Admin at `/admin/branch-schedules`.
- **Action.** Open /admin/branch-schedules and locate the Online Academy heading.
- **Expected.** The Online Academy heading is visible on the page for this role.
- **Evidence.** Record the visible Online Academy heading.

**[43-19](http://localhost:3000/test-guide/session?step=43-19) Academy-wide schedule editor shows Westside Chess Studio**

- **Role and start.** Admin at `/admin/branch-schedules`.
- **Action.** Open /admin/branch-schedules and locate the Westside Chess Studio heading.
- **Expected.** The Westside Chess Studio heading is visible on the page for this role.
- **Evidence.** Record the visible Westside Chess Studio heading.

**[43-20](http://localhost:3000/test-guide/session?step=43-20) Academy-wide schedule editor shows Riverside Chess Centre**

- **Role and start.** Admin at `/admin/branch-schedules`.
- **Action.** Open /admin/branch-schedules and locate the Riverside Chess Centre heading.
- **Expected.** The Riverside Chess Centre heading is visible on the page for this role.
- **Evidence.** Record the visible Riverside Chess Centre heading.

**[43-21](http://localhost:3000/test-guide/session?step=43-21) Academy-wide schedule editor shows Start (IST)**

- **Role and start.** Admin at `/admin/branch-schedules`.
- **Action.** Open /admin/branch-schedules and locate the Start (IST) label.
- **Expected.** The Start (IST) label is visible on the page for this role.
- **Evidence.** Record the visible Start (IST) label.

**[43-22](http://localhost:3000/test-guide/session?step=43-22) Academy-wide schedule editor shows End (IST)**

- **Role and start.** Admin at `/admin/branch-schedules`.
- **Action.** Open /admin/branch-schedules and locate the End (IST) label.
- **Expected.** The End (IST) label is visible on the page for this role.
- **Evidence.** Record the visible End (IST) label.

**[43-23](http://localhost:3000/test-guide/session?step=43-23) Academy-wide schedule editor shows Save schedule**

- **Role and start.** Admin at `/admin/branch-schedules`.
- **Action.** Open /admin/branch-schedules and locate the Save schedule button.
- **Expected.** The Save schedule button is visible on the page for this role.
- **Evidence.** Record the visible Save schedule button.

**[43-24](http://localhost:3000/test-guide/session?step=43-24) Tournament director workspace shows Tournament pairings**

- **Role and start.** Admin at `/admin/tournament-pairings`.
- **Action.** Open /admin/tournament-pairings and locate the Tournament pairings heading.
- **Expected.** The Tournament pairings heading is visible on the page for this role.
- **Evidence.** Record the visible Tournament pairings heading.

**[43-25](http://localhost:3000/test-guide/session?step=43-25) Academy exhibition hosting shows Simultaneous exhibitions**

- **Role and start.** Admin at `/admin/exhibitions`.
- **Action.** Open /admin/exhibitions and locate the Simultaneous exhibitions heading.
- **Expected.** The Simultaneous exhibitions heading is visible on the page for this role.
- **Evidence.** Record the visible Simultaneous exhibitions heading.

**[43-26](http://localhost:3000/test-guide/session?step=43-26) Academy exhibition hosting shows Host an exhibition**

- **Role and start.** Admin at `/admin/exhibitions`.
- **Action.** Open /admin/exhibitions and locate the Host an exhibition heading.
- **Expected.** The Host an exhibition heading is visible on the page for this role.
- **Evidence.** Record the visible Host an exhibition heading.

**[43-27](http://localhost:3000/test-guide/session?step=43-27) Academy exhibition hosting shows Your exhibitions**

- **Role and start.** Admin at `/admin/exhibitions`.
- **Action.** Open /admin/exhibitions and locate the Your exhibitions heading.
- **Expected.** The Your exhibitions heading is visible on the page for this role.
- **Evidence.** Record the visible Your exhibitions heading.

**[43-28](http://localhost:3000/test-guide/session?step=43-28) Academy exhibition hosting shows Exhibition name**

- **Role and start.** Admin at `/admin/exhibitions`.
- **Action.** Open /admin/exhibitions and locate the Exhibition name label.
- **Expected.** The Exhibition name label is visible on the page for this role.
- **Evidence.** Record the visible Exhibition name label.

**[43-29](http://localhost:3000/test-guide/session?step=43-29) Academy exhibition hosting shows Number of boards**

- **Role and start.** Admin at `/admin/exhibitions`.
- **Action.** Open /admin/exhibitions and locate the Number of boards label.
- **Expected.** The Number of boards label is visible on the page for this role.
- **Evidence.** Record the visible Number of boards label.

**[43-30](http://localhost:3000/test-guide/session?step=43-30) Academy exhibition hosting shows Time per player**

- **Role and start.** Admin at `/admin/exhibitions`.
- **Action.** Open /admin/exhibitions and locate the Time per player label.
- **Expected.** The Time per player label is visible on the page for this role.
- **Evidence.** Record the visible Time per player label.

**[43-31](http://localhost:3000/test-guide/session?step=43-31) Academy exhibition hosting shows Create exhibition**

- **Role and start.** Admin at `/admin/exhibitions`.
- **Action.** Open /admin/exhibitions and locate the Create exhibition button.
- **Expected.** The Create exhibition button is visible on the page for this role.
- **Evidence.** Record the visible Create exhibition button.

**[43-32](http://localhost:3000/test-guide/session?step=43-32) Admin AI workspace shows Admin AI Tools**

- **Role and start.** Admin at `/admin/ai-tools`.
- **Action.** Open /admin/ai-tools and locate the Admin AI Tools heading.
- **Expected.** The Admin AI Tools heading is visible on the page for this role.
- **Evidence.** Record the visible Admin AI Tools heading.

**[43-33](http://localhost:3000/test-guide/session?step=43-33) Admin AI workspace shows Load Sample**

- **Role and start.** Admin at `/admin/ai-tools`.
- **Action.** Open /admin/ai-tools and locate the Load Sample button.
- **Expected.** The Load Sample button is visible on the page for this role.
- **Evidence.** Record the visible Load Sample button.

**[43-34](http://localhost:3000/test-guide/session?step=43-34) Admin AI workspace shows Course Curriculum Planner**

- **Role and start.** Admin at `/admin/ai-tools`.
- **Action.** Open /admin/ai-tools and locate the Course Curriculum Planner button.
- **Expected.** The Course Curriculum Planner button is visible on the page for this role.
- **Evidence.** Record the visible Course Curriculum Planner button.

**[43-35](http://localhost:3000/test-guide/session?step=43-35) Admin AI workspace shows Student Evaluation & Report**

- **Role and start.** Admin at `/admin/ai-tools`.
- **Action.** Open /admin/ai-tools and locate the Student Evaluation & Report button.
- **Expected.** The Student Evaluation & Report button is visible on the page for this role.
- **Evidence.** Record the visible Student Evaluation & Report button.

**[43-36](http://localhost:3000/test-guide/session?step=43-36) Admin AI workspace shows PGN Annotator & Auditor**

- **Role and start.** Admin at `/admin/ai-tools`.
- **Action.** Open /admin/ai-tools and locate the PGN Annotator & Auditor button.
- **Expected.** The PGN Annotator & Auditor button is visible on the page for this role.
- **Evidence.** Record the visible PGN Annotator & Auditor button.

**[43-37](http://localhost:3000/test-guide/session?step=43-37) Admin AI workspace shows Tournament Broadcast Drafter**

- **Role and start.** Admin at `/admin/ai-tools`.
- **Action.** Open /admin/ai-tools and locate the Tournament Broadcast Drafter button.
- **Expected.** The Tournament Broadcast Drafter button is visible on the page for this role.
- **Evidence.** Record the visible Tournament Broadcast Drafter button.

**[43-38](http://localhost:3000/test-guide/session?step=43-38) Admin AI workspace shows Target Level**

- **Role and start.** Admin at `/admin/ai-tools`.
- **Action.** Open /admin/ai-tools and locate the Target Level label.
- **Expected.** The Target Level label is visible on the page for this role.
- **Evidence.** Record the visible Target Level label.

**[43-39](http://localhost:3000/test-guide/session?step=43-39) Admin AI workspace shows Core Chess Topic**

- **Role and start.** Admin at `/admin/ai-tools`.
- **Action.** Open /admin/ai-tools and locate the Core Chess Topic label.
- **Expected.** The Core Chess Topic label is visible on the page for this role.
- **Evidence.** Record the visible Core Chess Topic label.

**[43-40](http://localhost:3000/test-guide/session?step=43-40) Admin AI workspace shows Duration (Weeks)**

- **Role and start.** Admin at `/admin/ai-tools`.
- **Action.** Open /admin/ai-tools and locate the Duration (Weeks) label.
- **Expected.** The Duration (Weeks) label is visible on the page for this role.
- **Evidence.** Record the visible Duration (Weeks) label.

**[43-41](http://localhost:3000/test-guide/session?step=43-41) Admin AI workspace shows Pedagogical Focus**

- **Role and start.** Admin at `/admin/ai-tools`.
- **Action.** Open /admin/ai-tools and locate the Pedagogical Focus label.
- **Expected.** The Pedagogical Focus label is visible on the page for this role.
- **Evidence.** Record the visible Pedagogical Focus label.

**[43-42](http://localhost:3000/test-guide/session?step=43-42) Admin AI workspace shows Generate Structured Course**

- **Role and start.** Admin at `/admin/ai-tools`.
- **Action.** Open /admin/ai-tools and locate the Generate Structured Course button.
- **Expected.** The Generate Structured Course button is visible on the page for this role.
- **Evidence.** Record the visible Generate Structured Course button.


### Module 44 — Public policies, private-route handoffs and responsive checks

**[44-1](http://localhost:3000/test-guide/session?step=44-1) Privacy policy disclosures shows Privacy Policy**

- **Role and start.** Guest at `/privacy`.
- **Action.** Open /privacy and locate the Privacy Policy heading.
- **Expected.** The Privacy Policy heading is visible on the page for this role.
- **Evidence.** Record the visible Privacy Policy heading.

**[44-2](http://localhost:3000/test-guide/session?step=44-2) Privacy policy disclosures shows Information We Collect**

- **Role and start.** Guest at `/privacy`.
- **Action.** Open /privacy and locate the Information We Collect heading.
- **Expected.** The Information We Collect heading is visible on the page for this role.
- **Evidence.** Record the visible Information We Collect heading.

**[44-3](http://localhost:3000/test-guide/session?step=44-3) Privacy policy disclosures shows Payment Processing Security**

- **Role and start.** Guest at `/privacy`.
- **Action.** Open /privacy and locate the Payment Processing Security heading.
- **Expected.** The Payment Processing Security heading is visible on the page for this role.
- **Evidence.** Record the visible Payment Processing Security heading.

**[44-4](http://localhost:3000/test-guide/session?step=44-4) Privacy policy disclosures shows Cookies and Local Storage**

- **Role and start.** Guest at `/privacy`.
- **Action.** Open /privacy and locate the Cookies and Local Storage heading.
- **Expected.** The Cookies and Local Storage heading is visible on the page for this role.
- **Evidence.** Record the visible Cookies and Local Storage heading.

**[44-5](http://localhost:3000/test-guide/session?step=44-5) Privacy policy disclosures shows Data Retention & Student Rights**

- **Role and start.** Guest at `/privacy`.
- **Action.** Open /privacy and locate the Data Retention & Student Rights heading.
- **Expected.** The Data Retention & Student Rights heading is visible on the page for this role.
- **Evidence.** Record the visible Data Retention & Student Rights heading.

**[44-6](http://localhost:3000/test-guide/session?step=44-6) Privacy policy disclosures shows Back to Home**

- **Role and start.** Guest at `/privacy`.
- **Action.** Open /privacy and locate the Back to Home link.
- **Expected.** The Back to Home link is visible on the page for this role.
- **Evidence.** Record the visible Back to Home link.

**[44-7](http://localhost:3000/test-guide/session?step=44-7) Academy terms shows Terms of Service**

- **Role and start.** Guest at `/terms`.
- **Action.** Open /terms and locate the Terms of Service heading.
- **Expected.** The Terms of Service heading is visible on the page for this role.
- **Evidence.** Record the visible Terms of Service heading.

**[44-8](http://localhost:3000/test-guide/session?step=44-8) Academy terms shows Eligibility and Minor Registration**

- **Role and start.** Guest at `/terms`.
- **Action.** Open /terms and locate the Eligibility and Minor Registration heading.
- **Expected.** The Eligibility and Minor Registration heading is visible on the page for this role.
- **Evidence.** Record the visible Eligibility and Minor Registration heading.

**[44-9](http://localhost:3000/test-guide/session?step=44-9) Academy terms shows Subscription Plans, Billing & Payment Options**

- **Role and start.** Guest at `/terms`.
- **Action.** Open /terms and locate the Subscription Plans, Billing & Payment Options heading.
- **Expected.** The Subscription Plans, Billing & Payment Options heading is visible on the page for this role.
- **Evidence.** Record the visible Subscription Plans, Billing & Payment Options heading.

**[44-10](http://localhost:3000/test-guide/session?step=44-10) Academy terms shows Fair Play & Anti-Cheating Regulations**

- **Role and start.** Guest at `/terms`.
- **Action.** Open /terms and locate the Fair Play & Anti-Cheating Regulations heading.
- **Expected.** The Fair Play & Anti-Cheating Regulations heading is visible on the page for this role.
- **Evidence.** Record the visible Fair Play & Anti-Cheating Regulations heading.

**[44-11](http://localhost:3000/test-guide/session?step=44-11) Refund terms shows Refund & Cancellation Policy**

- **Role and start.** Guest at `/refund-policy`.
- **Action.** Open /refund-policy and locate the Refund & Cancellation Policy heading.
- **Expected.** The Refund & Cancellation Policy heading is visible on the page for this role.
- **Evidence.** Record the visible Refund & Cancellation Policy heading.

**[44-12](http://localhost:3000/test-guide/session?step=44-12) Refund terms shows Coaching Sessions Rescheduling & Cancellations**

- **Role and start.** Guest at `/refund-policy`.
- **Action.** Open /refund-policy and locate the Coaching Sessions Rescheduling & Cancellations heading.
- **Expected.** The Coaching Sessions Rescheduling & Cancellations heading is visible on the page for this role.
- **Evidence.** Record the visible Coaching Sessions Rescheduling & Cancellations heading.

**[44-13](http://localhost:3000/test-guide/session?step=44-13) Refund terms shows Processing of Approved Refunds**

- **Role and start.** Guest at `/refund-policy`.
- **Action.** Open /refund-policy and locate the Processing of Approved Refunds heading.
- **Expected.** The Processing of Approved Refunds heading is visible on the page for this role.
- **Evidence.** Record the visible Processing of Approved Refunds heading.

**[44-14](http://localhost:3000/test-guide/session?step=44-14) Refund terms shows Support Inquiries**

- **Role and start.** Guest at `/refund-policy`.
- **Action.** Open /refund-policy and locate the Support Inquiries heading.
- **Expected.** The Support Inquiries heading is visible on the page for this role.
- **Evidence.** Record the visible Support Inquiries heading.

**[44-15](http://localhost:3000/test-guide/session?step=44-15) Public achievement showcase shows Student Achievements**

- **Role and start.** Guest at `/achievements`.
- **Action.** Open /achievements and locate the Student Achievements heading.
- **Expected.** The Student Achievements heading is visible on the page for this role.
- **Evidence.** Record the visible Student Achievements heading.

**[44-16](http://localhost:3000/test-guide/session?step=44-16) Public achievement showcase shows Jananisree Lokeshkumar**

- **Role and start.** Guest at `/achievements`.
- **Action.** Open /achievements and locate the Jananisree Lokeshkumar content.
- **Expected.** The Jananisree Lokeshkumar content is visible on the page for this role.
- **Evidence.** Record the visible Jananisree Lokeshkumar text.

**[44-17](http://localhost:3000/test-guide/session?step=44-17) Public achievement showcase shows Under-7 state and national player**

- **Role and start.** Guest at `/achievements`.
- **Action.** Open /achievements and locate the Under-7 state and national player content.
- **Expected.** The Under-7 state and national player content is visible on the page for this role.
- **Evidence.** Record the visible Under-7 state and national player text.

**[44-18](http://localhost:3000/test-guide/session?step=44-18) Public achievement showcase shows Our players in Canada**

- **Role and start.** Guest at `/achievements`.
- **Action.** Open /achievements and locate the Our players in Canada content.
- **Expected.** The Our players in Canada content is visible on the page for this role.
- **Evidence.** Record the visible Our players in Canada text.

**[44-19](http://localhost:3000/test-guide/session?step=44-19) guest cannot open /dashboard/quizzes directly**

- **Role and start.** Guest at `/dashboard/quizzes`.
- **Action.** Open /dashboard/quizzes as guest. Check the redirect without switching accounts.
- **Expected.** The browser lands on /login and private content stays out of view.
- **Evidence.** Record the final route in this role’s Chromium context.

**[44-20](http://localhost:3000/test-guide/session?step=44-20) guest cannot open /dashboard/fees directly**

- **Role and start.** Guest at `/dashboard/fees`.
- **Action.** Open /dashboard/fees as guest. Check the redirect without switching accounts.
- **Expected.** The browser lands on /login and private content stays out of view.
- **Evidence.** Record the final route in this role’s Chromium context.

**[44-21](http://localhost:3000/test-guide/session?step=44-21) coach cannot open /dashboard/book-session directly**

- **Role and start.** Coach at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session as coach. Check the redirect without switching accounts.
- **Expected.** The browser lands on /coach and private content stays out of view.
- **Evidence.** Record the final route in this role’s Chromium context.

**[44-22](http://localhost:3000/test-guide/session?step=44-22) admin cannot open /dashboard/attendance directly**

- **Role and start.** Admin at `/dashboard/attendance`.
- **Action.** Open /dashboard/attendance as admin. Check the redirect without switching accounts.
- **Expected.** The browser lands on /management and private content stays out of view.
- **Evidence.** Record the final route in this role’s Chromium context.

**[44-23](http://localhost:3000/test-guide/session?step=44-23) guest cannot open /coach/schedule directly**

- **Role and start.** Guest at `/coach/schedule`.
- **Action.** Open /coach/schedule as guest. Check the redirect without switching accounts.
- **Expected.** The browser lands on /coach/sign-in and private content stays out of view.
- **Evidence.** Record the final route in this role’s Chromium context.

**[44-24](http://localhost:3000/test-guide/session?step=44-24) student cannot open /coach/ai-tools directly**

- **Role and start.** Student at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools as student. Check the redirect without switching accounts.
- **Expected.** The browser lands on /dashboard and private content stays out of view.
- **Evidence.** Record the final route in this role’s Chromium context.

**[44-25](http://localhost:3000/test-guide/session?step=44-25) admin cannot open /coach/attendance directly**

- **Role and start.** Admin at `/coach/attendance`.
- **Action.** Open /coach/attendance as admin. Check the redirect without switching accounts.
- **Expected.** The browser lands on /management and private content stays out of view.
- **Evidence.** Record the final route in this role’s Chromium context.

**[44-26](http://localhost:3000/test-guide/session?step=44-26) student cannot open /admin/whatsapp-fee-reminders directly**

- **Role and start.** Student at `/admin/whatsapp-fee-reminders`.
- **Action.** Open /admin/whatsapp-fee-reminders as student. Check the redirect without switching accounts.
- **Expected.** The browser lands on /dashboard and private content stays out of view.
- **Evidence.** Record the final route in this role’s Chromium context.

**[44-27](http://localhost:3000/test-guide/session?step=44-27) coach cannot open /admin/branch-schedules directly**

- **Role and start.** Coach at `/admin/branch-schedules`.
- **Action.** Open /admin/branch-schedules as coach. Check the redirect without switching accounts.
- **Expected.** The browser lands on /coach and private content stays out of view.
- **Evidence.** Record the final route in this role’s Chromium context.

**[44-28](http://localhost:3000/test-guide/session?step=44-28) guest cannot open /admin/tournament-pairings directly**

- **Role and start.** Guest at `/admin/tournament-pairings`.
- **Action.** Open /admin/tournament-pairings as guest. Check the redirect without switching accounts.
- **Expected.** The browser lands on /admin/login and private content stays out of view.
- **Evidence.** Record the final route in this role’s Chromium context.


### Module 45 — Follow-ups, booking availability and operational evidence

**[45-1](http://localhost:3000/test-guide/session?step=45-1) Coach slot availability shows coach**

- **Role and start.** Admin at `/admin/collections/coach-availability/create`.
- **Action.** Open /admin/collections/coach-availability/create and locate the coach editor.
- **Expected.** The coach editor is visible on the page for this role.
- **Evidence.** Record the visible coach field.

**[45-2](http://localhost:3000/test-guide/session?step=45-2) Coach slot availability shows schedule days**

- **Role and start.** Admin at `/admin/collections/coach-availability/create`.
- **Action.** Open /admin/collections/coach-availability/create and locate the schedule days editor.
- **Expected.** The schedule days editor is visible on the page for this role.
- **Evidence.** Record the visible schedule days field.

**[45-3](http://localhost:3000/test-guide/session?step=45-3) Coach slot availability shows start time**

- **Role and start.** Admin at `/admin/collections/coach-availability/create`.
- **Action.** Open /admin/collections/coach-availability/create and locate the start time editor.
- **Expected.** The start time editor is visible on the page for this role.
- **Evidence.** Record the visible start time field.

**[45-4](http://localhost:3000/test-guide/session?step=45-4) Coach slot availability shows end time**

- **Role and start.** Admin at `/admin/collections/coach-availability/create`.
- **Action.** Open /admin/collections/coach-availability/create and locate the end time editor.
- **Expected.** The end time editor is visible on the page for this role.
- **Evidence.** Record the visible end time field.

**[45-5](http://localhost:3000/test-guide/session?step=45-5) Coach slot availability shows slot duration mins**

- **Role and start.** Admin at `/admin/collections/coach-availability/create`.
- **Action.** Open /admin/collections/coach-availability/create and locate the slot duration mins editor.
- **Expected.** The slot duration mins editor is visible on the page for this role.
- **Evidence.** Record the visible slot duration mins field.

**[45-6](http://localhost:3000/test-guide/session?step=45-6) Coach slot availability shows is active**

- **Role and start.** Admin at `/admin/collections/coach-availability/create`.
- **Action.** Open /admin/collections/coach-availability/create and locate the is active editor.
- **Expected.** The is active editor is visible on the page for this role.
- **Evidence.** Record the visible is active field.

**[45-7](http://localhost:3000/test-guide/session?step=45-7) Puzzle activity record shows user**

- **Role and start.** Admin at `/admin/collections/puzzle-attempts/create`.
- **Action.** Open /admin/collections/puzzle-attempts/create and locate the user editor.
- **Expected.** The user editor is visible on the page for this role.
- **Evidence.** Record the visible user field.

**[45-8](http://localhost:3000/test-guide/session?step=45-8) Puzzle activity record shows puzzle**

- **Role and start.** Admin at `/admin/collections/puzzle-attempts/create`.
- **Action.** Open /admin/collections/puzzle-attempts/create and locate the puzzle editor.
- **Expected.** The puzzle editor is visible on the page for this role.
- **Evidence.** Record the visible puzzle field.

**[45-9](http://localhost:3000/test-guide/session?step=45-9) Puzzle activity record shows solved**

- **Role and start.** Admin at `/admin/collections/puzzle-attempts/create`.
- **Action.** Open /admin/collections/puzzle-attempts/create and locate the solved editor.
- **Expected.** The solved editor is visible on the page for this role.
- **Evidence.** Record the visible solved field.

**[45-10](http://localhost:3000/test-guide/session?step=45-10) Puzzle activity record shows time ms**

- **Role and start.** Admin at `/admin/collections/puzzle-attempts/create`.
- **Action.** Open /admin/collections/puzzle-attempts/create and locate the time ms editor.
- **Expected.** The time ms editor is visible on the page for this role.
- **Evidence.** Record the visible time ms field.

**[45-11](http://localhost:3000/test-guide/session?step=45-11) Puzzle activity record shows moves played**

- **Role and start.** Admin at `/admin/collections/puzzle-attempts/create`.
- **Action.** Open /admin/collections/puzzle-attempts/create and locate the moves played editor.
- **Expected.** The moves played editor is visible on the page for this role.
- **Evidence.** Record the visible moves played field.

**[45-12](http://localhost:3000/test-guide/session?step=45-12) Puzzle activity record shows rating before**

- **Role and start.** Admin at `/admin/collections/puzzle-attempts/create`.
- **Action.** Open /admin/collections/puzzle-attempts/create and locate the rating before editor.
- **Expected.** The rating before editor is visible on the page for this role.
- **Evidence.** Record the visible rating before field.

**[45-13](http://localhost:3000/test-guide/session?step=45-13) Puzzle activity record shows rating after**

- **Role and start.** Admin at `/admin/collections/puzzle-attempts/create`.
- **Action.** Open /admin/collections/puzzle-attempts/create and locate the rating after editor.
- **Expected.** The rating after editor is visible on the page for this role.
- **Evidence.** Record the visible rating after field.

**[45-14](http://localhost:3000/test-guide/session?step=45-14) Puzzle activity record shows rating change**

- **Role and start.** Admin at `/admin/collections/puzzle-attempts/create`.
- **Action.** Open /admin/collections/puzzle-attempts/create and locate the rating change editor.
- **Expected.** The rating change editor is visible on the page for this role.
- **Evidence.** Record the visible rating change field.

**[45-15](http://localhost:3000/test-guide/session?step=45-15) Operations navigation opens Redirects**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Redirects link in another tab and check the destination.
- **Expected.** The link opens /admin/collections/redirects on this site.
- **Evidence.** Record the link label and browser destination.

**[45-16](http://localhost:3000/test-guide/session?step=45-16) Operations navigation opens Forms**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Forms link in another tab and check the destination.
- **Expected.** The link opens /admin/collections/forms on this site.
- **Evidence.** Record the link label and browser destination.

**[45-17](http://localhost:3000/test-guide/session?step=45-17) Operations navigation opens Form Submissions**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Form Submissions link in another tab and check the destination.
- **Expected.** The link opens /admin/collections/form-submissions on this site.
- **Evidence.** Record the link label and browser destination.

**[45-18](http://localhost:3000/test-guide/session?step=45-18) Operations navigation opens Search Results**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Search Results link in another tab and check the destination.
- **Expected.** The link opens /admin/collections/search on this site.
- **Evidence.** Record the link label and browser destination.

**[45-19](http://localhost:3000/test-guide/session?step=45-19) Operations navigation opens Online Games**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Online Games link in another tab and check the destination.
- **Expected.** The link opens /admin/collections/online-games on this site.
- **Evidence.** Record the link label and browser destination.

**[45-20](http://localhost:3000/test-guide/session?step=45-20) Operations navigation opens Quiz Attempts**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Quiz Attempts link in another tab and check the destination.
- **Expected.** The link opens /admin/collections/quiz-attempts on this site.
- **Evidence.** Record the link label and browser destination.

**[45-21](http://localhost:3000/test-guide/session?step=45-21) Operations navigation opens Academy Checkout Orders**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Academy Checkout Orders link in another tab and check the destination.
- **Expected.** The link opens /admin/collections/academy-checkout-orders on this site.
- **Evidence.** Record the link label and browser destination.

**[45-22](http://localhost:3000/test-guide/session?step=45-22) Operations navigation opens Homework**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Homework link in another tab and check the destination.
- **Expected.** The link opens /admin/collections/homework on this site.
- **Evidence.** Record the link label and browser destination.

**[45-23](http://localhost:3000/test-guide/session?step=45-23) Operations navigation opens Puzzle Attempts**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Puzzle Attempts link in another tab and check the destination.
- **Expected.** The link opens /admin/collections/puzzle-attempts on this site.
- **Evidence.** Record the link label and browser destination.

**[45-24](http://localhost:3000/test-guide/session?step=45-24) Operations navigation opens Progresses**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin, open the Progresses link in another tab and check the destination.
- **Expected.** The link opens /admin/collections/progress on this site.
- **Evidence.** Record the link label and browser destination.

**[45-25](http://localhost:3000/test-guide/session?step=45-25) Student attendance records shows Monthly Attendance**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open /dashboard/attendance and locate the Monthly Attendance heading.
- **Expected.** The Monthly Attendance heading is visible on the page for this role.
- **Evidence.** Record the visible Monthly Attendance heading.

**[45-26](http://localhost:3000/test-guide/session?step=45-26) Student attendance records shows Recent Sessions**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open /dashboard/attendance and locate the Recent Sessions heading.
- **Expected.** The Recent Sessions heading is visible on the page for this role.
- **Evidence.** Record the visible Recent Sessions heading.

**[45-27](http://localhost:3000/test-guide/session?step=45-27) Student attendance records shows Demo record: school sports day.**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open /dashboard/attendance and locate the Demo record: school sports day. content.
- **Expected.** The Demo record: school sports day. content is visible on the page for this role.
- **Evidence.** Record the visible Demo record: school sports day. text.

**[45-28](http://localhost:3000/test-guide/session?step=45-28) Student attendance records shows Present**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open /dashboard/attendance and locate the Present content.
- **Expected.** The Present content is visible on the page for this role.
- **Evidence.** Record the visible Present text.

**[45-29](http://localhost:3000/test-guide/session?step=45-29) Student attendance records shows Late**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open /dashboard/attendance and locate the Late content.
- **Expected.** The Late content is visible on the page for this role.
- **Evidence.** Record the visible Late text.

**[45-30](http://localhost:3000/test-guide/session?step=45-30) Student attendance records shows Excused**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open /dashboard/attendance and locate the Excused content.
- **Expected.** The Excused content is visible on the page for this role.
- **Evidence.** Record the visible Excused text.

**[45-31](http://localhost:3000/test-guide/session?step=45-31) Coach can load an example curriculum input**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Click Load Sample in the Course Curriculum Planner and inspect the prefilled opening topic.
- **Expected.** Syllabus Generation Parameters is visible after the interaction.
- **Evidence.** Record the heading after completing the browser action.

**[45-32](http://localhost:3000/test-guide/session?step=45-32) The PGN audit tab opens the game input**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Click PGN Annotator & Auditor and inspect the tab-specific PGN field.
- **Expected.** PGN Annotator & Auditor is visible after the interaction.
- **Evidence.** Record the button after completing the browser action.

**[45-33](http://localhost:3000/test-guide/session?step=45-33) Coach homework tab opens the assignment workspace**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open Homework Tracker in the roster and locate the assignment action.
- **Expected.** Assign Homework is visible after the interaction.
- **Evidence.** Record the button after completing the browser action.

**[45-34](http://localhost:3000/test-guide/session?step=45-34) Student homework history shows a completed coaching review**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open the Reviewed tab in the student homework section.
- **Expected.** Calculate under the rapid clock · Homework is visible after the interaction.
- **Evidence.** Record the text after completing the browser action.

**[45-35](http://localhost:3000/test-guide/session?step=45-35) Stripe settings stay inside the payment configuration tab**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** Open Stripe Config and inspect the publishable-key control without changing it.
- **Expected.** stripePublishableKey is visible after the interaction.
- **Evidence.** Record the field after completing the browser action.


### Module 46 — Public website responsive and keyboard UI

**[46-1](http://localhost:3105/test-guide/session?step=46-1) Academy homepage keeps its primary content usable at 360px**

- **Role and start.** Guest at `/`.
- **Action.** Open / at 360px. Bring the academy homepage heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-2](http://localhost:3105/test-guide/session?step=46-2) Academy homepage keeps its primary content usable at 768px**

- **Role and start.** Guest at `/`.
- **Action.** Open / at 768px. Bring the academy homepage heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-3](http://localhost:3105/test-guide/session?step=46-3) Academy homepage keeps its primary content usable at 1440px**

- **Role and start.** Guest at `/`.
- **Action.** Open / at 1440px. Bring the academy homepage heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-4](http://localhost:3105/test-guide/session?step=46-4) Public sign-in keeps its primary content usable at 360px**

- **Role and start.** Guest at `/login`.
- **Action.** Open /login at 360px. Bring the public sign-in heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-5](http://localhost:3105/test-guide/session?step=46-5) Public sign-in keeps its primary content usable at 768px**

- **Role and start.** Guest at `/login`.
- **Action.** Open /login at 768px. Bring the public sign-in heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-6](http://localhost:3105/test-guide/session?step=46-6) Public sign-in keeps its primary content usable at 1440px**

- **Role and start.** Guest at `/login`.
- **Action.** Open /login at 1440px. Bring the public sign-in heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-7](http://localhost:3105/test-guide/session?step=46-7) Learner registration keeps its primary content usable at 360px**

- **Role and start.** Guest at `/register`.
- **Action.** Open /register at 360px. Bring the learner registration heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-8](http://localhost:3105/test-guide/session?step=46-8) Learner registration keeps its primary content usable at 768px**

- **Role and start.** Guest at `/register`.
- **Action.** Open /register at 768px. Bring the learner registration heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-9](http://localhost:3105/test-guide/session?step=46-9) Learner registration keeps its primary content usable at 1440px**

- **Role and start.** Guest at `/register`.
- **Action.** Open /register at 1440px. Bring the learner registration heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-10](http://localhost:3105/test-guide/session?step=46-10) Admission inquiry keeps its primary content usable at 360px**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact at 360px. Bring the admission inquiry heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-11](http://localhost:3105/test-guide/session?step=46-11) Admission inquiry keeps its primary content usable at 768px**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact at 768px. Bring the admission inquiry heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-12](http://localhost:3105/test-guide/session?step=46-12) Admission inquiry keeps its primary content usable at 1440px**

- **Role and start.** Guest at `/contact`.
- **Action.** Open /contact at 1440px. Bring the admission inquiry heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-13](http://localhost:3105/test-guide/session?step=46-13) Pricing selection keeps its primary content usable at 360px**

- **Role and start.** Guest at `/plans`.
- **Action.** Open /plans at 360px. Bring the pricing selection heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-14](http://localhost:3105/test-guide/session?step=46-14) Pricing selection keeps its primary content usable at 768px**

- **Role and start.** Guest at `/plans`.
- **Action.** Open /plans at 768px. Bring the pricing selection heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-15](http://localhost:3105/test-guide/session?step=46-15) Pricing selection keeps its primary content usable at 1440px**

- **Role and start.** Guest at `/plans`.
- **Action.** Open /plans at 1440px. Bring the pricing selection heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-16](http://localhost:3105/test-guide/session?step=46-16) Course library keeps its primary content usable at 360px**

- **Role and start.** Guest at `/courses`.
- **Action.** Open /courses at 360px. Bring the course library heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-17](http://localhost:3105/test-guide/session?step=46-17) Course library keeps its primary content usable at 768px**

- **Role and start.** Guest at `/courses`.
- **Action.** Open /courses at 768px. Bring the course library heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-18](http://localhost:3105/test-guide/session?step=46-18) Course library keeps its primary content usable at 1440px**

- **Role and start.** Guest at `/courses`.
- **Action.** Open /courses at 1440px. Bring the course library heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-19](http://localhost:3105/test-guide/session?step=46-19) Video catalog keeps its primary content usable at 360px**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes at 360px. Bring the video catalog heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-20](http://localhost:3105/test-guide/session?step=46-20) Video catalog keeps its primary content usable at 768px**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes at 768px. Bring the video catalog heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-21](http://localhost:3105/test-guide/session?step=46-21) Video catalog keeps its primary content usable at 1440px**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Open /video-classes at 1440px. Bring the video catalog heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-22](http://localhost:3105/test-guide/session?step=46-22) Events calendar keeps its primary content usable at 360px**

- **Role and start.** Guest at `/events`.
- **Action.** Open /events at 360px. Bring the events calendar heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-23](http://localhost:3105/test-guide/session?step=46-23) Events calendar keeps its primary content usable at 768px**

- **Role and start.** Guest at `/events`.
- **Action.** Open /events at 768px. Bring the events calendar heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-24](http://localhost:3105/test-guide/session?step=46-24) Events calendar keeps its primary content usable at 1440px**

- **Role and start.** Guest at `/events`.
- **Action.** Open /events at 1440px. Bring the events calendar heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-25](http://localhost:3105/test-guide/session?step=46-25) Puzzle archive keeps its primary content usable at 360px**

- **Role and start.** Guest at `/puzzles`.
- **Action.** Open /puzzles at 360px. Bring the puzzle archive heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-26](http://localhost:3105/test-guide/session?step=46-26) Puzzle archive keeps its primary content usable at 768px**

- **Role and start.** Guest at `/puzzles`.
- **Action.** Open /puzzles at 768px. Bring the puzzle archive heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-27](http://localhost:3105/test-guide/session?step=46-27) Puzzle archive keeps its primary content usable at 1440px**

- **Role and start.** Guest at `/puzzles`.
- **Action.** Open /puzzles at 1440px. Bring the puzzle archive heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-28](http://localhost:3105/test-guide/session?step=46-28) Worksheets keeps its primary content usable at 360px**

- **Role and start.** Guest at `/resources`.
- **Action.** Open /resources at 360px. Bring the worksheets heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-29](http://localhost:3105/test-guide/session?step=46-29) Worksheets keeps its primary content usable at 768px**

- **Role and start.** Guest at `/resources`.
- **Action.** Open /resources at 768px. Bring the worksheets heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-30](http://localhost:3105/test-guide/session?step=46-30) Worksheets keeps its primary content usable at 1440px**

- **Role and start.** Guest at `/resources`.
- **Action.** Open /resources at 1440px. Bring the worksheets heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-31](http://localhost:3105/test-guide/session?step=46-31) FEN position editor keeps its primary content usable at 360px**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter at 360px. Bring the fen position editor heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-32](http://localhost:3105/test-guide/session?step=46-32) FEN position editor keeps its primary content usable at 768px**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter at 768px. Bring the fen position editor heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-33](http://localhost:3105/test-guide/session?step=46-33) FEN position editor keeps its primary content usable at 1440px**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Open /fen-converter at 1440px. Bring the fen position editor heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-34](http://localhost:3105/test-guide/session?step=46-34) Coaches keeps its primary content usable at 360px**

- **Role and start.** Guest at `/coaches`.
- **Action.** Open /coaches at 360px. Bring the coaches heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-35](http://localhost:3105/test-guide/session?step=46-35) Coaches keeps its primary content usable at 768px**

- **Role and start.** Guest at `/coaches`.
- **Action.** Open /coaches at 768px. Bring the coaches heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-36](http://localhost:3105/test-guide/session?step=46-36) Coaches keeps its primary content usable at 1440px**

- **Role and start.** Guest at `/coaches`.
- **Action.** Open /coaches at 1440px. Bring the coaches heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[46-37](http://localhost:3105/test-guide/session?step=46-37) Keyboard Tab moves from email to password**

- **Role and start.** Guest at `/login`.
- **Action.** Focus email, then press Tab.
- **Expected.** Focus moves to password.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard tab moves from email to password.

**[46-38](http://localhost:3105/test-guide/session?step=46-38) Keyboard Shift+Tab moves from password to email**

- **Role and start.** Guest at `/login`.
- **Action.** Focus password, then press Shift+Tab.
- **Expected.** Focus moves to email.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard shift+tab moves from password to email.

**[46-39](http://localhost:3105/test-guide/session?step=46-39) Keyboard Tab moves from full name to email**

- **Role and start.** Guest at `/register`.
- **Action.** Focus full name, then press Tab.
- **Expected.** Focus moves to email.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard tab moves from full name to email.

**[46-40](http://localhost:3105/test-guide/session?step=46-40) Keyboard Tab moves from email to password**

- **Role and start.** Guest at `/register`.
- **Action.** Focus email, then press Tab.
- **Expected.** Focus moves to password.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard tab moves from email to password.

**[46-41](http://localhost:3105/test-guide/session?step=46-41) The password reveal control changes the input to text**

- **Role and start.** Guest at `/login`.
- **Action.** Focus Show password and press Enter.
- **Expected.** The password reveal control changes the input to text.
- **Evidence.** Record the resulting focus, control state or visible feedback for the password reveal control changes the input to text.

**[46-42](http://localhost:3105/test-guide/session?step=46-42) The password reveal control can mask the password again**

- **Role and start.** Guest at `/login`.
- **Action.** Reveal the password, then focus Hide password and press Enter.
- **Expected.** The password reveal control can mask the password again.
- **Evidence.** Record the resulting focus, control state or visible feedback for the password reveal control can mask the password again.

**[46-43](http://localhost:3105/test-guide/session?step=46-43) Keyboard selection copies Book Free Assessment into the inquiry subject**

- **Role and start.** Guest at `/contact`.
- **Action.** Focus Book Free Assessment, press Enter, and check Subject.
- **Expected.** Subject contains Book Free Assessment.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard selection copies book free assessment into the inquiry subject.

**[46-44](http://localhost:3105/test-guide/session?step=46-44) Keyboard selection copies Beginner Foundation Course into the inquiry subject**

- **Role and start.** Guest at `/contact`.
- **Action.** Focus Beginner Foundation Course, press Enter, and check Subject.
- **Expected.** Subject contains Beginner Foundation Course.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard selection copies beginner foundation course into the inquiry subject.

**[46-45](http://localhost:3105/test-guide/session?step=46-45) Keyboard selection copies 1-on-1 Masterclass into the inquiry subject**

- **Role and start.** Guest at `/contact`.
- **Action.** Focus 1-on-1 Masterclass, press Enter, and check Subject.
- **Expected.** Subject contains 1-on-1 Masterclass.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard selection copies 1-on-1 masterclass into the inquiry subject.

**[46-46](http://localhost:3105/test-guide/session?step=46-46) Keyboard selection copies Tournament Prep into the inquiry subject**

- **Role and start.** Guest at `/contact`.
- **Action.** Focus Tournament Prep, press Enter, and check Subject.
- **Expected.** Subject contains Tournament Prep.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard selection copies tournament prep into the inquiry subject.

**[46-47](http://localhost:3105/test-guide/session?step=46-47) Keyboard Tab moves from inquirer name to inquirer email**

- **Role and start.** Guest at `/contact`.
- **Action.** Focus inquirer name, then press Tab.
- **Expected.** Focus moves to inquirer email.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard tab moves from inquirer name to inquirer email.

**[46-48](http://localhost:3105/test-guide/session?step=46-48) Keyboard Tab moves from inquirer email to optional phone**

- **Role and start.** Guest at `/contact`.
- **Action.** Focus inquirer email, then press Tab.
- **Expected.** Focus moves to optional phone.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard tab moves from inquirer email to optional phone.

**[46-49](http://localhost:3105/test-guide/session?step=46-49) Malformed email raises inline feedback before sending**

- **Role and start.** Guest at `/contact`.
- **Action.** Type an invalid address and press Tab to leave the email field.
- **Expected.** The email field displays a validation message without submitting the inquiry.
- **Evidence.** Record the resulting focus, control state or visible feedback for malformed email raises inline feedback before sending.

**[46-50](http://localhost:3105/test-guide/session?step=46-50) Arrange payment on WhatsApp keyboard access**

- **Role and start.** Guest at `/plans`.
- **Action.** Focus Arrange payment on WhatsApp and check its address.
- **Expected.** The link receives focus and targets https://wa.me/919629223331
- **Evidence.** Record the resulting focus, control state or visible feedback for arrange payment on whatsapp keyboard access.

**[46-51](http://localhost:3105/test-guide/session?step=46-51) Call +91 96292 23331 keyboard access**

- **Role and start.** Guest at `/plans`.
- **Action.** Focus Call +91 96292 23331 and check its address.
- **Expected.** The link receives focus and targets tel:+919629223331
- **Evidence.** Record the resulting focus, control state or visible feedback for call +91 96292 23331 keyboard access.

**[46-52](http://localhost:3105/test-guide/session?step=46-52) Monthly coaching only**

- **Role and start.** Guest at `/plans`.
- **Action.** Inspect the coaching fees section.
- **Expected.** Two monthly choices with no class packs or prepaid tiers.
- **Evidence.** Record the resulting focus, control state or visible feedback for monthly coaching only.

**[46-53](http://localhost:3105/test-guide/session?step=46-53) Unmatched video search shows the empty-state message**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Enter “qa-no-such-chess-lesson” in the search field and wait for the result region to update.
- **Expected.** Unmatched video search shows the empty-state message.
- **Evidence.** Record the resulting focus, control state or visible feedback for unmatched video search shows the empty-state message.

**[46-54](http://localhost:3105/test-guide/session?step=46-54) Clearing the lesson search removes the query from the address bar**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Search for an unmatched phrase, then clear the input.
- **Expected.** The search field and the q URL parameter are both cleared.
- **Evidence.** Record the resulting focus, control state or visible feedback for clearing the lesson search removes the query from the address bar.

**[46-55](http://localhost:3105/test-guide/session?step=46-55) Keyboard board flip announces the Black orientation**

- **Role and start.** Guest at `/fen-converter`.
- **Action.** Focus and press Enter on Flip (White).
- **Expected.** Keyboard board flip announces the Black orientation.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard board flip announces the black orientation.

**[46-56](http://localhost:3105/test-guide/session?step=46-56) Keyboard sound toggle offers to restore sound**

- **Role and start.** Guest at `/puzzles`.
- **Action.** Focus and press Enter on Mute board sound effects.
- **Expected.** Keyboard sound toggle offers to restore sound.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard sound toggle offers to restore sound.


### Module 47 — Student and Guardian responsive and interaction UI

**[47-1](http://localhost:3105/test-guide/session?step=47-1) Student overview keeps its primary content usable at 360px**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard at 360px. Bring the student overview heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-2](http://localhost:3105/test-guide/session?step=47-2) Student overview keeps its primary content usable at 768px**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard at 768px. Bring the student overview heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-3](http://localhost:3105/test-guide/session?step=47-3) Student overview keeps its primary content usable at 1440px**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open /dashboard at 1440px. Bring the student overview heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-4](http://localhost:3105/test-guide/session?step=47-4) Student attendance keeps its primary content usable at 360px**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open /dashboard/attendance at 360px. Bring the student attendance heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-5](http://localhost:3105/test-guide/session?step=47-5) Student attendance keeps its primary content usable at 768px**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open /dashboard/attendance at 768px. Bring the student attendance heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-6](http://localhost:3105/test-guide/session?step=47-6) Student attendance keeps its primary content usable at 1440px**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open /dashboard/attendance at 1440px. Bring the student attendance heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-7](http://localhost:3105/test-guide/session?step=47-7) Student classroom directory keeps its primary content usable at 360px**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Open /dashboard/classrooms at 360px. Bring the student classroom directory heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-8](http://localhost:3105/test-guide/session?step=47-8) Student classroom directory keeps its primary content usable at 768px**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Open /dashboard/classrooms at 768px. Bring the student classroom directory heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-9](http://localhost:3105/test-guide/session?step=47-9) Student classroom directory keeps its primary content usable at 1440px**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Open /dashboard/classrooms at 1440px. Bring the student classroom directory heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-10](http://localhost:3105/test-guide/session?step=47-10) Student quizzes keeps its primary content usable at 360px**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Open /dashboard/quizzes at 360px. Bring the student quizzes heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-11](http://localhost:3105/test-guide/session?step=47-11) Student quizzes keeps its primary content usable at 768px**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Open /dashboard/quizzes at 768px. Bring the student quizzes heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-12](http://localhost:3105/test-guide/session?step=47-12) Student quizzes keeps its primary content usable at 1440px**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Open /dashboard/quizzes at 1440px. Bring the student quizzes heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-13](http://localhost:3105/test-guide/session?step=47-13) Private coaching booking keeps its primary content usable at 360px**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session at 360px. Bring the private coaching booking heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-14](http://localhost:3105/test-guide/session?step=47-14) Private coaching booking keeps its primary content usable at 768px**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session at 768px. Bring the private coaching booking heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-15](http://localhost:3105/test-guide/session?step=47-15) Private coaching booking keeps its primary content usable at 1440px**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Open /dashboard/book-session at 1440px. Bring the private coaching booking heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-16](http://localhost:3105/test-guide/session?step=47-16) Student fees keeps its primary content usable at 360px**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees at 360px. Bring the student fees heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-17](http://localhost:3105/test-guide/session?step=47-17) Student fees keeps its primary content usable at 768px**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees at 768px. Bring the student fees heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-18](http://localhost:3105/test-guide/session?step=47-18) Student fees keeps its primary content usable at 1440px**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees at 1440px. Bring the student fees heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-19](http://localhost:3105/test-guide/session?step=47-19) Guardian learner reports keeps its primary content usable at 360px**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** Open /dashboard/guardian at 360px. Bring the guardian learner reports heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-20](http://localhost:3105/test-guide/session?step=47-20) Guardian learner reports keeps its primary content usable at 768px**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** Open /dashboard/guardian at 768px. Bring the guardian learner reports heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-21](http://localhost:3105/test-guide/session?step=47-21) Guardian learner reports keeps its primary content usable at 1440px**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** Open /dashboard/guardian at 1440px. Bring the guardian learner reports heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-22](http://localhost:3105/test-guide/session?step=47-22) Guardian workspace keeps its primary content usable at 360px**

- **Role and start.** Guardian at `/dashboard`.
- **Action.** Open /dashboard at 360px. Bring the guardian workspace heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-23](http://localhost:3105/test-guide/session?step=47-23) Guardian workspace keeps its primary content usable at 768px**

- **Role and start.** Guardian at `/dashboard`.
- **Action.** Open /dashboard at 768px. Bring the guardian workspace heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-24](http://localhost:3105/test-guide/session?step=47-24) Guardian workspace keeps its primary content usable at 1440px**

- **Role and start.** Guardian at `/dashboard`.
- **Action.** Open /dashboard at 1440px. Bring the guardian workspace heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-25](http://localhost:3105/test-guide/session?step=47-25) Free learner overview keeps its primary content usable at 360px**

- **Role and start.** Free student at `/dashboard`.
- **Action.** Open /dashboard at 360px. Bring the free learner overview heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-26](http://localhost:3105/test-guide/session?step=47-26) Free learner overview keeps its primary content usable at 768px**

- **Role and start.** Free student at `/dashboard`.
- **Action.** Open /dashboard at 768px. Bring the free learner overview heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-27](http://localhost:3105/test-guide/session?step=47-27) Free learner overview keeps its primary content usable at 1440px**

- **Role and start.** Free student at `/dashboard`.
- **Action.** Open /dashboard at 1440px. Bring the free learner overview heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-28](http://localhost:3105/test-guide/session?step=47-28) Free learner fee page keeps its primary content usable at 360px**

- **Role and start.** Free student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees at 360px. Bring the free learner fee page heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-29](http://localhost:3105/test-guide/session?step=47-29) Free learner fee page keeps its primary content usable at 768px**

- **Role and start.** Free student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees at 768px. Bring the free learner fee page heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-30](http://localhost:3105/test-guide/session?step=47-30) Free learner fee page keeps its primary content usable at 1440px**

- **Role and start.** Free student at `/dashboard/fees`.
- **Action.** Open /dashboard/fees at 1440px. Bring the free learner fee page heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[47-31](http://localhost:3105/test-guide/session?step=47-31) Keyboard opens the mobile Student navigation drawer**

- **Role and start.** Student at `/dashboard`.
- **Action.** Focus and press Enter on Student menu.
- **Expected.** Keyboard opens the mobile Student navigation drawer.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard opens the mobile student navigation drawer.

**[47-32](http://localhost:3105/test-guide/session?step=47-32) Escape closes the Student drawer and restores focus**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open Student menu with the keyboard, press Escape, and inspect focus.
- **Expected.** The dialog closes and focus returns to Student menu.
- **Evidence.** Record the resulting focus, control state or visible feedback for escape closes the student drawer and restores focus.

**[47-33](http://localhost:3105/test-guide/session?step=47-33) Mobile Student drawer closes when a destination is chosen**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open the Student menu and select Academy Fees.
- **Expected.** Student fees open and the navigation dialog closes.
- **Evidence.** Record the resulting focus, control state or visible feedback for mobile student drawer closes when a destination is chosen.

**[47-34](http://localhost:3105/test-guide/session?step=47-34) Desktop Student navigation identifies the current fees page**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Open Academy Fees and inspect its sidebar link.
- **Expected.** The sidebar fees link exposes aria-current=page.
- **Evidence.** Record the resulting focus, control state or visible feedback for desktop student navigation identifies the current fees page.

**[47-35](http://localhost:3105/test-guide/session?step=47-35) Mobile Student bottom bar identifies Attendance**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open Student Attendance on a phone and inspect the quick attendance link.
- **Expected.** The quick Attendance link is current and visible.
- **Evidence.** Record the resulting focus, control state or visible feedback for mobile student bottom bar identifies attendance.

**[47-36](http://localhost:3105/test-guide/session?step=47-36) Escape restores focus after the Student leave form**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open Request leave with the keyboard, press Escape, and inspect focus.
- **Expected.** The dialog closes and focus returns to Request leave.
- **Evidence.** Record the resulting focus, control state or visible feedback for escape restores focus after the student leave form.

**[47-37](http://localhost:3105/test-guide/session?step=47-37) Blank leave reason disables the submit action**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open Request leave and leave the reason blank.
- **Expected.** Submit request is disabled.
- **Evidence.** Record the resulting focus, control state or visible feedback for blank leave reason disables the submit action.

**[47-38](http://localhost:3105/test-guide/session?step=47-38) A leave reason enables the form action**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open Request leave and type a reason without sending it.
- **Expected.** The reason is retained in the form and Submit request activates.
- **Evidence.** Record the resulting focus, control state or visible feedback for a leave reason enables the form action.

**[47-39](http://localhost:3105/test-guide/session?step=47-39) The leave form Tab order reaches the date from Batch**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Open Request leave, focus the Batch field, and press Tab.
- **Expected.** Focus moves to Leave date.
- **Evidence.** Record the resulting focus, control state or visible feedback for the leave form tab order reaches the date from batch.

**[47-40](http://localhost:3105/test-guide/session?step=47-40) A saved leave request announces success and appears in history**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Enter an enrolled batch, future date and a distinct reason, then submit the request.
- **Expected.** Leave request saved is announced and the new reason appears in history.
- **Evidence.** Record the resulting focus, control state or visible feedback for a saved leave request announces success and appears in history.

**[47-41](http://localhost:3105/test-guide/session?step=47-41) Attendance calendar can return from the next month**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Record the displayed month, press Next month, then Previous month.
- **Expected.** The month changes and then returns to the original value.
- **Evidence.** Record the resulting focus, control state or visible feedback for attendance calendar can return from the next month.

**[47-42](http://localhost:3105/test-guide/session?step=47-42) Keyboard switching to Past Sessions updates the selected classroom state**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Focus Past Sessions and press Enter.
- **Expected.** Past Sessions is selected and Upcoming & Live is deselected.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard switching to past sessions updates the selected classroom state.

**[47-43](http://localhost:3105/test-guide/session?step=47-43) An assigned quiz opens with its title after keyboard activation**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Focus the Calculate under the rapid clock quiz link and press Enter.
- **Expected.** The quiz detail opens and shows its title.
- **Evidence.** Record the resulting focus, control state or visible feedback for an assigned quiz opens with its title after keyboard activation.

**[47-44](http://localhost:3105/test-guide/session?step=47-44) Keyboard expansion announces the homework card state**

- **Role and start.** Student at `/dashboard`.
- **Action.** Focus the first Open homework button and press Enter.
- **Expected.** The same homework control is expanded.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard expansion announces the homework card state.

**[47-45](http://localhost:3105/test-guide/session?step=47-45) Payment region survives a browser reload**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Choose Outside India in Preferred payment region and reload.
- **Expected.** The international preference persists, then the prior preference is restored.
- **Evidence.** Record the resulting focus, control state or visible feedback for payment region survives a browser reload.

**[47-46](http://localhost:3105/test-guide/session?step=47-46) Keyboard tab switch shows Aarav’s report**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** Focus and press Enter on Aarav Mehta.
- **Expected.** Keyboard tab switch shows Aarav’s report.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard tab switch shows aarav’s report.

**[47-47](http://localhost:3105/test-guide/session?step=47-47) Booking return announces a cancelled payment**

- **Role and start.** Student at `/dashboard/book-session?payment=cancelled`.
- **Action.** Open the cancelled-payment return for private coaching.
- **Expected.** A status message reports that the payment was cancelled.
- **Evidence.** Record the resulting focus, control state or visible feedback for booking return announces a cancelled payment.

**[47-48](http://localhost:3105/test-guide/session?step=47-48) Free learner gets an empty fee history instead of a pay action**

- **Role and start.** Free student at `/dashboard/fees`.
- **Action.** Open Academy fees as the free demo student and inspect the fee list.
- **Expected.** The empty fee message is visible and there is no Pay fee action.
- **Evidence.** Record the resulting focus, control state or visible feedback for free learner gets an empty fee history instead of a pay action.


### Module 48 — Coach workspace responsive and keyboard UI

**[48-1](http://localhost:3105/test-guide/session?step=48-1) Coach overview keeps its primary content usable at 360px**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach at 360px. Bring the coach overview heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-2](http://localhost:3105/test-guide/session?step=48-2) Coach overview keeps its primary content usable at 768px**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach at 768px. Bring the coach overview heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-3](http://localhost:3105/test-guide/session?step=48-3) Coach overview keeps its primary content usable at 1440px**

- **Role and start.** Coach at `/coach`.
- **Action.** Open /coach at 1440px. Bring the coach overview heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-4](http://localhost:3105/test-guide/session?step=48-4) Coach roster keeps its primary content usable at 360px**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students at 360px. Bring the coach roster heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-5](http://localhost:3105/test-guide/session?step=48-5) Coach roster keeps its primary content usable at 768px**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students at 768px. Bring the coach roster heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-6](http://localhost:3105/test-guide/session?step=48-6) Coach roster keeps its primary content usable at 1440px**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open /coach/students at 1440px. Bring the coach roster heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-7](http://localhost:3105/test-guide/session?step=48-7) Coach attendance keeps its primary content usable at 360px**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance at 360px. Bring the coach attendance heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-8](http://localhost:3105/test-guide/session?step=48-8) Coach attendance keeps its primary content usable at 768px**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance at 768px. Bring the coach attendance heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-9](http://localhost:3105/test-guide/session?step=48-9) Coach attendance keeps its primary content usable at 1440px**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Open /coach/attendance at 1440px. Bring the coach attendance heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-10](http://localhost:3105/test-guide/session?step=48-10) Coach classrooms keeps its primary content usable at 360px**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** Open /coach/classrooms at 360px. Bring the coach classrooms heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-11](http://localhost:3105/test-guide/session?step=48-11) Coach classrooms keeps its primary content usable at 768px**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** Open /coach/classrooms at 768px. Bring the coach classrooms heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-12](http://localhost:3105/test-guide/session?step=48-12) Coach classrooms keeps its primary content usable at 1440px**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** Open /coach/classrooms at 1440px. Bring the coach classrooms heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-13](http://localhost:3105/test-guide/session?step=48-13) Game review queue keeps its primary content usable at 360px**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Open /coach/reviews at 360px. Bring the game review queue heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-14](http://localhost:3105/test-guide/session?step=48-14) Game review queue keeps its primary content usable at 768px**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Open /coach/reviews at 768px. Bring the game review queue heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-15](http://localhost:3105/test-guide/session?step=48-15) Game review queue keeps its primary content usable at 1440px**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Open /coach/reviews at 1440px. Bring the game review queue heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-16](http://localhost:3105/test-guide/session?step=48-16) Coach timetable keeps its primary content usable at 360px**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** Open /coach/schedule at 360px. Bring the coach timetable heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-17](http://localhost:3105/test-guide/session?step=48-17) Coach timetable keeps its primary content usable at 768px**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** Open /coach/schedule at 768px. Bring the coach timetable heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-18](http://localhost:3105/test-guide/session?step=48-18) Coach timetable keeps its primary content usable at 1440px**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** Open /coach/schedule at 1440px. Bring the coach timetable heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-19](http://localhost:3105/test-guide/session?step=48-19) Coach tournament workspace keeps its primary content usable at 360px**

- **Role and start.** Coach at `/coach/tournaments`.
- **Action.** Open /coach/tournaments at 360px. Bring the coach tournament workspace heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-20](http://localhost:3105/test-guide/session?step=48-20) Coach tournament workspace keeps its primary content usable at 768px**

- **Role and start.** Coach at `/coach/tournaments`.
- **Action.** Open /coach/tournaments at 768px. Bring the coach tournament workspace heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-21](http://localhost:3105/test-guide/session?step=48-21) Coach tournament workspace keeps its primary content usable at 1440px**

- **Role and start.** Coach at `/coach/tournaments`.
- **Action.** Open /coach/tournaments at 1440px. Bring the coach tournament workspace heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-22](http://localhost:3105/test-guide/session?step=48-22) Coach exhibitions keeps its primary content usable at 360px**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Open /coach/exhibitions at 360px. Bring the coach exhibitions heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-23](http://localhost:3105/test-guide/session?step=48-23) Coach exhibitions keeps its primary content usable at 768px**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Open /coach/exhibitions at 768px. Bring the coach exhibitions heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-24](http://localhost:3105/test-guide/session?step=48-24) Coach exhibitions keeps its primary content usable at 1440px**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Open /coach/exhibitions at 1440px. Bring the coach exhibitions heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-25](http://localhost:3105/test-guide/session?step=48-25) Coach AI workspace keeps its primary content usable at 360px**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools at 360px. Bring the coach ai workspace heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-26](http://localhost:3105/test-guide/session?step=48-26) Coach AI workspace keeps its primary content usable at 768px**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools at 768px. Bring the coach ai workspace heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-27](http://localhost:3105/test-guide/session?step=48-27) Coach AI workspace keeps its primary content usable at 1440px**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open /coach/ai-tools at 1440px. Bring the coach ai workspace heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-28](http://localhost:3105/test-guide/session?step=48-28) Coach sign-in keeps its primary content usable at 360px**

- **Role and start.** Guest at `/coach/sign-in`.
- **Action.** Open /coach/sign-in at 360px. Bring the coach sign-in heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-29](http://localhost:3105/test-guide/session?step=48-29) Coach sign-in keeps its primary content usable at 768px**

- **Role and start.** Guest at `/coach/sign-in`.
- **Action.** Open /coach/sign-in at 768px. Bring the coach sign-in heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-30](http://localhost:3105/test-guide/session?step=48-30) Coach sign-in keeps its primary content usable at 1440px**

- **Role and start.** Guest at `/coach/sign-in`.
- **Action.** Open /coach/sign-in at 1440px. Bring the coach sign-in heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[48-31](http://localhost:3105/test-guide/session?step=48-31) Keyboard opens the mobile Coach navigation drawer**

- **Role and start.** Coach at `/coach`.
- **Action.** Focus and press Enter on Coach menu.
- **Expected.** Keyboard opens the mobile Coach navigation drawer.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard opens the mobile coach navigation drawer.

**[48-32](http://localhost:3105/test-guide/session?step=48-32) Escape closes the Coach drawer and restores focus**

- **Role and start.** Coach at `/coach`.
- **Action.** Open Coach menu with the keyboard, press Escape, and inspect focus.
- **Expected.** The dialog closes and focus returns to Coach menu.
- **Evidence.** Record the resulting focus, control state or visible feedback for escape closes the coach drawer and restores focus.

**[48-33](http://localhost:3105/test-guide/session?step=48-33) Mobile Coach bottom bar identifies Reviews as current**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Open the Coach review queue on a phone and inspect the quick Reviews link.
- **Expected.** The Reviews link is current and visible.
- **Evidence.** Record the resulting focus, control state or visible feedback for mobile coach bottom bar identifies reviews as current.

**[48-34](http://localhost:3105/test-guide/session?step=48-34) An unmatched roster query displays the Coach roster empty state**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Enter “qa-no-such-learner” in the search field and wait for the result region to update.
- **Expected.** An unmatched roster query displays the Coach roster empty state.
- **Evidence.** Record the resulting focus, control state or visible feedback for an unmatched roster query displays the coach roster empty state.

**[48-35](http://localhost:3105/test-guide/session?step=48-35) Coach batch filter narrows the roster to Riverside learners**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Select Riverside Foundations from Filter by batch.
- **Expected.** Meera Iyer is visible and Arjun Varma is outside the filtered roster.
- **Evidence.** Record the resulting focus, control state or visible feedback for coach batch filter narrows the roster to riverside learners.

**[48-36](http://localhost:3105/test-guide/session?step=48-36) Clearing a roster query restores the learner list**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Search for an unmatched name, then clear the query.
- **Expected.** The empty state disappears and Meera Iyer is visible again.
- **Evidence.** Record the resulting focus, control state or visible feedback for clearing a roster query restores the learner list.

**[48-37](http://localhost:3105/test-guide/session?step=48-37) Coach can close an unsubmitted homework assignment form**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Open Homework Tracker, open Assign homework, then use Close form.
- **Expected.** The assignment form closes before anything is saved.
- **Evidence.** Record the resulting focus, control state or visible feedback for coach can close an unsubmitted homework assignment form.

**[48-38](http://localhost:3105/test-guide/session?step=48-38) An unmatched review query displays a clear empty state**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Enter “qa-review-no-results” in the search field and wait for the result region to update.
- **Expected.** An unmatched review query displays a clear empty state.
- **Evidence.** Record the resulting focus, control state or visible feedback for an unmatched review query displays a clear empty state.

**[48-39](http://localhost:3105/test-guide/session?step=48-39) The Coach review sort button toggles to oldest first**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Focus and press Enter on Sort: Newest.
- **Expected.** The Coach review sort button toggles to oldest first.
- **Evidence.** Record the resulting focus, control state or visible feedback for the coach review sort button toggles to oldest first.

**[48-40](http://localhost:3105/test-guide/session?step=48-40) Selecting Completed filters the review list to completed items**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Activate the Completed filter and inspect the displayed review controls.
- **Expected.** Completed reviews show View Review and pending review actions are hidden.
- **Evidence.** Record the resulting focus, control state or visible feedback for selecting completed filters the review list to completed items.

**[48-41](http://localhost:3105/test-guide/session?step=48-41) Keyboard switches the schedule to branch groups**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** Focus and press Enter on By Branch.
- **Expected.** Keyboard switches the schedule to branch groups.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard switches the schedule to branch groups.

**[48-42](http://localhost:3105/test-guide/session?step=48-42) Typing a session topic retains the coach’s input**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Enter a sample topic in the attendance form without saving.
- **Expected.** The session topic field retains the typed text.
- **Evidence.** Record the resulting focus, control state or visible feedback for typing a session topic retains the coach’s input.

**[48-43](http://localhost:3105/test-guide/session?step=48-43) Keyboard selects an attendance status for a learner**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Choose Riverside Foundations, focus a learner’s Absent button, and press Space.
- **Expected.** The learner’s Absent button exposes aria-pressed=true.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard selects an attendance status for a learner.

**[48-44](http://localhost:3105/test-guide/session?step=48-44) Bulk attendance updates the visible learner status controls**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Choose Riverside Foundations, mark everyone present, and inspect the learner buttons.
- **Expected.** The visible learner Present controls are pressed without finalizing attendance.
- **Evidence.** Record the resulting focus, control state or visible feedback for bulk attendance updates the visible learner status controls.

**[48-45](http://localhost:3105/test-guide/session?step=48-45) The Coach upcoming classroom toggle reports its selected state**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** Focus Upcoming & Live and press Enter.
- **Expected.** The Coach upcoming classroom toggle reports its selected state.
- **Evidence.** Record the resulting focus, control state or visible feedback for the coach upcoming classroom toggle reports its selected state.

**[48-46](http://localhost:3105/test-guide/session?step=48-46) The exhibition form rejects an oversized board count before posting**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Enter an exhibition name and set the number of boards to nine.
- **Expected.** The board-count input reports range overflow.
- **Evidence.** Record the resulting focus, control state or visible feedback for the exhibition form rejects an oversized board count before posting.

**[48-47](http://localhost:3105/test-guide/session?step=48-47) Keyboard switching shows the game annotation workspace**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Focus and press Enter on PGN Annotator & Auditor.
- **Expected.** Keyboard switching shows the game annotation workspace.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard switching shows the game annotation workspace.

**[48-48](http://localhost:3105/test-guide/session?step=48-48) The sample curriculum can be loaded without calling the AI provider**

- **Role and start.** Coach at `/coach/ai-tools`.
- **Action.** Open the curriculum tab and activate Load Sample with the keyboard.
- **Expected.** The example levels and chess topic are filled in locally.
- **Evidence.** Record the resulting focus, control state or visible feedback for the sample curriculum can be loaded without calling the ai provider.


### Module 49 — Admin management responsive and keyboard UI

**[49-1](http://localhost:3105/test-guide/session?step=49-1) Admin overview keeps its primary content usable at 360px**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin at 360px. Bring the admin overview heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-2](http://localhost:3105/test-guide/session?step=49-2) Admin overview keeps its primary content usable at 768px**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin at 768px. Bring the admin overview heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-3](http://localhost:3105/test-guide/session?step=49-3) Admin overview keeps its primary content usable at 1440px**

- **Role and start.** Admin at `/admin`.
- **Action.** Open /admin at 1440px. Bring the admin overview heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-4](http://localhost:3105/test-guide/session?step=49-4) Admin user directory keeps its primary content usable at 360px**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** Open /admin/collections/users at 360px. Bring the admin user directory heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-5](http://localhost:3105/test-guide/session?step=49-5) Admin user directory keeps its primary content usable at 768px**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** Open /admin/collections/users at 768px. Bring the admin user directory heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-6](http://localhost:3105/test-guide/session?step=49-6) Admin user directory keeps its primary content usable at 1440px**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** Open /admin/collections/users at 1440px. Bring the admin user directory heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-7](http://localhost:3105/test-guide/session?step=49-7) Admin batch list keeps its primary content usable at 360px**

- **Role and start.** Admin at `/admin/collections/batches`.
- **Action.** Open /admin/collections/batches at 360px. Bring the admin batch list heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-8](http://localhost:3105/test-guide/session?step=49-8) Admin batch list keeps its primary content usable at 768px**

- **Role and start.** Admin at `/admin/collections/batches`.
- **Action.** Open /admin/collections/batches at 768px. Bring the admin batch list heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-9](http://localhost:3105/test-guide/session?step=49-9) Admin batch list keeps its primary content usable at 1440px**

- **Role and start.** Admin at `/admin/collections/batches`.
- **Action.** Open /admin/collections/batches at 1440px. Bring the admin batch list heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-10](http://localhost:3105/test-guide/session?step=49-10) Admin fee ledger keeps its primary content usable at 360px**

- **Role and start.** Admin at `/admin/collections/academy-fees`.
- **Action.** Open /admin/collections/academy-fees at 360px. Bring the admin fee ledger heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-11](http://localhost:3105/test-guide/session?step=49-11) Admin fee ledger keeps its primary content usable at 768px**

- **Role and start.** Admin at `/admin/collections/academy-fees`.
- **Action.** Open /admin/collections/academy-fees at 768px. Bring the admin fee ledger heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-12](http://localhost:3105/test-guide/session?step=49-12) Admin fee ledger keeps its primary content usable at 1440px**

- **Role and start.** Admin at `/admin/collections/academy-fees`.
- **Action.** Open /admin/collections/academy-fees at 1440px. Bring the admin fee ledger heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-13](http://localhost:3105/test-guide/session?step=49-13) Admin fee editor keeps its primary content usable at 360px**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** Open /admin/collections/academy-fees/create at 360px. Bring the admin fee editor heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-14](http://localhost:3105/test-guide/session?step=49-14) Admin fee editor keeps its primary content usable at 768px**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** Open /admin/collections/academy-fees/create at 768px. Bring the admin fee editor heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-15](http://localhost:3105/test-guide/session?step=49-15) Admin fee editor keeps its primary content usable at 1440px**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** Open /admin/collections/academy-fees/create at 1440px. Bring the admin fee editor heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-16](http://localhost:3105/test-guide/session?step=49-16) Admin payment settings keeps its primary content usable at 360px**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** Open /admin/globals/payment-settings at 360px. Bring the admin payment settings heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-17](http://localhost:3105/test-guide/session?step=49-17) Admin payment settings keeps its primary content usable at 768px**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** Open /admin/globals/payment-settings at 768px. Bring the admin payment settings heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-18](http://localhost:3105/test-guide/session?step=49-18) Admin payment settings keeps its primary content usable at 1440px**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** Open /admin/globals/payment-settings at 1440px. Bring the admin payment settings heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-19](http://localhost:3105/test-guide/session?step=49-19) Admin branding settings keeps its primary content usable at 360px**

- **Role and start.** Admin at `/admin/globals/academy-branding`.
- **Action.** Open /admin/globals/academy-branding at 360px. Bring the admin branding settings heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-20](http://localhost:3105/test-guide/session?step=49-20) Admin branding settings keeps its primary content usable at 768px**

- **Role and start.** Admin at `/admin/globals/academy-branding`.
- **Action.** Open /admin/globals/academy-branding at 768px. Bring the admin branding settings heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-21](http://localhost:3105/test-guide/session?step=49-21) Admin branding settings keeps its primary content usable at 1440px**

- **Role and start.** Admin at `/admin/globals/academy-branding`.
- **Action.** Open /admin/globals/academy-branding at 1440px. Bring the admin branding settings heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-22](http://localhost:3105/test-guide/session?step=49-22) Admin AI settings keeps its primary content usable at 360px**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** Open /admin/globals/ai-settings at 360px. Bring the admin ai settings heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-23](http://localhost:3105/test-guide/session?step=49-23) Admin AI settings keeps its primary content usable at 768px**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** Open /admin/globals/ai-settings at 768px. Bring the admin ai settings heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-24](http://localhost:3105/test-guide/session?step=49-24) Admin AI settings keeps its primary content usable at 1440px**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** Open /admin/globals/ai-settings at 1440px. Bring the admin ai settings heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-25](http://localhost:3105/test-guide/session?step=49-25) Admin WhatsApp reminder workspace keeps its primary content usable at 360px**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Open /admin/whatsapp-fee-reminders at 360px. Bring the admin whatsapp reminder workspace heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-26](http://localhost:3105/test-guide/session?step=49-26) Admin WhatsApp reminder workspace keeps its primary content usable at 768px**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Open /admin/whatsapp-fee-reminders at 768px. Bring the admin whatsapp reminder workspace heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-27](http://localhost:3105/test-guide/session?step=49-27) Admin WhatsApp reminder workspace keeps its primary content usable at 1440px**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Open /admin/whatsapp-fee-reminders at 1440px. Bring the admin whatsapp reminder workspace heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-28](http://localhost:3105/test-guide/session?step=49-28) Admin branch schedules keeps its primary content usable at 360px**

- **Role and start.** Admin at `/admin/branch-schedules`.
- **Action.** Open /admin/branch-schedules at 360px. Bring the admin branch schedules heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 360px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-29](http://localhost:3105/test-guide/session?step=49-29) Admin branch schedules keeps its primary content usable at 768px**

- **Role and start.** Admin at `/admin/branch-schedules`.
- **Action.** Open /admin/branch-schedules at 768px. Bring the admin branch schedules heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 768px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-30](http://localhost:3105/test-guide/session?step=49-30) Admin branch schedules keeps its primary content usable at 1440px**

- **Role and start.** Admin at `/admin/branch-schedules`.
- **Action.** Open /admin/branch-schedules at 1440px. Bring the admin branch schedules heading or primary control into view and check the page width.
- **Expected.** The primary element fits horizontally at 1440px. The document fits the viewport, with any wide grid confined to its scroll area.
- **Evidence.** Record viewport width, document width, and the primary element’s horizontal bounds.

**[49-31](http://localhost:3105/test-guide/session?step=49-31) Admin search finds Isha Menon by name**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** Enter “Isha Menon” in the search field and wait for the result region to update.
- **Expected.** Admin search finds Isha Menon by name.
- **Evidence.** Record the resulting focus, control state or visible feedback for admin search finds isha menon by name.

**[49-32](http://localhost:3105/test-guide/session?step=49-32) Admin search shows feedback for an unmatched name**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** Enter an unmatched name and wait for the Users search to update.
- **Expected.** The Users list displays No Results.
- **Evidence.** Record the resulting focus, control state or visible feedback for admin search shows feedback for an unmatched name.

**[49-33](http://localhost:3105/test-guide/session?step=49-33) The Admin name column can be sorted with the keyboard**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** Focus Sort by Name Ascending and activate it.
- **Expected.** The collection URL records the chosen name sort.
- **Evidence.** Record the resulting focus, control state or visible feedback for the admin name column can be sorted with the keyboard.

**[49-34](http://localhost:3105/test-guide/session?step=49-34) The Admin columns menu offers user email as a column**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** Focus and press Enter on Columns.
- **Expected.** The Admin columns menu offers user email as a column.
- **Evidence.** Record the resulting focus, control state or visible feedback for the admin columns menu offers user email as a column.

**[49-35](http://localhost:3105/test-guide/session?step=49-35) The Admin filters menu explains that no filters are set**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** Focus and press Enter on Filters.
- **Expected.** The Admin filters menu explains that no filters are set.
- **Evidence.** Record the resulting focus, control state or visible feedback for the admin filters menu explains that no filters are set.

**[49-36](http://localhost:3105/test-guide/session?step=49-36) The fee editor preserves an unsaved amount**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** Type a sample amount in the Admin fee editor and move focus to the next control.
- **Expected.** The editor retains the exact amount without creating a fee.
- **Evidence.** Record the resulting focus, control state or visible feedback for the fee editor preserves an unsaved amount.

**[49-37](http://localhost:3105/test-guide/session?step=49-37) The branding name editor accepts text without a save**

- **Role and start.** Admin at `/admin/globals/academy-branding`.
- **Action.** Replace the local display-name input with a preview value and leave the field.
- **Expected.** The unsaved preview name remains in the field.
- **Evidence.** Record the resulting focus, control state or visible feedback for the branding name editor accepts text without a save.

**[49-38](http://localhost:3105/test-guide/session?step=49-38) Space toggles the AI availability checkbox without saving**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** Focus Enable AI Coaching Ecosystem and press Space twice.
- **Expected.** The checkbox changes state and returns to its original state.
- **Evidence.** Record the resulting focus, control state or visible feedback for space toggles the ai availability checkbox without saving.

**[49-39](http://localhost:3105/test-guide/session?step=49-39) Keyboard switching exposes the bank account form**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** Focus and press Enter on Bank & WhatsApp Transfer.
- **Expected.** Keyboard switching exposes the bank account form.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard switching exposes the bank account form.

**[49-40](http://localhost:3105/test-guide/session?step=49-40) Keyboard switching exposes the Stripe publishable-key input**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** Focus and press Enter on Stripe Config.
- **Expected.** Keyboard switching exposes the Stripe publishable-key input.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard switching exposes the stripe publishable-key input.

**[49-41](http://localhost:3105/test-guide/session?step=49-41) An unmatched reminder history search shows an empty result**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Type an unmatched fee name and submit the History search with Enter.
- **Expected.** The delivery history reports that no reminders match.
- **Evidence.** Record the resulting focus, control state or visible feedback for an unmatched reminder history search shows an empty result.

**[49-42](http://localhost:3105/test-guide/session?step=49-42) Keyboard connection check reports that simulation is ready**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Focus and press Enter on Check connection.
- **Expected.** Keyboard connection check reports that simulation is ready.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard connection check reports that simulation is ready.

**[49-43](http://localhost:3105/test-guide/session?step=49-43) Invalid WhatsApp template characters are rejected in the form**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Enter spaces and capital letters into Template name and inspect its validation state.
- **Expected.** The template input reports a pattern mismatch.
- **Evidence.** Record the resulting focus, control state or visible feedback for invalid whatsapp template characters are rejected in the form.

**[49-44](http://localhost:3105/test-guide/session?step=49-44) An unsaved reminder template change disables test delivery**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Change Template name and inspect the test-send button without saving.
- **Expected.** Send test message is disabled while the template is unsaved.
- **Evidence.** Record the resulting focus, control state or visible feedback for an unsaved reminder template change disables test delivery.

**[49-45](http://localhost:3105/test-guide/session?step=49-45) Keyboard expansion reveals the provider template setup instructions**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Focus the WhatsApp template setup summary and press Enter.
- **Expected.** The instructions expand and show the template-variable guidance.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard expansion reveals the provider template setup instructions.

**[49-46](http://localhost:3105/test-guide/session?step=49-46) A reminder schedule edit is saved and persists across a reload**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Toggle the first reminder stage and save, reload to verify the new state, then restore the original choice.
- **Expected.** The settings status announces the save, the changed stage persists, and the prior setting is restored.
- **Evidence.** Record the resulting focus, control state or visible feedback for a reminder schedule edit is saved and persists across a reload.

**[49-47](http://localhost:3105/test-guide/session?step=49-47) The reminders switch exposes its keyboard state before saving**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Focus Enable automatic reminders and press Space twice without saving.
- **Expected.** The switch changes state and then returns to its original state.
- **Evidence.** Record the resulting focus, control state or visible feedback for the reminders switch exposes its keyboard state before saving.

**[49-48](http://localhost:3105/test-guide/session?step=49-48) A pending connection request prevents duplicate clicks and then announces results**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Pause Check connection in the browser, inspect the disabled control, and release the response.
- **Expected.** Check connection disables while the simulated request is pending and becomes available after status appears.
- **Evidence.** Record the resulting focus, control state or visible feedback for a pending connection request prevents duplicate clicks and then announces results.


### Module 50 — Shared navigation, focus and feedback UI

**[50-1](http://localhost:3105/test-guide/session?step=50-1) Escape restores focus to the public navigation menu**

- **Role and start.** Guest at `/`.
- **Action.** Open Open navigation menu with the keyboard, press Escape, and inspect focus.
- **Expected.** The dialog closes and focus returns to Open navigation menu.
- **Evidence.** Record the resulting focus, control state or visible feedback for escape restores focus to the public navigation menu.

**[50-2](http://localhost:3105/test-guide/session?step=50-2) Keyboard activation of Close collapses the Student menu**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open the mobile menu, focus its Close button, and press Enter.
- **Expected.** The drawer disappears and the menu trigger announces aria-expanded=false.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard activation of close collapses the student menu.

**[50-3](http://localhost:3105/test-guide/session?step=50-3) Keyboard activation of Close collapses the Coach menu**

- **Role and start.** Coach at `/coach`.
- **Action.** Open the mobile menu, focus its Close button, and press Enter.
- **Expected.** The drawer disappears and the menu trigger announces aria-expanded=false.
- **Evidence.** Record the resulting focus, control state or visible feedback for keyboard activation of close collapses the coach menu.

**[50-4](http://localhost:3105/test-guide/session?step=50-4) Reverse Tab wraps focus within the public navigation drawer**

- **Role and start.** Guest at `/`.
- **Action.** Open the drawer, focus its first control, and press Shift+Tab.
- **Expected.** Focus moves to the last control inside the drawer.
- **Evidence.** Record the resulting focus, control state or visible feedback for reverse tab wraps focus within the public navigation drawer.

**[50-5](http://localhost:3105/test-guide/session?step=50-5) Reverse Tab wraps focus within the Student navigation drawer**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open the drawer, focus its first control, and press Shift+Tab.
- **Expected.** Focus moves to the last control inside the drawer.
- **Evidence.** Record the resulting focus, control state or visible feedback for reverse tab wraps focus within the student navigation drawer.

**[50-6](http://localhost:3105/test-guide/session?step=50-6) Reverse Tab wraps focus within the Coach navigation drawer**

- **Role and start.** Coach at `/coach`.
- **Action.** Open the drawer, focus its first control, and press Shift+Tab.
- **Expected.** Focus moves to the last control inside the drawer.
- **Evidence.** Record the resulting focus, control state or visible feedback for reverse tab wraps focus within the coach navigation drawer.

**[50-7](http://localhost:3105/test-guide/session?step=50-7) Command search transfers focus to the query**

- **Role and start.** Guest at `/`.
- **Action.** Open command search and inspect focus before typing.
- **Expected.** The search input receives focus automatically.
- **Evidence.** Record the resulting focus, control state or visible feedback for command search transfers focus to the query.

**[50-8](http://localhost:3105/test-guide/session?step=50-8) Escape closes the command palette**

- **Role and start.** Guest at `/`.
- **Action.** Open command search, type a query, then press Escape.
- **Expected.** The command input disappears.
- **Evidence.** Record the resulting focus, control state or visible feedback for escape closes the command palette.

**[50-9](http://localhost:3105/test-guide/session?step=50-9) The public site remembers a keyboard-selected theme**

- **Role and start.** Guest at `/`.
- **Action.** Focus the theme control, press Enter, and reload the page.
- **Expected.** The selected color mode survives reload and can be switched back.
- **Evidence.** Record the resulting focus, control state or visible feedback for the public site remembers a keyboard-selected theme.

**[50-10](http://localhost:3105/test-guide/session?step=50-10) The Student dashboard remembers a keyboard-selected theme**

- **Role and start.** Student at `/dashboard`.
- **Action.** Focus the theme control, press Enter, and reload the page.
- **Expected.** The selected color mode survives reload and can be switched back.
- **Evidence.** Record the resulting focus, control state or visible feedback for the student dashboard remembers a keyboard-selected theme.

**[50-11](http://localhost:3105/test-guide/session?step=50-11) The Coach dashboard remembers a keyboard-selected theme**

- **Role and start.** Coach at `/coach`.
- **Action.** Focus the theme control, press Enter, and reload the page.
- **Expected.** The selected color mode survives reload and can be switched back.
- **Evidence.** Record the resulting focus, control state or visible feedback for the coach dashboard remembers a keyboard-selected theme.

**[50-12](http://localhost:3105/test-guide/session?step=50-12) Student notification button announces expanded and collapsed states**

- **Role and start.** Student at `/dashboard`.
- **Action.** Open Notifications with Enter and close the panel with its labeled shortcut.
- **Expected.** The bell exposes aria-expanded=true while open and false after closing.
- **Evidence.** Record the resulting focus, control state or visible feedback for student notification button announces expanded and collapsed states.

**[50-13](http://localhost:3105/test-guide/session?step=50-13) Coach notification button announces expanded and collapsed states**

- **Role and start.** Coach at `/coach`.
- **Action.** Open Notifications with Enter and close the panel with its labeled shortcut.
- **Expected.** The bell exposes aria-expanded=true while open and false after closing.
- **Evidence.** Record the resulting focus, control state or visible feedback for coach notification button announces expanded and collapsed states.

**[50-14](http://localhost:3105/test-guide/session?step=50-14) Notification loading gives way to an explicit empty state**

- **Role and start.** Student at `/dashboard`.
- **Action.** Delay the demo notification response, open the panel, then release an empty response.
- **Expected.** The panel displays Loading and then No notifications yet.
- **Evidence.** Record the resulting focus, control state or visible feedback for notification loading gives way to an explicit empty state.

**[50-15](http://localhost:3105/test-guide/session?step=50-15) Desktop Coach navigation announces the current Schedule page**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** Open Schedule and inspect its sidebar link.
- **Expected.** Desktop Coach navigation announces the current Schedule page.
- **Evidence.** Record the resulting focus, control state or visible feedback for desktop coach navigation announces the current schedule page.

**[50-16](http://localhost:3105/test-guide/session?step=50-16) Tab displays a visible focus indicator on the reminder Save settings action**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Tab forward from the last preceding control until Save settings has focus.
- **Expected.** Save settings matches the browser’s keyboard focus state and has a visible outline or ring.
- **Evidence.** Record the resulting focus, control state or visible feedback for tab displays a visible focus indicator on the reminder save settings action.


### Module 51 — Public discovery and enrollment UX

**[51-1](http://localhost:3105/test-guide/session?step=51-1) Academy home: Classes & fees exposes a descriptive name in the accessibility tree**

- **Role and start.** Guest at `/`.
- **Action.** On Academy home, locate Classes & fees. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[51-2](http://localhost:3105/test-guide/session?step=51-2) Academy home: Classes & fees has a 24px touch target on a phone**

- **Role and start.** Guest at `/`.
- **Action.** On Academy home, locate Classes & fees. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[51-3](http://localhost:3105/test-guide/session?step=51-3) Academy home: Classes & fees stays reachable past fixed bars on a short phone**

- **Role and start.** Guest at `/`.
- **Action.** On Academy home, locate Classes & fees. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[51-4](http://localhost:3105/test-guide/session?step=51-4) Academy home: Classes & fees shows a visible focus treatment for keyboard users**

- **Role and start.** Guest at `/`.
- **Action.** On Academy home, locate Classes & fees. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[51-5](http://localhost:3105/test-guide/session?step=51-5) Academy home: Classes & fees remains operable with larger text on a phone**

- **Role and start.** Guest at `/`.
- **Action.** On Academy home, locate Classes & fees. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[51-6](http://localhost:3105/test-guide/session?step=51-6) Academy home: Classes & fees gives the expected response**

- **Role and start.** Guest at `/`.
- **Action.** Activate Classes & fees on the current page.
- **Expected.** Chromium opens the local destination matching ^\/plans$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[51-7](http://localhost:3105/test-guide/session?step=51-7) Admissions inquiry: detailed message exposes a descriptive name in the accessibility tree**

- **Role and start.** Guest at `/contact`.
- **Action.** On Admissions inquiry, locate detailed message. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[51-8](http://localhost:3105/test-guide/session?step=51-8) Admissions inquiry: detailed message has a 24px touch target on a phone**

- **Role and start.** Guest at `/contact`.
- **Action.** On Admissions inquiry, locate detailed message. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[51-9](http://localhost:3105/test-guide/session?step=51-9) Admissions inquiry: detailed message stays reachable past fixed bars on a short phone**

- **Role and start.** Guest at `/contact`.
- **Action.** On Admissions inquiry, locate detailed message. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[51-10](http://localhost:3105/test-guide/session?step=51-10) Admissions inquiry: detailed message shows a visible focus treatment for keyboard users**

- **Role and start.** Guest at `/contact`.
- **Action.** On Admissions inquiry, locate detailed message. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[51-11](http://localhost:3105/test-guide/session?step=51-11) Admissions inquiry: detailed message remains operable with larger text on a phone**

- **Role and start.** Guest at `/contact`.
- **Action.** On Admissions inquiry, locate detailed message. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[51-12](http://localhost:3105/test-guide/session?step=51-12) Admissions inquiry: detailed message gives the expected response**

- **Role and start.** Guest at `/contact`.
- **Action.** Enter “Can my child try the weekend class?” in Detailed message and press Tab.
- **Expected.** Detailed message retains “Can my child try the weekend class?” after leaving the field.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[51-13](http://localhost:3105/test-guide/session?step=51-13) Course library: Browse Video Classes Instead exposes a descriptive name in the accessibility tree**

- **Role and start.** Guest at `/courses`.
- **Action.** On Course library, locate Browse Video Classes Instead. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[51-14](http://localhost:3105/test-guide/session?step=51-14) Course library: Browse Video Classes Instead has a 24px touch target on a phone**

- **Role and start.** Guest at `/courses`.
- **Action.** On Course library, locate Browse Video Classes Instead. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[51-15](http://localhost:3105/test-guide/session?step=51-15) Course library: Browse Video Classes Instead stays reachable past fixed bars on a short phone**

- **Role and start.** Guest at `/courses`.
- **Action.** On Course library, locate Browse Video Classes Instead. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[51-16](http://localhost:3105/test-guide/session?step=51-16) Course library: Browse Video Classes Instead shows a visible focus treatment for keyboard users**

- **Role and start.** Guest at `/courses`.
- **Action.** On Course library, locate Browse Video Classes Instead. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[51-17](http://localhost:3105/test-guide/session?step=51-17) Course library: Browse Video Classes Instead remains operable with larger text on a phone**

- **Role and start.** Guest at `/courses`.
- **Action.** On Course library, locate Browse Video Classes Instead. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[51-18](http://localhost:3105/test-guide/session?step=51-18) Course library: Browse Video Classes Instead gives the expected response**

- **Role and start.** Guest at `/courses`.
- **Action.** Activate Browse Video Classes Instead on the current page.
- **Expected.** Chromium opens the local destination matching ^\/video-classes$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[51-19](http://localhost:3105/test-guide/session?step=51-19) Video catalog: lesson search exposes a descriptive name in the accessibility tree**

- **Role and start.** Guest at `/video-classes`.
- **Action.** On Video catalog, locate lesson search. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[51-20](http://localhost:3105/test-guide/session?step=51-20) Video catalog: lesson search has a 24px touch target on a phone**

- **Role and start.** Guest at `/video-classes`.
- **Action.** On Video catalog, locate lesson search. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[51-21](http://localhost:3105/test-guide/session?step=51-21) Video catalog: lesson search stays reachable past fixed bars on a short phone**

- **Role and start.** Guest at `/video-classes`.
- **Action.** On Video catalog, locate lesson search. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[51-22](http://localhost:3105/test-guide/session?step=51-22) Video catalog: lesson search shows a visible focus treatment for keyboard users**

- **Role and start.** Guest at `/video-classes`.
- **Action.** On Video catalog, locate lesson search. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[51-23](http://localhost:3105/test-guide/session?step=51-23) Video catalog: lesson search remains operable with larger text on a phone**

- **Role and start.** Guest at `/video-classes`.
- **Action.** On Video catalog, locate lesson search. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[51-24](http://localhost:3105/test-guide/session?step=51-24) Video catalog: lesson search gives the expected response**

- **Role and start.** Guest at `/video-classes`.
- **Action.** Enter “Endgame” in Lesson search and press Tab.
- **Expected.** Lesson search retains “Endgame” after leaving the field.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[51-25](http://localhost:3105/test-guide/session?step=51-25) Branch footer: Daily Puzzle & Tactics exposes a descriptive name in the accessibility tree**

- **Role and start.** Guest at `/branches`.
- **Action.** On Branch footer, locate Daily Puzzle & Tactics. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[51-26](http://localhost:3105/test-guide/session?step=51-26) Branch footer: Daily Puzzle & Tactics has a 24px touch target on a phone**

- **Role and start.** Guest at `/branches`.
- **Action.** On Branch footer, locate Daily Puzzle & Tactics. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[51-27](http://localhost:3105/test-guide/session?step=51-27) Branch footer: Daily Puzzle & Tactics stays reachable past fixed bars on a short phone**

- **Role and start.** Guest at `/branches`.
- **Action.** On Branch footer, locate Daily Puzzle & Tactics. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[51-28](http://localhost:3105/test-guide/session?step=51-28) Branch footer: Daily Puzzle & Tactics shows a visible focus treatment for keyboard users**

- **Role and start.** Guest at `/branches`.
- **Action.** On Branch footer, locate Daily Puzzle & Tactics. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[51-29](http://localhost:3105/test-guide/session?step=51-29) Branch footer: Daily Puzzle & Tactics remains operable with larger text on a phone**

- **Role and start.** Guest at `/branches`.
- **Action.** On Branch footer, locate Daily Puzzle & Tactics. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[51-30](http://localhost:3105/test-guide/session?step=51-30) Branch footer: Daily Puzzle & Tactics gives the expected response**

- **Role and start.** Guest at `/branches`.
- **Action.** Activate Daily Puzzle & Tactics on the current page.
- **Expected.** Chromium opens the local destination matching ^\/puzzles$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[51-31](http://localhost:3105/test-guide/session?step=51-31) Public achievements: View all achievements exposes a descriptive name in the accessibility tree**

- **Role and start.** Guest at `/`.
- **Action.** On Public achievements, locate View all achievements. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[51-32](http://localhost:3105/test-guide/session?step=51-32) Public achievements: View all achievements has a 24px touch target on a phone**

- **Role and start.** Guest at `/`.
- **Action.** On Public achievements, locate View all achievements. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[51-33](http://localhost:3105/test-guide/session?step=51-33) Public achievements: View all achievements stays reachable past fixed bars on a short phone**

- **Role and start.** Guest at `/`.
- **Action.** On Public achievements, locate View all achievements. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[51-34](http://localhost:3105/test-guide/session?step=51-34) Public achievements: View all achievements shows a visible focus treatment for keyboard users**

- **Role and start.** Guest at `/`.
- **Action.** On Public achievements, locate View all achievements. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[51-35](http://localhost:3105/test-guide/session?step=51-35) Public achievements: View all achievements remains operable with larger text on a phone**

- **Role and start.** Guest at `/`.
- **Action.** On Public achievements, locate View all achievements. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[51-36](http://localhost:3105/test-guide/session?step=51-36) Public achievements: View all achievements gives the expected response**

- **Role and start.** Guest at `/`.
- **Action.** Activate View all achievements on the current page.
- **Expected.** Chromium opens the local destination matching ^\/achievements$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[51-37](http://localhost:3105/test-guide/session?step=51-37) Guest sign-in: Play chess exposes a descriptive name in the accessibility tree**

- **Role and start.** Guest at `/`.
- **Action.** On Guest sign-in, locate Play chess. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[51-38](http://localhost:3105/test-guide/session?step=51-38) Guest sign-in: Play chess has a 24px touch target on a phone**

- **Role and start.** Guest at `/`.
- **Action.** On Guest sign-in, locate Play chess. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[51-39](http://localhost:3105/test-guide/session?step=51-39) Guest sign-in: Play chess stays reachable past fixed bars on a short phone**

- **Role and start.** Guest at `/`.
- **Action.** On Guest sign-in, locate Play chess. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[51-40](http://localhost:3105/test-guide/session?step=51-40) Guest sign-in: Play chess shows a visible focus treatment for keyboard users**

- **Role and start.** Guest at `/`.
- **Action.** On Guest sign-in, locate Play chess. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[51-41](http://localhost:3105/test-guide/session?step=51-41) Guest sign-in: Play chess remains operable with larger text on a phone**

- **Role and start.** Guest at `/`.
- **Action.** On Guest sign-in, locate Play chess. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[51-42](http://localhost:3105/test-guide/session?step=51-42) Guest sign-in: Play chess gives the expected response**

- **Role and start.** Guest at `/`.
- **Action.** Activate Play chess on the current page.
- **Expected.** Chromium opens the local destination matching ^\/login$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.


### Module 52 — Student and guardian daily task UX

**[52-1](http://localhost:3105/test-guide/session?step=52-1) Student home: Book 1-on-1 Class exposes a descriptive name in the accessibility tree**

- **Role and start.** Student at `/dashboard`.
- **Action.** On Student home, locate Book 1-on-1 Class. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[52-2](http://localhost:3105/test-guide/session?step=52-2) Student home: Book 1-on-1 Class has a 24px touch target on a phone**

- **Role and start.** Student at `/dashboard`.
- **Action.** On Student home, locate Book 1-on-1 Class. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[52-3](http://localhost:3105/test-guide/session?step=52-3) Student home: Book 1-on-1 Class stays reachable past fixed bars on a short phone**

- **Role and start.** Student at `/dashboard`.
- **Action.** On Student home, locate Book 1-on-1 Class. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[52-4](http://localhost:3105/test-guide/session?step=52-4) Student home: Book 1-on-1 Class shows a visible focus treatment for keyboard users**

- **Role and start.** Student at `/dashboard`.
- **Action.** On Student home, locate Book 1-on-1 Class. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[52-5](http://localhost:3105/test-guide/session?step=52-5) Student home: Book 1-on-1 Class remains operable with larger text on a phone**

- **Role and start.** Student at `/dashboard`.
- **Action.** On Student home, locate Book 1-on-1 Class. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[52-6](http://localhost:3105/test-guide/session?step=52-6) Student home: Book 1-on-1 Class gives the expected response**

- **Role and start.** Student at `/dashboard`.
- **Action.** Activate Book 1-on-1 Class on the current page.
- **Expected.** Chromium opens the local destination matching ^\/dashboard\/book-session$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[52-7](http://localhost:3105/test-guide/session?step=52-7) Attendance calendar: Request leave exposes a descriptive name in the accessibility tree**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** On Attendance calendar, locate Request leave. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[52-8](http://localhost:3105/test-guide/session?step=52-8) Attendance calendar: Request leave has a 24px touch target on a phone**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** On Attendance calendar, locate Request leave. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[52-9](http://localhost:3105/test-guide/session?step=52-9) Attendance calendar: Request leave stays reachable past fixed bars on a short phone**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** On Attendance calendar, locate Request leave. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[52-10](http://localhost:3105/test-guide/session?step=52-10) Attendance calendar: Request leave shows a visible focus treatment for keyboard users**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** On Attendance calendar, locate Request leave. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[52-11](http://localhost:3105/test-guide/session?step=52-11) Attendance calendar: Request leave remains operable with larger text on a phone**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** On Attendance calendar, locate Request leave. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[52-12](http://localhost:3105/test-guide/session?step=52-12) Attendance calendar: Request leave gives the expected response**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** Activate Request leave and inspect the resulting page state.
- **Expected.** The request leave dialog opens with a labeled reason field.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[52-13](http://localhost:3105/test-guide/session?step=52-13) Classroom list: Upcoming & Live exposes a descriptive name in the accessibility tree**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** On Classroom list, locate Upcoming & Live. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[52-14](http://localhost:3105/test-guide/session?step=52-14) Classroom list: Upcoming & Live has a 24px touch target on a phone**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** On Classroom list, locate Upcoming & Live. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[52-15](http://localhost:3105/test-guide/session?step=52-15) Classroom list: Upcoming & Live stays reachable past fixed bars on a short phone**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** On Classroom list, locate Upcoming & Live. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[52-16](http://localhost:3105/test-guide/session?step=52-16) Classroom list: Upcoming & Live shows a visible focus treatment for keyboard users**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** On Classroom list, locate Upcoming & Live. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[52-17](http://localhost:3105/test-guide/session?step=52-17) Classroom list: Upcoming & Live remains operable with larger text on a phone**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** On Classroom list, locate Upcoming & Live. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[52-18](http://localhost:3105/test-guide/session?step=52-18) Classroom list: Upcoming & Live gives the expected response**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** Activate Past Sessions, then select Upcoming & Live again.
- **Expected.** The Upcoming & Live filter reports its selected state.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[52-19](http://localhost:3105/test-guide/session?step=52-19) Academy quiz list: Forks and double attacks quiz exposes a descriptive name in the accessibility tree**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** On Academy quiz list, locate Forks and double attacks quiz. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[52-20](http://localhost:3105/test-guide/session?step=52-20) Academy quiz list: Forks and double attacks quiz has a 24px touch target on a phone**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** On Academy quiz list, locate Forks and double attacks quiz. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[52-21](http://localhost:3105/test-guide/session?step=52-21) Academy quiz list: Forks and double attacks quiz stays reachable past fixed bars on a short phone**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** On Academy quiz list, locate Forks and double attacks quiz. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[52-22](http://localhost:3105/test-guide/session?step=52-22) Academy quiz list: Forks and double attacks quiz shows a visible focus treatment for keyboard users**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** On Academy quiz list, locate Forks and double attacks quiz. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[52-23](http://localhost:3105/test-guide/session?step=52-23) Academy quiz list: Forks and double attacks quiz remains operable with larger text on a phone**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** On Academy quiz list, locate Forks and double attacks quiz. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[52-24](http://localhost:3105/test-guide/session?step=52-24) Academy quiz list: Forks and double attacks quiz gives the expected response**

- **Role and start.** Student at `/dashboard/quizzes`.
- **Action.** Activate Forks and double attacks quiz on the current page.
- **Expected.** Chromium opens the local destination matching ^\/dashboard\/quizzes\/[^/]+$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[52-25](http://localhost:3105/test-guide/session?step=52-25) Private class booking: Your Head Coach exposes a descriptive name in the accessibility tree**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** On Private class booking, locate Your Head Coach. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[52-26](http://localhost:3105/test-guide/session?step=52-26) Private class booking: Your Head Coach has a 24px touch target on a phone**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** On Private class booking, locate Your Head Coach. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[52-27](http://localhost:3105/test-guide/session?step=52-27) Private class booking: Your Head Coach stays reachable past fixed bars on a short phone**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** On Private class booking, locate Your Head Coach. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[52-28](http://localhost:3105/test-guide/session?step=52-28) Private class booking: Your Head Coach shows a visible focus treatment for keyboard users**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** On Private class booking, locate Your Head Coach. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[52-29](http://localhost:3105/test-guide/session?step=52-29) Private class booking: Your Head Coach remains operable with larger text on a phone**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** On Private class booking, locate Your Head Coach. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[52-30](http://localhost:3105/test-guide/session?step=52-30) Private class booking: Your Head Coach gives the expected response**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** Choose a different coach, then choose Your Head Coach for the private class.
- **Expected.** The previous coach is deselected and Your Head Coach reports that it is selected.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[52-31](http://localhost:3105/test-guide/session?step=52-31) Student fee history: Pay fee exposes a descriptive name in the accessibility tree**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** On Student fee history, locate Pay fee. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[52-32](http://localhost:3105/test-guide/session?step=52-32) Student fee history: Pay fee has a 24px touch target on a phone**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** On Student fee history, locate Pay fee. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[52-33](http://localhost:3105/test-guide/session?step=52-33) Student fee history: Pay fee stays reachable past fixed bars on a short phone**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** On Student fee history, locate Pay fee. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[52-34](http://localhost:3105/test-guide/session?step=52-34) Student fee history: Pay fee shows a visible focus treatment for keyboard users**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** On Student fee history, locate Pay fee. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[52-35](http://localhost:3105/test-guide/session?step=52-35) Student fee history: Pay fee remains operable with larger text on a phone**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** On Student fee history, locate Pay fee. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[52-36](http://localhost:3105/test-guide/session?step=52-36) Student fee history: Pay fee gives the expected response**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** Simulate an unavailable checkout response, activate Pay fee, and inspect the message near the button.
- **Expected.** The simulated checkout failure is announced as status feedback and Pay fee is available again.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[52-37](http://localhost:3105/test-guide/session?step=52-37) Linked guardian reports: Ananya Rao exposes a descriptive name in the accessibility tree**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** On Linked guardian reports, locate Ananya Rao. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[52-38](http://localhost:3105/test-guide/session?step=52-38) Linked guardian reports: Ananya Rao has a 24px touch target on a phone**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** On Linked guardian reports, locate Ananya Rao. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[52-39](http://localhost:3105/test-guide/session?step=52-39) Linked guardian reports: Ananya Rao stays reachable past fixed bars on a short phone**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** On Linked guardian reports, locate Ananya Rao. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[52-40](http://localhost:3105/test-guide/session?step=52-40) Linked guardian reports: Ananya Rao shows a visible focus treatment for keyboard users**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** On Linked guardian reports, locate Ananya Rao. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[52-41](http://localhost:3105/test-guide/session?step=52-41) Linked guardian reports: Ananya Rao remains operable with larger text on a phone**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** On Linked guardian reports, locate Ananya Rao. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[52-42](http://localhost:3105/test-guide/session?step=52-42) Linked guardian reports: Ananya Rao gives the expected response**

- **Role and start.** Guardian at `/dashboard/guardian`.
- **Action.** Activate Ananya Rao and inspect the resulting page state.
- **Expected.** The guardian report displays Ananya Rao’s heading.
- **Evidence.** Record the resulting URL, visible UI state, or field value.


### Module 53 — Coach operations UX

**[53-1](http://localhost:3105/test-guide/session?step=53-1) Coach home: Mark Attendance exposes a descriptive name in the accessibility tree**

- **Role and start.** Coach at `/coach`.
- **Action.** On Coach home, locate Mark Attendance. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[53-2](http://localhost:3105/test-guide/session?step=53-2) Coach home: Mark Attendance has a 24px touch target on a phone**

- **Role and start.** Coach at `/coach`.
- **Action.** On Coach home, locate Mark Attendance. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[53-3](http://localhost:3105/test-guide/session?step=53-3) Coach home: Mark Attendance stays reachable past fixed bars on a short phone**

- **Role and start.** Coach at `/coach`.
- **Action.** On Coach home, locate Mark Attendance. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[53-4](http://localhost:3105/test-guide/session?step=53-4) Coach home: Mark Attendance shows a visible focus treatment for keyboard users**

- **Role and start.** Coach at `/coach`.
- **Action.** On Coach home, locate Mark Attendance. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[53-5](http://localhost:3105/test-guide/session?step=53-5) Coach home: Mark Attendance remains operable with larger text on a phone**

- **Role and start.** Coach at `/coach`.
- **Action.** On Coach home, locate Mark Attendance. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[53-6](http://localhost:3105/test-guide/session?step=53-6) Coach home: Mark Attendance gives the expected response**

- **Role and start.** Coach at `/coach`.
- **Action.** Activate Mark Attendance on the current page.
- **Expected.** Chromium opens the local destination matching ^\/coach\/attendance$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[53-7](http://localhost:3105/test-guide/session?step=53-7) Student roster: roster search exposes a descriptive name in the accessibility tree**

- **Role and start.** Coach at `/coach/students`.
- **Action.** On Student roster, locate roster search. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[53-8](http://localhost:3105/test-guide/session?step=53-8) Student roster: roster search has a 24px touch target on a phone**

- **Role and start.** Coach at `/coach/students`.
- **Action.** On Student roster, locate roster search. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[53-9](http://localhost:3105/test-guide/session?step=53-9) Student roster: roster search stays reachable past fixed bars on a short phone**

- **Role and start.** Coach at `/coach/students`.
- **Action.** On Student roster, locate roster search. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[53-10](http://localhost:3105/test-guide/session?step=53-10) Student roster: roster search shows a visible focus treatment for keyboard users**

- **Role and start.** Coach at `/coach/students`.
- **Action.** On Student roster, locate roster search. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[53-11](http://localhost:3105/test-guide/session?step=53-11) Student roster: roster search remains operable with larger text on a phone**

- **Role and start.** Coach at `/coach/students`.
- **Action.** On Student roster, locate roster search. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[53-12](http://localhost:3105/test-guide/session?step=53-12) Student roster: roster search gives the expected response**

- **Role and start.** Coach at `/coach/students`.
- **Action.** Enter “Meera” in Roster search and press Tab.
- **Expected.** Roster search retains “Meera” after leaving the field.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[53-13](http://localhost:3105/test-guide/session?step=53-13) Attendance sheet: session topic exposes a descriptive name in the accessibility tree**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** On Attendance sheet, locate session topic. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[53-14](http://localhost:3105/test-guide/session?step=53-14) Attendance sheet: session topic has a 24px touch target on a phone**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** On Attendance sheet, locate session topic. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[53-15](http://localhost:3105/test-guide/session?step=53-15) Attendance sheet: session topic stays reachable past fixed bars on a short phone**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** On Attendance sheet, locate session topic. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[53-16](http://localhost:3105/test-guide/session?step=53-16) Attendance sheet: session topic shows a visible focus treatment for keyboard users**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** On Attendance sheet, locate session topic. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[53-17](http://localhost:3105/test-guide/session?step=53-17) Attendance sheet: session topic remains operable with larger text on a phone**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** On Attendance sheet, locate session topic. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[53-18](http://localhost:3105/test-guide/session?step=53-18) Attendance sheet: session topic gives the expected response**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** Enter “Rook endgame practice” in Session topic and press Tab.
- **Expected.** Session topic retains “Rook endgame practice” after leaving the field.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[53-19](http://localhost:3105/test-guide/session?step=53-19) Coach classroom list: Past Sessions exposes a descriptive name in the accessibility tree**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** On Coach classroom list, locate Past Sessions. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[53-20](http://localhost:3105/test-guide/session?step=53-20) Coach classroom list: Past Sessions has a 24px touch target on a phone**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** On Coach classroom list, locate Past Sessions. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[53-21](http://localhost:3105/test-guide/session?step=53-21) Coach classroom list: Past Sessions stays reachable past fixed bars on a short phone**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** On Coach classroom list, locate Past Sessions. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[53-22](http://localhost:3105/test-guide/session?step=53-22) Coach classroom list: Past Sessions shows a visible focus treatment for keyboard users**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** On Coach classroom list, locate Past Sessions. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[53-23](http://localhost:3105/test-guide/session?step=53-23) Coach classroom list: Past Sessions remains operable with larger text on a phone**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** On Coach classroom list, locate Past Sessions. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[53-24](http://localhost:3105/test-guide/session?step=53-24) Coach classroom list: Past Sessions gives the expected response**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** Select Past Sessions in the classroom list.
- **Expected.** Past Sessions reports that it is selected.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[53-25](http://localhost:3105/test-guide/session?step=53-25) Game review queue: Open Review exposes a descriptive name in the accessibility tree**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** On Game review queue, locate Open Review. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[53-26](http://localhost:3105/test-guide/session?step=53-26) Game review queue: Open Review has a 24px touch target on a phone**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** On Game review queue, locate Open Review. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[53-27](http://localhost:3105/test-guide/session?step=53-27) Game review queue: Open Review stays reachable past fixed bars on a short phone**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** On Game review queue, locate Open Review. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[53-28](http://localhost:3105/test-guide/session?step=53-28) Game review queue: Open Review shows a visible focus treatment for keyboard users**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** On Game review queue, locate Open Review. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[53-29](http://localhost:3105/test-guide/session?step=53-29) Game review queue: Open Review remains operable with larger text on a phone**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** On Game review queue, locate Open Review. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[53-30](http://localhost:3105/test-guide/session?step=53-30) Game review queue: Open Review gives the expected response**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** Activate Open Review on the current page.
- **Expected.** Chromium opens the local destination matching ^\/coach\/reviews\/[^/]+$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[53-31](http://localhost:3105/test-guide/session?step=53-31) Weekly timetable: Live classrooms exposes a descriptive name in the accessibility tree**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** On Weekly timetable, locate Live classrooms. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[53-32](http://localhost:3105/test-guide/session?step=53-32) Weekly timetable: Live classrooms has a 24px touch target on a phone**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** On Weekly timetable, locate Live classrooms. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[53-33](http://localhost:3105/test-guide/session?step=53-33) Weekly timetable: Live classrooms stays reachable past fixed bars on a short phone**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** On Weekly timetable, locate Live classrooms. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[53-34](http://localhost:3105/test-guide/session?step=53-34) Weekly timetable: Live classrooms shows a visible focus treatment for keyboard users**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** On Weekly timetable, locate Live classrooms. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[53-35](http://localhost:3105/test-guide/session?step=53-35) Weekly timetable: Live classrooms remains operable with larger text on a phone**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** On Weekly timetable, locate Live classrooms. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[53-36](http://localhost:3105/test-guide/session?step=53-36) Weekly timetable: Live classrooms gives the expected response**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** Activate Live classrooms on the current page.
- **Expected.** Chromium opens the local destination matching ^\/coach\/classrooms$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[53-37](http://localhost:3105/test-guide/session?step=53-37) Exhibition setup: Exhibition name exposes a descriptive name in the accessibility tree**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** On Exhibition setup, locate Exhibition name. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[53-38](http://localhost:3105/test-guide/session?step=53-38) Exhibition setup: Exhibition name has a 24px touch target on a phone**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** On Exhibition setup, locate Exhibition name. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[53-39](http://localhost:3105/test-guide/session?step=53-39) Exhibition setup: Exhibition name stays reachable past fixed bars on a short phone**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** On Exhibition setup, locate Exhibition name. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[53-40](http://localhost:3105/test-guide/session?step=53-40) Exhibition setup: Exhibition name shows a visible focus treatment for keyboard users**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** On Exhibition setup, locate Exhibition name. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[53-41](http://localhost:3105/test-guide/session?step=53-41) Exhibition setup: Exhibition name remains operable with larger text on a phone**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** On Exhibition setup, locate Exhibition name. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[53-42](http://localhost:3105/test-guide/session?step=53-42) Exhibition setup: Exhibition name gives the expected response**

- **Role and start.** Coach at `/coach/exhibitions`.
- **Action.** Enter “Weekend junior showcase” in Exhibition name and press Tab.
- **Expected.** Exhibition name retains “Weekend junior showcase” after leaving the field.
- **Evidence.** Record the resulting URL, visible UI state, or field value.


### Module 54 — Admin configuration and record UX

**[54-1](http://localhost:3105/test-guide/session?step=54-1) Admin landing: Private Bookings exposes a descriptive name in the accessibility tree**

- **Role and start.** Admin at `/admin`.
- **Action.** On Admin landing, locate Private Bookings. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[54-2](http://localhost:3105/test-guide/session?step=54-2) Admin landing: Private Bookings has a 24px touch target on a phone**

- **Role and start.** Admin at `/admin`.
- **Action.** On Admin landing, locate Private Bookings. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[54-3](http://localhost:3105/test-guide/session?step=54-3) Admin landing: Private Bookings stays reachable past fixed bars on a short phone**

- **Role and start.** Admin at `/admin`.
- **Action.** On Admin landing, locate Private Bookings. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[54-4](http://localhost:3105/test-guide/session?step=54-4) Admin landing: Private Bookings shows a visible focus treatment for keyboard users**

- **Role and start.** Admin at `/admin`.
- **Action.** On Admin landing, locate Private Bookings. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[54-5](http://localhost:3105/test-guide/session?step=54-5) Admin landing: Private Bookings remains operable with larger text on a phone**

- **Role and start.** Admin at `/admin`.
- **Action.** On Admin landing, locate Private Bookings. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[54-6](http://localhost:3105/test-guide/session?step=54-6) Admin landing: Private Bookings gives the expected response**

- **Role and start.** Admin at `/admin`.
- **Action.** Activate Private Bookings on the current page.
- **Expected.** Chromium opens the local destination matching ^\/admin\/collections\/one-on-one-sessions$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[54-7](http://localhost:3105/test-guide/session?step=54-7) Admin user directory: Search by Name exposes a descriptive name in the accessibility tree**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** On Admin user directory, locate Search by Name. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[54-8](http://localhost:3105/test-guide/session?step=54-8) Admin user directory: Search by Name has a 24px touch target on a phone**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** On Admin user directory, locate Search by Name. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[54-9](http://localhost:3105/test-guide/session?step=54-9) Admin user directory: Search by Name stays reachable past fixed bars on a short phone**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** On Admin user directory, locate Search by Name. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[54-10](http://localhost:3105/test-guide/session?step=54-10) Admin user directory: Search by Name shows a visible focus treatment for keyboard users**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** On Admin user directory, locate Search by Name. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[54-11](http://localhost:3105/test-guide/session?step=54-11) Admin user directory: Search by Name remains operable with larger text on a phone**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** On Admin user directory, locate Search by Name. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[54-12](http://localhost:3105/test-guide/session?step=54-12) Admin user directory: Search by Name gives the expected response**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** Enter “Isha” in Search by Name and press Tab.
- **Expected.** Search by Name retains “Isha” after leaving the field.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[54-13](http://localhost:3105/test-guide/session?step=54-13) New user editor: Name exposes a descriptive name in the accessibility tree**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** On New user editor, locate Name. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[54-14](http://localhost:3105/test-guide/session?step=54-14) New user editor: Name has a 24px touch target on a phone**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** On New user editor, locate Name. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[54-15](http://localhost:3105/test-guide/session?step=54-15) New user editor: Name stays reachable past fixed bars on a short phone**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** On New user editor, locate Name. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[54-16](http://localhost:3105/test-guide/session?step=54-16) New user editor: Name shows a visible focus treatment for keyboard users**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** On New user editor, locate Name. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[54-17](http://localhost:3105/test-guide/session?step=54-17) New user editor: Name remains operable with larger text on a phone**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** On New user editor, locate Name. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[54-18](http://localhost:3105/test-guide/session?step=54-18) New user editor: Name gives the expected response**

- **Role and start.** Admin at `/admin/collections/users/create`.
- **Action.** Enter “Sample learner” in Name and press Tab.
- **Expected.** Name retains “Sample learner” after leaving the field.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[54-19](http://localhost:3105/test-guide/session?step=54-19) New fee editor: Title exposes a descriptive name in the accessibility tree**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** On New fee editor, locate Title. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[54-20](http://localhost:3105/test-guide/session?step=54-20) New fee editor: Title has a 24px touch target on a phone**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** On New fee editor, locate Title. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[54-21](http://localhost:3105/test-guide/session?step=54-21) New fee editor: Title stays reachable past fixed bars on a short phone**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** On New fee editor, locate Title. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[54-22](http://localhost:3105/test-guide/session?step=54-22) New fee editor: Title shows a visible focus treatment for keyboard users**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** On New fee editor, locate Title. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[54-23](http://localhost:3105/test-guide/session?step=54-23) New fee editor: Title remains operable with larger text on a phone**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** On New fee editor, locate Title. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[54-24](http://localhost:3105/test-guide/session?step=54-24) New fee editor: Title gives the expected response**

- **Role and start.** Admin at `/admin/collections/academy-fees/create`.
- **Action.** Enter “Winter coaching preview” in Title and press Tab.
- **Expected.** Title retains “Winter coaching preview” after leaving the field.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[54-25](http://localhost:3105/test-guide/session?step=54-25) Academy AI settings: Model Identifier exposes a descriptive name in the accessibility tree**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** On Academy AI settings, locate Model Identifier. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[54-26](http://localhost:3105/test-guide/session?step=54-26) Academy AI settings: Model Identifier has a 24px touch target on a phone**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** On Academy AI settings, locate Model Identifier. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[54-27](http://localhost:3105/test-guide/session?step=54-27) Academy AI settings: Model Identifier stays reachable past fixed bars on a short phone**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** On Academy AI settings, locate Model Identifier. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[54-28](http://localhost:3105/test-guide/session?step=54-28) Academy AI settings: Model Identifier shows a visible focus treatment for keyboard users**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** On Academy AI settings, locate Model Identifier. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[54-29](http://localhost:3105/test-guide/session?step=54-29) Academy AI settings: Model Identifier remains operable with larger text on a phone**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** On Academy AI settings, locate Model Identifier. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[54-30](http://localhost:3105/test-guide/session?step=54-30) Academy AI settings: Model Identifier gives the expected response**

- **Role and start.** Admin at `/admin/globals/ai-settings`.
- **Action.** Enter “ux-preview-model” in Model Identifier and press Tab.
- **Expected.** Model Identifier retains “ux-preview-model” after leaving the field.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[54-31](http://localhost:3105/test-guide/session?step=54-31) WhatsApp fee reminders: Template language code exposes a descriptive name in the accessibility tree**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** On WhatsApp fee reminders, locate Template language code. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[54-32](http://localhost:3105/test-guide/session?step=54-32) WhatsApp fee reminders: Template language code has a 24px touch target on a phone**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** On WhatsApp fee reminders, locate Template language code. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[54-33](http://localhost:3105/test-guide/session?step=54-33) WhatsApp fee reminders: Template language code stays reachable past fixed bars on a short phone**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** On WhatsApp fee reminders, locate Template language code. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[54-34](http://localhost:3105/test-guide/session?step=54-34) WhatsApp fee reminders: Template language code shows a visible focus treatment for keyboard users**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** On WhatsApp fee reminders, locate Template language code. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[54-35](http://localhost:3105/test-guide/session?step=54-35) WhatsApp fee reminders: Template language code remains operable with larger text on a phone**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** On WhatsApp fee reminders, locate Template language code. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[54-36](http://localhost:3105/test-guide/session?step=54-36) WhatsApp fee reminders: Template language code gives the expected response**

- **Role and start.** Admin at `/admin/whatsapp-fee-reminders`.
- **Action.** Enter “en_GB” in Template language code and press Tab.
- **Expected.** Template language code retains “en_GB” after leaving the field.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[54-37](http://localhost:3105/test-guide/session?step=54-37) Payment configuration: Gateways & Currency exposes a descriptive name in the accessibility tree**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** On Payment configuration, locate Gateways & Currency. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[54-38](http://localhost:3105/test-guide/session?step=54-38) Payment configuration: Gateways & Currency has a 24px touch target on a phone**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** On Payment configuration, locate Gateways & Currency. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[54-39](http://localhost:3105/test-guide/session?step=54-39) Payment configuration: Gateways & Currency stays reachable past fixed bars on a short phone**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** On Payment configuration, locate Gateways & Currency. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[54-40](http://localhost:3105/test-guide/session?step=54-40) Payment configuration: Gateways & Currency shows a visible focus treatment for keyboard users**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** On Payment configuration, locate Gateways & Currency. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[54-41](http://localhost:3105/test-guide/session?step=54-41) Payment configuration: Gateways & Currency remains operable with larger text on a phone**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** On Payment configuration, locate Gateways & Currency. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[54-42](http://localhost:3105/test-guide/session?step=54-42) Payment configuration: Gateways & Currency gives the expected response**

- **Role and start.** Admin at `/admin/globals/payment-settings`.
- **Action.** Activate Gateways & Currency and inspect the resulting page state.
- **Expected.** The Razorpay gateway setting is displayed.
- **Evidence.** Record the resulting URL, visible UI state, or field value.


### Module 55 — Sign-in, reference and chess tool UX

**[55-1](http://localhost:3105/test-guide/session?step=55-1) Sign-in: Email Address exposes a descriptive name in the accessibility tree**

- **Role and start.** Guest at `/login`.
- **Action.** On Sign-in, locate Email Address. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[55-2](http://localhost:3105/test-guide/session?step=55-2) Sign-in: Email Address has a 24px touch target on a phone**

- **Role and start.** Guest at `/login`.
- **Action.** On Sign-in, locate Email Address. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[55-3](http://localhost:3105/test-guide/session?step=55-3) Sign-in: Email Address stays reachable past fixed bars on a short phone**

- **Role and start.** Guest at `/login`.
- **Action.** On Sign-in, locate Email Address. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[55-4](http://localhost:3105/test-guide/session?step=55-4) Sign-in: Email Address shows a visible focus treatment for keyboard users**

- **Role and start.** Guest at `/login`.
- **Action.** On Sign-in, locate Email Address. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[55-5](http://localhost:3105/test-guide/session?step=55-5) Sign-in: Email Address remains operable with larger text on a phone**

- **Role and start.** Guest at `/login`.
- **Action.** On Sign-in, locate Email Address. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[55-6](http://localhost:3105/test-guide/session?step=55-6) Sign-in: Email Address gives the expected response**

- **Role and start.** Guest at `/login`.
- **Action.** Enter “learner@example.test” in Email Address and press Tab.
- **Expected.** Email Address retains “learner@example.test” after leaving the field.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[55-7](http://localhost:3105/test-guide/session?step=55-7) Registration: Full Name exposes a descriptive name in the accessibility tree**

- **Role and start.** Guest at `/register`.
- **Action.** On Registration, locate Full Name. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[55-8](http://localhost:3105/test-guide/session?step=55-8) Registration: Full Name has a 24px touch target on a phone**

- **Role and start.** Guest at `/register`.
- **Action.** On Registration, locate Full Name. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[55-9](http://localhost:3105/test-guide/session?step=55-9) Registration: Full Name stays reachable past fixed bars on a short phone**

- **Role and start.** Guest at `/register`.
- **Action.** On Registration, locate Full Name. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[55-10](http://localhost:3105/test-guide/session?step=55-10) Registration: Full Name shows a visible focus treatment for keyboard users**

- **Role and start.** Guest at `/register`.
- **Action.** On Registration, locate Full Name. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[55-11](http://localhost:3105/test-guide/session?step=55-11) Registration: Full Name remains operable with larger text on a phone**

- **Role and start.** Guest at `/register`.
- **Action.** On Registration, locate Full Name. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[55-12](http://localhost:3105/test-guide/session?step=55-12) Registration: Full Name gives the expected response**

- **Role and start.** Guest at `/register`.
- **Action.** Enter “Sample learner” in Full Name and press Tab.
- **Expected.** Full Name retains “Sample learner” after leaving the field.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[55-13](http://localhost:3105/test-guide/session?step=55-13) Privacy policy: Back to Home exposes a descriptive name in the accessibility tree**

- **Role and start.** Guest at `/privacy`.
- **Action.** On Privacy policy, locate Back to Home. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[55-14](http://localhost:3105/test-guide/session?step=55-14) Privacy policy: Back to Home has a 24px touch target on a phone**

- **Role and start.** Guest at `/privacy`.
- **Action.** On Privacy policy, locate Back to Home. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[55-15](http://localhost:3105/test-guide/session?step=55-15) Privacy policy: Back to Home stays reachable past fixed bars on a short phone**

- **Role and start.** Guest at `/privacy`.
- **Action.** On Privacy policy, locate Back to Home. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[55-16](http://localhost:3105/test-guide/session?step=55-16) Privacy policy: Back to Home shows a visible focus treatment for keyboard users**

- **Role and start.** Guest at `/privacy`.
- **Action.** On Privacy policy, locate Back to Home. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[55-17](http://localhost:3105/test-guide/session?step=55-17) Privacy policy: Back to Home remains operable with larger text on a phone**

- **Role and start.** Guest at `/privacy`.
- **Action.** On Privacy policy, locate Back to Home. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[55-18](http://localhost:3105/test-guide/session?step=55-18) Privacy policy: Back to Home gives the expected response**

- **Role and start.** Guest at `/privacy`.
- **Action.** Activate Back to Home on the current page.
- **Expected.** Chromium opens the local destination matching ^\/$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[55-19](http://localhost:3105/test-guide/session?step=55-19) Article archive: Search Archive exposes a descriptive name in the accessibility tree**

- **Role and start.** Guest at `/posts`.
- **Action.** On Article archive, locate Search Archive. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[55-20](http://localhost:3105/test-guide/session?step=55-20) Article archive: Search Archive has a 24px touch target on a phone**

- **Role and start.** Guest at `/posts`.
- **Action.** On Article archive, locate Search Archive. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[55-21](http://localhost:3105/test-guide/session?step=55-21) Article archive: Search Archive stays reachable past fixed bars on a short phone**

- **Role and start.** Guest at `/posts`.
- **Action.** On Article archive, locate Search Archive. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[55-22](http://localhost:3105/test-guide/session?step=55-22) Article archive: Search Archive shows a visible focus treatment for keyboard users**

- **Role and start.** Guest at `/posts`.
- **Action.** On Article archive, locate Search Archive. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[55-23](http://localhost:3105/test-guide/session?step=55-23) Article archive: Search Archive remains operable with larger text on a phone**

- **Role and start.** Guest at `/posts`.
- **Action.** On Article archive, locate Search Archive. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[55-24](http://localhost:3105/test-guide/session?step=55-24) Article archive: Search Archive gives the expected response**

- **Role and start.** Guest at `/posts`.
- **Action.** Activate Search Archive on the current page.
- **Expected.** Chromium opens the local destination matching ^\/search$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[55-25](http://localhost:3105/test-guide/session?step=55-25) Academy shortcuts: Meet the team exposes a descriptive name in the accessibility tree**

- **Role and start.** Guest at `/`.
- **Action.** On Academy shortcuts, locate Meet the team. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[55-26](http://localhost:3105/test-guide/session?step=55-26) Academy shortcuts: Meet the team has a 24px touch target on a phone**

- **Role and start.** Guest at `/`.
- **Action.** On Academy shortcuts, locate Meet the team. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[55-27](http://localhost:3105/test-guide/session?step=55-27) Academy shortcuts: Meet the team stays reachable past fixed bars on a short phone**

- **Role and start.** Guest at `/`.
- **Action.** On Academy shortcuts, locate Meet the team. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[55-28](http://localhost:3105/test-guide/session?step=55-28) Academy shortcuts: Meet the team shows a visible focus treatment for keyboard users**

- **Role and start.** Guest at `/`.
- **Action.** On Academy shortcuts, locate Meet the team. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[55-29](http://localhost:3105/test-guide/session?step=55-29) Academy shortcuts: Meet the team remains operable with larger text on a phone**

- **Role and start.** Guest at `/`.
- **Action.** On Academy shortcuts, locate Meet the team. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[55-30](http://localhost:3105/test-guide/session?step=55-30) Academy shortcuts: Meet the team gives the expected response**

- **Role and start.** Guest at `/`.
- **Action.** Activate Meet the team on the current page.
- **Expected.** Chromium opens the local destination matching ^\/coaches$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[55-31](http://localhost:3105/test-guide/session?step=55-31) Academy training: Courses exposes a descriptive name in the accessibility tree**

- **Role and start.** Guest at `/`.
- **Action.** On Academy training, locate Courses. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[55-32](http://localhost:3105/test-guide/session?step=55-32) Academy training: Courses has a 24px touch target on a phone**

- **Role and start.** Guest at `/`.
- **Action.** On Academy training, locate Courses. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[55-33](http://localhost:3105/test-guide/session?step=55-33) Academy training: Courses stays reachable past fixed bars on a short phone**

- **Role and start.** Guest at `/`.
- **Action.** On Academy training, locate Courses. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[55-34](http://localhost:3105/test-guide/session?step=55-34) Academy training: Courses shows a visible focus treatment for keyboard users**

- **Role and start.** Guest at `/`.
- **Action.** On Academy training, locate Courses. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[55-35](http://localhost:3105/test-guide/session?step=55-35) Academy training: Courses remains operable with larger text on a phone**

- **Role and start.** Guest at `/`.
- **Action.** On Academy training, locate Courses. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[55-36](http://localhost:3105/test-guide/session?step=55-36) Academy training: Courses gives the expected response**

- **Role and start.** Guest at `/`.
- **Action.** Activate Courses on the current page.
- **Expected.** Chromium opens the local destination matching ^\/courses$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.

**[55-37](http://localhost:3105/test-guide/session?step=55-37) Free learner home: Tactical Puzzles exposes a descriptive name in the accessibility tree**

- **Role and start.** Free student at `/dashboard`.
- **Action.** On Free learner home, locate Tactical Puzzles. Inspect the control in Chromium’s accessibility tree.
- **Expected.** The control has an interactive role and a descriptive accessible name.
- **Evidence.** Record the role and accessible name as shown by Chromium.

**[55-38](http://localhost:3105/test-guide/session?step=55-38) Free learner home: Tactical Puzzles has a 24px touch target on a phone**

- **Role and start.** Free student at `/dashboard`.
- **Action.** On Free learner home, locate Tactical Puzzles. Open the page at 390px and measure the rendered control.
- **Expected.** The rendered hit area is at least 24 by 24 CSS pixels.
- **Evidence.** Record the control width and height in CSS pixels.

**[55-39](http://localhost:3105/test-guide/session?step=55-39) Free learner home: Tactical Puzzles stays reachable past fixed bars on a short phone**

- **Role and start.** Free student at `/dashboard`.
- **Action.** On Free learner home, locate Tactical Puzzles. At 390 × 560px, scroll to the control and test the element at its center.
- **Expected.** The control receives the hit at its center.
- **Evidence.** Record the screen coordinates and element that receives the hit.

**[55-40](http://localhost:3105/test-guide/session?step=55-40) Free learner home: Tactical Puzzles shows a visible focus treatment for keyboard users**

- **Role and start.** Free student at `/dashboard`.
- **Action.** On Free learner home, locate Tactical Puzzles. Use keyboard focus and compare the control’s displayed styles before and after focus.
- **Expected.** Keyboard focus produces a visible outline, ring, border, or background change.
- **Evidence.** Record which displayed focus treatment changed.

**[55-41](http://localhost:3105/test-guide/session?step=55-41) Free learner home: Tactical Puzzles remains operable with larger text on a phone**

- **Role and start.** Free student at `/dashboard`.
- **Action.** On Free learner home, locate Tactical Puzzles. At 390px, increase the document’s root text size to 125%, then scroll to the control.
- **Expected.** The control fits within the viewport and its center can still be reached.
- **Evidence.** Record the larger-text setting and horizontal control bounds.

**[55-42](http://localhost:3105/test-guide/session?step=55-42) Free learner home: Tactical Puzzles gives the expected response**

- **Role and start.** Free student at `/dashboard`.
- **Action.** Activate Tactical Puzzles on the current page.
- **Expected.** Chromium opens the local destination matching ^\/puzzles$.
- **Evidence.** Record the resulting URL, visible UI state, or field value.


### Module 56 — LocalDB Coach attendance and sync

**[56-1](http://localhost:3106/test-guide/session?step=56-1) A warm attendance roster loads while the network is unavailable**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** At 1280px, open /coach/attendance. Load attendance, block the batch request, and reload.
- **Expected.** Assigned batch options still arrive from the cached roster.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[56-2](http://localhost:3106/test-guide/session?step=56-2) Cached rosters omit student email addresses**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** At 1280px, open /coach/attendance. Open a roster and inspect its browser snapshot.
- **Expected.** The roster snapshot contains display names and IDs without contact email.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[56-3](http://localhost:3106/test-guide/session?step=56-3) Offline attendance remains queued at 1280px**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** At 1280px, open /coach/attendance. Load an assigned roster, go offline, and save marks.
- **Expected.** Attendance shows Pending sync and stores a queued operation for the coach.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[56-4](http://localhost:3106/test-guide/session?step=56-4) Offline attendance remains queued at 390px**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** At 390px, open /coach/attendance. Load an assigned roster, go offline, and save marks.
- **Expected.** Attendance shows Pending sync and stores a queued operation for the coach.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[56-5](http://localhost:3106/test-guide/session?step=56-5) A failed sync preserves the operation across a reload**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** At 1280px, open /coach/attendance. Reject the attendance upload, capture its ID, and reload the page.
- **Expected.** The same queued operation remains available after reload.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[56-6](http://localhost:3106/test-guide/session?step=56-6) Sync now retries after a temporary server failure**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** At 1280px, open /coach/attendance. Capture a failed upload, release the network failure, and choose Sync now.
- **Expected.** The queued operation is removed after the real server acknowledges it.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[56-7](http://localhost:3106/test-guide/session?step=56-7) Replaying a confirmed attendance operation reuses its receipt**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** At 1280px, open /coach/attendance. Submit the same queued operation twice in the coach browser session.
- **Expected.** Both responses identify one session and the second identifies a replay.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[56-8](http://localhost:3106/test-guide/session?step=56-8) Two simultaneous attendance uploads converge on one session**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** At 1280px, open /coach/attendance. Send a single operation from concurrent requests, then retry an interrupted request.
- **Expected.** Reconciliation returns one session ID for both attempts.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[56-9](http://localhost:3106/test-guide/session?step=56-9) A stale second edit is stopped before overwriting attendance**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** At 1280px, open /coach/attendance. Save a session, then send a different operation based on the original empty version.
- **Expected.** The second operation receives HTTP 409 and the confirmed topic remains.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[56-10](http://localhost:3106/test-guide/session?step=56-10) Queued operations from a different account are rejected**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** At 1280px, open /coach/attendance. Send a queued operation with a different owner from the signed-in Coach session.
- **Expected.** The server rejects the mismatched owner and creates no attendance.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[56-11](http://localhost:3106/test-guide/session?step=56-11) Attendance outside the assigned batch is rejected**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** At 1280px, open /coach/attendance. Attempt to sync attendance for a batch outside the coach’s assignments.
- **Expected.** The server returns Forbidden for the unavailable batch.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[56-12](http://localhost:3106/test-guide/session?step=56-12) Synced attendance reaches the Student session**

- **Role and start.** Coach at `/coach/attendance`.
- **Action.** At 1280px, open /coach/attendance. Save an assigned student’s attendance, then open Student Attendance in a separate browser session.
- **Expected.** The Student attendance response includes the confirmed session date and mark.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.


### Module 57 — LocalDB student and coach drafts

**[57-1](http://localhost:3106/test-guide/session?step=57-1) Student homework answer survives refresh**

- **Role and start.** Student at `/dashboard`.
- **Action.** At 1280px, open /dashboard. Type a draft, reload the page, and reopen the same editor.
- **Expected.** The draft text is restored to the same editor.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[57-2](http://localhost:3106/test-guide/session?step=57-2) Student homework answer can be discarded**

- **Role and start.** Student at `/dashboard`.
- **Action.** At 390px, open /dashboard. Save a device draft and activate Discard device draft in its editor.
- **Expected.** The saved copy is removed from device storage.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[57-3](http://localhost:3106/test-guide/session?step=57-3) Student homework answer stays a draft while offline**

- **Role and start.** Student at `/dashboard`.
- **Action.** At 1280px, open /dashboard. Disconnect the browser and enter text without submitting the editor.
- **Expected.** The device stores the draft without sending a server write.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[57-4](http://localhost:3106/test-guide/session?step=57-4) Submitted homework reaches the Coach and clears the device draft**

- **Role and start.** Student at `/dashboard`.
- **Action.** At 1280px, open /dashboard. Submit a disposable homework answer and open the Coach Homework Tracker in a separate session.
- **Expected.** The Coach sees the confirmed answer and the Student draft is cleared.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[57-5](http://localhost:3106/test-guide/session?step=57-5) Coach homework assignment survives refresh**

- **Role and start.** Coach at `/coach/students`.
- **Action.** At 1280px, open /coach/students. Type a draft, reload the page, and reopen the same editor.
- **Expected.** The draft text is restored to the same editor.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[57-6](http://localhost:3106/test-guide/session?step=57-6) Coach homework assignment can be discarded**

- **Role and start.** Coach at `/coach/students`.
- **Action.** At 390px, open /coach/students. Save a device draft and activate Discard device draft in its editor.
- **Expected.** The saved copy is removed from device storage.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[57-7](http://localhost:3106/test-guide/session?step=57-7) Coach homework assignment stays a draft while offline**

- **Role and start.** Coach at `/coach/students`.
- **Action.** At 1280px, open /coach/students. Disconnect the browser and enter text without submitting the editor.
- **Expected.** The device stores the draft without sending a server write.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[57-8](http://localhost:3106/test-guide/session?step=57-8) Coach homework assignment has an owner-scoped draft key**

- **Role and start.** Coach at `/coach/students`.
- **Action.** At 1280px, open /coach/students. Save an assignment draft and inspect the storage key and owner.
- **Expected.** One private record belongs to the current Coach and the assignment editor.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[57-9](http://localhost:3106/test-guide/session?step=57-9) Coach game review feedback survives refresh**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** At 1280px, open /coach/reviews. Type a draft, reload the page, and reopen the same editor.
- **Expected.** The draft text is restored to the same editor.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[57-10](http://localhost:3106/test-guide/session?step=57-10) Coach game review feedback can be discarded**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** At 390px, open /coach/reviews. Save a device draft and activate Discard device draft in its editor.
- **Expected.** The saved copy is removed from device storage.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[57-11](http://localhost:3106/test-guide/session?step=57-11) Coach game review feedback stays a draft while offline**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** At 1280px, open /coach/reviews. Disconnect the browser and enter text without submitting the editor.
- **Expected.** The device stores the draft without sending a server write.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[57-12](http://localhost:3106/test-guide/session?step=57-12) Published game feedback reaches the Student and clears the device draft**

- **Role and start.** Coach at `/coach/reviews`.
- **Action.** At 1280px, open /coach/reviews. Publish a disposable review and open the Student dashboard in a separate session.
- **Expected.** The Student can read the confirmed Coach feedback and the device draft is cleared.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.


### Module 58 — LocalDB shared devices and confirmations

**[58-1](http://localhost:3106/test-guide/session?step=58-1) Keep working preserves a draft before sign-out**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** At 1280px, open /dashboard/book-session. Type coaching goals, open Sign out, then choose Keep working.
- **Expected.** Sign out warns about the draft and Keep working preserves it.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[58-2](http://localhost:3106/test-guide/session?step=58-2) An expired private snapshot is hidden during a network failure**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** At 390px, open /dashboard/classrooms. Age a loaded classroom snapshot beyond 24 hours, then block refresh and reload.
- **Expected.** The classroom page shows a refresh error and does not display the expired snapshot.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[58-3](http://localhost:3106/test-guide/session?step=58-3) Discard and sign out clears private work**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** At 1280px, open /dashboard/book-session. Create a booking draft, then choose Discard and sign out.
- **Expected.** The browser opens sign-in and clears the account’s private draft.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[58-4](http://localhost:3106/test-guide/session?step=58-4) Failed sign-out keeps recoverable device work**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** At 1280px, open /dashboard/book-session. Reject the logout request and confirm discard.
- **Expected.** The failed logout leaves the draft accessible in the current session.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[58-5](http://localhost:3106/test-guide/session?step=58-5) Sign-out also leaves the dashboard in a second tab**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** At 1280px, open /dashboard/book-session. Open two tabs in the same account, then confirm sign-out from the first tab.
- **Expected.** The second tab returns to sign-in too.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[58-6](http://localhost:3106/test-guide/session?step=58-6) A second student does not recover the first student’s draft**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** At 1280px, open /dashboard/book-session. Save coaching goals, switch to the free account in the same browser, and open the editor.
- **Expected.** The second student never sees the original goals.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[58-7](http://localhost:3106/test-guide/session?step=58-7) Unavailable storage leaves the booking editor usable**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** At 1280px, open /dashboard/book-session. Disable IndexedDB for a fresh tab and enter goals in the booking form.
- **Expected.** The form displays a device-storage notice and keeps the in-memory text.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[58-8](http://localhost:3106/test-guide/session?step=58-8) Fee checkout shows pending until the server responds**

- **Role and start.** Student at `/dashboard/fees`.
- **Action.** At 1280px, open /dashboard/fees. Pause the fee checkout response after Pay fee, then release a simulated error.
- **Expected.** The UI shows Opening checkout, then the server error and an enabled Pay fee action.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[58-9](http://localhost:3106/test-guide/session?step=58-9) Booking cancellation restores goals without confirming a booking**

- **Role and start.** Student at `/dashboard/book-session?payment=cancelled`.
- **Action.** At 1280px, open /dashboard/book-session?payment=cancelled. Save goals, reopen the cancelled checkout return, and inspect its status.
- **Expected.** The draft is still available and the page indicates checkout cancellation.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[58-10](http://localhost:3106/test-guide/session?step=58-10) A Student cannot open Coach schedule summaries**

- **Role and start.** Student at `/dashboard`.
- **Action.** At 1280px, open /dashboard. Request the Coach schedule summary while signed in as a Student.
- **Expected.** The server returns Forbidden and supplies no roster data.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.


### Module 59 — Cached dashboard, schedule and classroom views

**[59-1](http://localhost:3106/test-guide/session?step=59-1) Student classrooms displays the last update while refresh is unavailable**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** At 390px, open /dashboard/classrooms. Load the view, block the summary request, and reload.
- **Expected.** The cached view shows Last updated without losing its authorized summary.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[59-2](http://localhost:3106/test-guide/session?step=59-2) Student classrooms replaces cached rows with an empty successful refresh**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** At 1280px, open /dashboard/classrooms. Warm the cache, then return an empty authorized response.
- **Expected.** The empty state replaces cached rows and becomes the current snapshot.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[59-3](http://localhost:3106/test-guide/session?step=59-3) Student classrooms clears a cache after loss of access**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** At 1280px, open /dashboard/classrooms. Warm the cache and return Forbidden for the refreshed view.
- **Expected.** The dashboard removes the previous snapshot and shows the refresh error.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[59-4](http://localhost:3106/test-guide/session?step=59-4) Student classrooms cache excludes connection details**

- **Role and start.** Student at `/dashboard/classrooms`.
- **Action.** At 1280px, open /dashboard/classrooms. Load a current view and inspect the stored summary.
- **Expected.** No meeting URL, access token, or email appears in the browser snapshot.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[59-5](http://localhost:3106/test-guide/session?step=59-5) Coach classrooms displays the last update while refresh is unavailable**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** At 390px, open /coach/classrooms. Load the view, block the summary request, and reload.
- **Expected.** The cached view shows Last updated without losing its authorized summary.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[59-6](http://localhost:3106/test-guide/session?step=59-6) Coach classrooms replaces cached rows with an empty successful refresh**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** At 1280px, open /coach/classrooms. Warm the cache, then return an empty authorized response.
- **Expected.** The empty state replaces cached rows and becomes the current snapshot.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[59-7](http://localhost:3106/test-guide/session?step=59-7) Coach classrooms clears a cache after loss of access**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** At 1280px, open /coach/classrooms. Warm the cache and return Forbidden for the refreshed view.
- **Expected.** The dashboard removes the previous snapshot and shows the refresh error.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[59-8](http://localhost:3106/test-guide/session?step=59-8) Coach classrooms cache excludes connection details**

- **Role and start.** Coach at `/coach/classrooms`.
- **Action.** At 1280px, open /coach/classrooms. Load a current view and inspect the stored summary.
- **Expected.** No meeting URL, access token, or email appears in the browser snapshot.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[59-9](http://localhost:3106/test-guide/session?step=59-9) Coach schedule displays the last update while refresh is unavailable**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** At 390px, open /coach/schedule. Load the view, block the summary request, and reload.
- **Expected.** The cached view shows Last updated without losing its authorized summary.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[59-10](http://localhost:3106/test-guide/session?step=59-10) Coach schedule replaces cached rows with an empty successful refresh**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** At 1280px, open /coach/schedule. Warm the cache, then return an empty authorized response.
- **Expected.** The empty state replaces cached rows and becomes the current snapshot.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[59-11](http://localhost:3106/test-guide/session?step=59-11) Coach schedule clears a cache after loss of access**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** At 1280px, open /coach/schedule. Warm the cache and return Forbidden for the refreshed view.
- **Expected.** The dashboard removes the previous snapshot and shows the refresh error.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[59-12](http://localhost:3106/test-guide/session?step=59-12) Coach schedule cache excludes connection details**

- **Role and start.** Coach at `/coach/schedule`.
- **Action.** At 1280px, open /coach/schedule. Load a current view and inspect the stored summary.
- **Expected.** No meeting URL, access token, or email appears in the browser snapshot.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.


### Module 60 — Lesson resume and additional LocalDB forms

**[60-1](http://localhost:3106/test-guide/session?step=60-1) Coaching goals survive refresh at 1280px**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** At 1280px, open /dashboard/book-session. Type goals and reload without booking.
- **Expected.** Coaching goals are restored without a reserved time.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[60-2](http://localhost:3106/test-guide/session?step=60-2) Leave reason survives refresh at 1280px**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** At 1280px, open /dashboard/attendance. Open Request leave, enter a reason, close the page, then reopen the form.
- **Expected.** The leave reason is restored as a draft.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[60-3](http://localhost:3106/test-guide/session?step=60-3) An authorized lesson appears on Student home at 1280px**

- **Role and start.** Student at `/video-classes`.
- **Action.** At 1280px, open /video-classes. Open the published playback demo, then return to Student home.
- **Expected.** The dashboard offers to resume the exact lesson.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[60-4](http://localhost:3106/test-guide/session?step=60-4) Coaching goals survive refresh at 390px**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** At 390px, open /dashboard/book-session. Type goals and reload without booking.
- **Expected.** Coaching goals are restored without a reserved time.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[60-5](http://localhost:3106/test-guide/session?step=60-5) Leave reason survives refresh at 390px**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** At 390px, open /dashboard/attendance. Open Request leave, enter a reason, close the page, then reopen the form.
- **Expected.** The leave reason is restored as a draft.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[60-6](http://localhost:3106/test-guide/session?step=60-6) An authorized lesson appears on Student home at 390px**

- **Role and start.** Student at `/video-classes`.
- **Action.** At 390px, open /video-classes. Open the published playback demo, then return to Student home.
- **Expected.** The dashboard offers to resume the exact lesson.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[60-7](http://localhost:3106/test-guide/session?step=60-7) Discard coaching goals leaves a fresh form**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** At 1280px, open /dashboard/book-session. Save and discard a booking draft, then reload.
- **Expected.** The coaching goals field is empty after reload.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[60-8](http://localhost:3106/test-guide/session?step=60-8) Leave request failure preserves reason and date**

- **Role and start.** Student at `/dashboard/attendance`.
- **Action.** At 1280px, open /dashboard/attendance. Enter a valid leave date and reason, then simulate the server rejecting the request.
- **Expected.** The form displays the error and keeps the unfinished draft.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[60-9](http://localhost:3106/test-guide/session?step=60-9) The native player offers the last playback position**

- **Role and start.** Student at `/video-classes`.
- **Action.** At 1280px, open /video-classes. Seek in the authorized demo clip, reload the lesson, and inspect Resume.
- **Expected.** The video player offers to resume at the saved timestamp.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[60-10](http://localhost:3106/test-guide/session?step=60-10) A locked lesson never offers a stored playback position**

- **Role and start.** Free student at `/video-classes`.
- **Action.** At 1280px, open /video-classes. Open the advanced playback demo as a free learner.
- **Expected.** The locked lesson offers no resume action or full native player.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[60-11](http://localhost:3106/test-guide/session?step=60-11) Guest playback does not create Student resume data**

- **Role and start.** Guest at `/video-classes`.
- **Action.** At 1280px, open /video-classes. Open the free playback demo as a guest and inspect device storage.
- **Expected.** No private last-lesson or position keys are created.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[60-12](http://localhost:3106/test-guide/session?step=60-12) Optional game notes resume without saving booking details**

- **Role and start.** Student at `/dashboard/book-session`.
- **Action.** At 1280px, open /dashboard/book-session. Enter the optional PGN, reload, and inspect the device draft fields.
- **Expected.** The PGN is restored without writing a time, payment details, or slot selection.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.


### Module 61 — Notifications, public chess and returning to lists

**[61-1](http://localhost:3106/test-guide/session?step=61-1) student notification count updates before acknowledgement**

- **Role and start.** Student at `/dashboard`.
- **Action.** At 1280px, open /dashboard. Delay the mark-read response and select Mark all read.
- **Expected.** The unread badge clears while the request is pending.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[61-2](http://localhost:3106/test-guide/session?step=61-2) student notification count rolls back after failure**

- **Role and start.** Student at `/dashboard`.
- **Action.** At 390px, open /dashboard. Mark a sample notification read and simulate a failed response.
- **Expected.** The unread count returns and the panel offers Retry.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[61-3](http://localhost:3106/test-guide/session?step=61-3) student notification Retry reconciles the badge**

- **Role and start.** Student at `/dashboard`.
- **Action.** At 1280px, open /dashboard. Simulate a failed mark-read request and activate Retry.
- **Expected.** A successful retry clears the badge and failure message.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[61-4](http://localhost:3106/test-guide/session?step=61-4) coach notification count updates before acknowledgement**

- **Role and start.** Coach at `/coach`.
- **Action.** At 1280px, open /coach. Delay the mark-read response and select Mark all read.
- **Expected.** The unread badge clears while the request is pending.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[61-5](http://localhost:3106/test-guide/session?step=61-5) coach notification count rolls back after failure**

- **Role and start.** Coach at `/coach`.
- **Action.** At 390px, open /coach. Mark a sample notification read and simulate a failed response.
- **Expected.** The unread count returns and the panel offers Retry.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[61-6](http://localhost:3106/test-guide/session?step=61-6) coach notification Retry reconciles the badge**

- **Role and start.** Coach at `/coach`.
- **Action.** At 1280px, open /coach. Simulate a failed mark-read request and activate Retry.
- **Expected.** A successful retry clears the badge and failure message.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[61-7](http://localhost:3106/test-guide/session?step=61-7) Video search stays in the URL and restores on reload**

- **Role and start.** Guest at `/video-classes`.
- **Action.** At 1280px, open /video-classes. Search for Endgame in the public video list, then reload.
- **Expected.** The query appears in the URL and repopulates the field.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[61-8](http://localhost:3106/test-guide/session?step=61-8) Video category is restored from a shareable URL**

- **Role and start.** Guest at `/video-classes`.
- **Action.** At 390px, open /video-classes. Select Tactics, reload, and inspect the search URL.
- **Expected.** The Tactics selection remains in the page URL after reload.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[61-9](http://localhost:3106/test-guide/session?step=61-9) Admin sorting survives navigation and Back**

- **Role and start.** Admin at `/admin/collections/users`.
- **Action.** At 1280px, open /admin/collections/users. Sort the user list by Name, open a user, and use browser Back.
- **Expected.** The browser returns to the sorted Users URL.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[61-10](http://localhost:3106/test-guide/session?step=61-10) Previously loaded public games remain visible offline**

- **Role and start.** Guest at `/games`.
- **Action.** At 1280px, open /games. Load the Games archive and disconnect this tab.
- **Expected.** The archive identifies its previously loaded games and still lists tournament games.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[61-11](http://localhost:3106/test-guide/session?step=61-11) A previously loaded puzzle date has an offline preview**

- **Role and start.** Guest at `/puzzles`.
- **Action.** At 1280px, open /puzzles. Load a published puzzle, disconnect, select another date, then return to the original date.
- **Expected.** The original date shows a saved board preview.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.

**[61-12](http://localhost:3106/test-guide/session?step=61-12) An uncached puzzle date explains the offline limit**

- **Role and start.** Guest at `/puzzles`.
- **Action.** At 390px, open /puzzles. Disconnect and choose an old puzzle date that was never loaded.
- **Expected.** The interface shows that this date has no saved preview.
- **Evidence.** Record the device feedback, the affected record state, and whether the server acknowledged the change.


### Module 62 — Admin student membership and fee audit

**[62-1](http://localhost:3105/test-guide/session?step=62-1) Admin can find the student fee report from the dashboard and sidebar**

- **Role and start.** Admin at `/admin`.
- **Action.** Open Admin, find Student Memberships & Fees in Management shortcuts and Academy operations, and open the report.
- **Expected.** Both links point to the same report and the report opens.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-2](http://localhost:3105/test-guide/session?step=62-2) An active plan and two fee states can appear together**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** Open an active Intermediate student who has one paid fee and one outstanding fee.
- **Expected.** The row shows Intermediate, Active plan, one paid fee and one outstanding fee.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-3](http://localhost:3105/test-guide/session?step=62-3) An email search can be submitted from the keyboard**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** Enter a student’s full email and press Enter in the search field.
- **Expected.** The email search keeps its value and shows the matching student only.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-4](http://localhost:3105/test-guide/session?step=62-4) The paid fee link opens the matching ledger record**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** Select a paid academy fee from the student result.
- **Expected.** The link points to the same student fee record in Payload.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-5](http://localhost:3105/test-guide/session?step=62-5) A fee due today is outstanding without being overdue**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** Compare a fee due today, tomorrow, and yesterday using the academy date.
- **Expected.** All three are outstanding and only yesterday’s fee is overdue.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-6](http://localhost:3105/test-guide/session?step=62-6) A waived fee does not add a payment or a balance**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** Open a student whose only fee was waived, then choose Has paid fees.
- **Expected.** The waived record is excluded from the fee totals and the paid filter.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-7](http://localhost:3105/test-guide/session?step=62-7) A free student can have a paid academy fee**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** Create a paid academy fee for a student with no plan and select Free and Has paid fees.
- **Expected.** The student remains Free with No plan and appears in the paid fee filter.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-8](http://localhost:3105/test-guide/session?step=62-8) Expired and free accounts remain separate**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** Filter a former Beginner plan with a past expiration alongside a free student.
- **Expected.** The expired filter includes the former Beginner plan and excludes the free account.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-9](http://localhost:3105/test-guide/session?step=62-9) An Admin enrollment edit moves the student to Discontinued**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** Change the disposable student’s Academy Enrollment Status in the Admin user record and reopen the report.
- **Expected.** The student moves to Discontinued while retaining the recorded Advanced plan.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-10](http://localhost:3105/test-guide/session?step=62-10) The Discontinued shortcut retains the search and clears other filters**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** Start with a matching search and conflicting plan and fee filters, then choose the Discontinued shortcut.
- **Expected.** The search remains and the discontinued student becomes visible.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-11](http://localhost:3105/test-guide/session?step=62-11) Only successful subscription payments count as membership payments**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** Compare successful membership, refunded membership, pending membership, and successful tournament payments for the same student.
- **Expected.** The latest membership payment displays the successful subscription amount only.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-12](http://localhost:3105/test-guide/session?step=62-12) The latest successful membership payment links to its receipt record**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** Create two successful subscription payments and open the latest one from the report.
- **Expected.** The row links to the newer payment record.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-13](http://localhost:3105/test-guide/session?step=62-13) Clear filters resets the form and result URL**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** Open a result with a search and conflicting filters, then choose Clear filters.
- **Expected.** The results return with blank search, all plans, and all fee statuses.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-14](http://localhost:3105/test-guide/session?step=62-14) Pagination retains the search and membership filter**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** Scope the report to 26 disposable free students and move between both result pages.
- **Expected.** Page one shows 25 results, page two shows the remaining student, and the filters persist.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-15](http://localhost:3105/test-guide/session?step=62-15) The mobile report keeps the document within the viewport**

- **Role and start.** Admin at `/admin/student-memberships`.
- **Action.** At 390px wide, focus and scroll the report results to reach the last column.
- **Expected.** The document fits the viewport and the membership payment column is reachable by keyboard.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-16](http://localhost:3105/test-guide/session?step=62-16) Guest access to the report is restricted**

- **Role and start.** Guest at `/admin/student-memberships`.
- **Action.** Open the Student Memberships & Fees URL with the designated account role.
- **Expected.** The browser redirects to /admin/login before rendering the private report.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-17](http://localhost:3105/test-guide/session?step=62-17) Student access to the report is restricted**

- **Role and start.** Student at `/admin/student-memberships`.
- **Action.** Open the Student Memberships & Fees URL with the designated account role.
- **Expected.** The browser redirects to /dashboard before rendering the private report.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.

**[62-18](http://localhost:3105/test-guide/session?step=62-18) Coach access to the report is restricted**

- **Role and start.** Coach at `/admin/student-memberships`.
- **Action.** Open the Student Memberships & Fees URL with the designated account role.
- **Expected.** The browser redirects to /coach before rendering the private report.
- **Evidence.** Record the visible status, count, destination, or redirect for the check.


### Module 63 — Install and launch the academy management apps

**[63-1](http://localhost:3105/test-guide/session?step=63-1) Coach Panel installs with its own launch destination**

- **Role and start.** Coach at `/coach`.
- **Action.** Open the staff home in Chromium and inspect its linked app manifest and icon files.
- **Expected.** The manifest uses /coach as its identity, launch URL and scope, with standalone display and two valid PNG icons.
- **Evidence.** Capture the browser result and resulting URL or manifest values.

**[63-2](http://localhost:3105/test-guide/session?step=63-2) Coach Panel has keyboard-accessible installation at 390px**

- **Role and start.** Coach at `/coach`.
- **Action.** At 390px, use the keyboard to open the installation help and dismiss it with Escape.
- **Expected.** The named install control fits the screen, and the dialog traps focus and restores it to the control when dismissed.
- **Evidence.** Capture the browser result and resulting URL or manifest values.

**[63-3](http://localhost:3105/test-guide/session?step=63-3) Coach Panel has keyboard-accessible installation at 1440px**

- **Role and start.** Coach at `/coach`.
- **Action.** At 1440px, use the keyboard to open the installation help and dismiss it with Escape.
- **Expected.** The named install control fits the screen, and the dialog traps focus and restores it to the control when dismissed.
- **Evidence.** Capture the browser result and resulting URL or manifest values.

**[63-4](http://localhost:3105/test-guide/session?step=63-4) Coach Panel opens the staff member’s next task**

- **Role and start.** Coach at `/coach`.
- **Action.** Launch /coach with the correct account and open Schedule.
- **Expected.** The management task opens at /coach/schedule.
- **Evidence.** Capture the browser result and resulting URL or manifest values.

**[63-5](http://localhost:3105/test-guide/session?step=63-5) Coach Panel enforces access when launched by a guest**

- **Role and start.** Guest at `/coach`.
- **Action.** Open /coach as a guest.
- **Expected.** The browser opens /coach/sign-in and keeps the staff dashboard and its install control private.
- **Evidence.** Capture the browser result and resulting URL or manifest values.

**[63-6](http://localhost:3105/test-guide/session?step=63-6) Coach Panel enforces access when launched by a student**

- **Role and start.** Student at `/coach`.
- **Action.** Open /coach as a student.
- **Expected.** The browser opens /dashboard and keeps the staff dashboard and its install control private.
- **Evidence.** Capture the browser result and resulting URL or manifest values.

**[63-7](http://localhost:3105/test-guide/session?step=63-7) Admin Dashboard installs with its own launch destination**

- **Role and start.** Admin at `/admin`.
- **Action.** Open the staff home in Chromium and inspect its linked app manifest and icon files.
- **Expected.** The manifest uses /admin as its identity, launch URL and scope, with standalone display and two valid PNG icons.
- **Evidence.** Capture the browser result and resulting URL or manifest values.

**[63-8](http://localhost:3105/test-guide/session?step=63-8) Admin Dashboard has keyboard-accessible installation at 390px**

- **Role and start.** Admin at `/admin`.
- **Action.** At 390px, use the keyboard to open the installation help and dismiss it with Escape.
- **Expected.** The named install control fits the screen, and the dialog traps focus and restores it to the control when dismissed.
- **Evidence.** Capture the browser result and resulting URL or manifest values.

**[63-9](http://localhost:3105/test-guide/session?step=63-9) Admin Dashboard has keyboard-accessible installation at 1440px**

- **Role and start.** Admin at `/admin`.
- **Action.** At 1440px, use the keyboard to open the installation help and dismiss it with Escape.
- **Expected.** The named install control fits the screen, and the dialog traps focus and restores it to the control when dismissed.
- **Evidence.** Capture the browser result and resulting URL or manifest values.

**[63-10](http://localhost:3105/test-guide/session?step=63-10) Admin Dashboard opens the staff member’s next task**

- **Role and start.** Admin at `/admin`.
- **Action.** Launch /admin with the correct account and open Batches and Enrollment.
- **Expected.** The management task opens at /admin/collections/batches.
- **Evidence.** Capture the browser result and resulting URL or manifest values.

**[63-11](http://localhost:3105/test-guide/session?step=63-11) Admin Dashboard enforces access when launched by a guest**

- **Role and start.** Guest at `/admin`.
- **Action.** Open /admin as a guest.
- **Expected.** The browser opens /admin/login and keeps the staff dashboard and its install control private.
- **Evidence.** Capture the browser result and resulting URL or manifest values.

**[63-12](http://localhost:3105/test-guide/session?step=63-12) Admin Dashboard enforces access when launched by a student**

- **Role and start.** Student at `/admin`.
- **Action.** Open /admin as a student.
- **Expected.** The browser opens /dashboard and keeps the staff dashboard and its install control private.
- **Evidence.** Capture the browser result and resulting URL or manifest values.

**[63-13](http://localhost:3105/test-guide/session?step=63-13) Public browsing retains the public app identity**

- **Role and start.** Guest at `/`.
- **Action.** Open the academy homepage and inspect its linked web app manifest.
- **Expected.** The manifest starts at the public homepage and does not use either staff identity.
- **Evidence.** Capture the browser result and resulting URL or manifest values.


### Module 64 — Admin management dashboard

**[64-1](http://localhost:3105/test-guide/session?step=64-1) Check overview and CMS links**

- **Role and start.** Admin at `/management`.
- **Action.** Check overview and CMS links in the management portal.
- **Expected.** Four metrics, charts, session list and all six tool links are available.
- **Evidence.** Record the visible result and route.

**[64-2](http://localhost:3105/test-guide/session?step=64-2) Search student profiles**

- **Role and start.** Admin at `/management/students`.
- **Action.** Search student profiles in the management portal.
- **Expected.** Search opens a matching profile with membership and fee history.
- **Evidence.** Record the visible result and route.

**[64-3](http://localhost:3105/test-guide/session?step=64-3) Search coach profiles**

- **Role and start.** Admin at `/management/coaches`.
- **Action.** Search coach profiles in the management portal.
- **Expected.** Search opens a matching profile with upcoming sessions.
- **Evidence.** Record the visible result and route.

**[64-4](http://localhost:3105/test-guide/session?step=64-4) Review a fresh inquiry**

- **Role and start.** Admin at `/management/inquiries`.
- **Action.** Review a fresh inquiry in the management portal.
- **Expected.** Review persists and produces an audit record.
- **Evidence.** Record the visible result and route.

**[64-5](http://localhost:3105/test-guide/session?step=64-5) Create a fee and mark it paid**

- **Role and start.** Admin at `/management/students`.
- **Action.** Create a fee and mark it paid in the management portal.
- **Expected.** Invalid amounts are blocked and the paid fee has no further settlement controls.
- **Evidence.** Record the visible result and route.

**[64-6](http://localhost:3105/test-guide/session?step=64-6) Create a fee and mark it waived**

- **Role and start.** Admin at `/management/students`.
- **Action.** Create a fee and mark it waived in the management portal.
- **Expected.** Invalid amounts are blocked and the waived fee has no further settlement controls.
- **Evidence.** Record the visible result and route.

**[64-7](http://localhost:3105/test-guide/session?step=64-7) Inspect sessions, leave and attendance**

- **Role and start.** Admin at `/management/attendance`.
- **Action.** Inspect sessions, leave and attendance in the management portal.
- **Expected.** The status chart filters records and pagination works when available.
- **Evidence.** Record the visible result and route.

**[64-8](http://localhost:3105/test-guide/session?step=64-8) Check layout at 390px**

- **Role and start.** Admin at `/management`.
- **Action.** Check layout at 390px in the management portal.
- **Expected.** Navigation, keyboard focus and theme control work at 390px without horizontal overflow.
- **Evidence.** Record the visible result and route.

**[64-9](http://localhost:3105/test-guide/session?step=64-9) Check layout at 768px**

- **Role and start.** Admin at `/management`.
- **Action.** Check layout at 768px in the management portal.
- **Expected.** Navigation, keyboard focus and theme control work at 768px without horizontal overflow.
- **Evidence.** Record the visible result and route.

**[64-10](http://localhost:3105/test-guide/session?step=64-10) Check layout at 1440px**

- **Role and start.** Admin at `/management`.
- **Action.** Check layout at 1440px in the management portal.
- **Expected.** Navigation, keyboard focus and theme control work at 1440px without horizontal overflow.
- **Evidence.** Record the visible result and route.

**[64-11](http://localhost:3105/test-guide/session?step=64-11) Verify portal boundaries**

- **Role and start.** Admin at `/management/account`.
- **Action.** Verify portal boundaries in the management portal.
- **Expected.** Guest, coach and student cannot enter management or create a fee.
- **Evidence.** Record the visible result and route.

**[64-12](http://localhost:3105/test-guide/session?step=64-12) Verify sign-in destination and sign out**

- **Role and start.** Admin at `/management/account`.
- **Action.** Verify sign-in destination and sign out in the management portal.
- **Expected.** Default sign-in opens management and sign-out protects it again.
- **Evidence.** Record the visible result and route.


### Module 65 — Daily game activity and playing streaks

**[65-1](http://localhost:3000/test-guide/session?step=65-1) Find external games**

- **Role and start.** Student at `/games`.
- **Action.** In Games Explorer, select Review Chess.com or Lichess games.
- **Expected.** The external review page shows Daily playing streak.
- **Evidence.** Record the visible outcome with the role and route. Use today’s disposable game activity fixtures.

**[65-2](http://localhost:3000/test-guide/session?step=65-2) Confirm the saved Lichess account**

- **Role and start.** Student at `/games/external`.
- **Action.** Choose Lichess, verify aarav_demo, save the same profile and reload.
- **Expected.** The Lichess username persists and the five-day streak is unchanged.
- **Evidence.** Record the visible outcome with the role and route. Use today’s disposable game activity fixtures.

**[65-3](http://localhost:3000/test-guide/session?step=65-3) Replay the Lichess example**

- **Role and start.** Student at `/games/external`.
- **Action.** Choose Lichess, select Saved game history and open the first game. Advance one move, then go back.
- **Expected.** The Lichess replay advances and returns to its starting position.
- **Evidence.** Record the visible outcome with the role and route. Use today’s disposable game activity fixtures.

**[65-4](http://localhost:3000/test-guide/session?step=65-4) Confirm the saved Chess.com account**

- **Role and start.** Student at `/games/external`.
- **Action.** Choose Chess.com, verify aarav_plays, save the same profile and reload.
- **Expected.** The Chess.com username persists and the five-day streak is unchanged.
- **Evidence.** Record the visible outcome with the role and route. Use today’s disposable game activity fixtures.

**[65-5](http://localhost:3000/test-guide/session?step=65-5) Replay the Chess.com example**

- **Role and start.** Student at `/games/external`.
- **Action.** Choose Chess.com, select Saved game history and open the first game. Advance one move, then go back.
- **Expected.** The Chess.com replay advances and returns to its starting position.
- **Evidence.** Record the visible outcome with the role and route. Use today’s disposable game activity fixtures.

**[65-6](http://localhost:3000/test-guide/session?step=65-6) Open Game Activity**

- **Role and start.** Coach at `/coach`.
- **Action.** Use the coach menu to open Game Activity. Read the three summary cards.
- **Expected.** Three linked students, two who played today and one with no games in three days.
- **Evidence.** Record the visible outcome with the role and route. Use today’s disposable game activity fixtures.

**[65-7](http://localhost:3000/test-guide/session?step=65-7) Check the combined streak**

- **Role and start.** Coach at `/coach/activity`.
- **Action.** Locate Aarav Mehta and compare both profile names, today, seven days, streak, best and results with the student view.
- **Expected.** Aarav has 3 games today and a 5-day streak. A day played on both sites counts once.
- **Evidence.** Record the visible outcome with the role and route. Use today’s disposable game activity fixtures.

**[65-8](http://localhost:3000/test-guide/session?step=65-8) Separate a missed practice from an unlinked account**

- **Role and start.** Coach at `/coach/activity`.
- **Action.** Compare Diya Nair and Meera Iyer in the roster.
- **Expected.** Diya is inactive for three days. Meera needs a profile and has no inactivity flag.
- **Evidence.** Record the visible outcome with the role and route. Use today’s disposable game activity fixtures.

**[65-9](http://localhost:3000/test-guide/session?step=65-9) Protect the coach roster**

- **Role and start.** Student at `/games/external`.
- **Action.** As the student, open /coach/activity directly.
- **Expected.** The student leaves the coach page without seeing another student’s activity.
- **Evidence.** Record the visible outcome with the role and route. Use today’s disposable game activity fixtures.


### Module 66 — Gallery thumbnails

**[66-1](http://localhost:3000/test-guide/session?step=66-1) Photo 1 (asset 17) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 1 (asset 17) — inspect the preview.
- **Expected.** Preview 17-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-2](http://localhost:3000/test-guide/session?step=66-2) Photo 2 (asset 71) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 2 (asset 71) — inspect the preview.
- **Expected.** Preview 71-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-3](http://localhost:3000/test-guide/session?step=66-3) Photo 3 (asset 25) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 3 (asset 25) — inspect the preview.
- **Expected.** Preview 25-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-4](http://localhost:3000/test-guide/session?step=66-4) Photo 4 (asset 44) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 4 (asset 44) — inspect the preview.
- **Expected.** Preview 44-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-5](http://localhost:3000/test-guide/session?step=66-5) Photo 5 (asset 84) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 5 (asset 84) — inspect the preview.
- **Expected.** Preview 84-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-6](http://localhost:3000/test-guide/session?step=66-6) Photo 6 (asset 36) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 6 (asset 36) — inspect the preview.
- **Expected.** Preview 36-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-7](http://localhost:3000/test-guide/session?step=66-7) Photo 7 (asset 61) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 7 (asset 61) — inspect the preview.
- **Expected.** Preview 61-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-8](http://localhost:3000/test-guide/session?step=66-8) Photo 8 (asset 30) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 8 (asset 30) — inspect the preview.
- **Expected.** Preview 30-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-9](http://localhost:3000/test-guide/session?step=66-9) Photo 9 (asset 5) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 9 (asset 5) — inspect the preview.
- **Expected.** Preview 5-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-10](http://localhost:3000/test-guide/session?step=66-10) Photo 10 (asset 6) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 10 (asset 6) — inspect the preview.
- **Expected.** Preview 6-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-11](http://localhost:3000/test-guide/session?step=66-11) Photo 11 (asset 7) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 11 (asset 7) — inspect the preview.
- **Expected.** Preview 7-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-12](http://localhost:3000/test-guide/session?step=66-12) Photo 12 (asset 8) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 12 (asset 8) — inspect the preview.
- **Expected.** Preview 8-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-13](http://localhost:3000/test-guide/session?step=66-13) Photo 13 (asset 9) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 13 (asset 9) — inspect the preview.
- **Expected.** Preview 9-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-14](http://localhost:3000/test-guide/session?step=66-14) Photo 14 (asset 10) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 14 (asset 10) — inspect the preview.
- **Expected.** Preview 10-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-15](http://localhost:3000/test-guide/session?step=66-15) Photo 15 (asset 11) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 15 (asset 11) — inspect the preview.
- **Expected.** Preview 11-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-16](http://localhost:3000/test-guide/session?step=66-16) Photo 16 (asset 12) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 16 (asset 12) — inspect the preview.
- **Expected.** Preview 12-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-17](http://localhost:3000/test-guide/session?step=66-17) Photo 17 (asset 13) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 17 (asset 13) — inspect the preview.
- **Expected.** Preview 13-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-18](http://localhost:3000/test-guide/session?step=66-18) Photo 18 (asset 14) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 18 (asset 14) — inspect the preview.
- **Expected.** Preview 14-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-19](http://localhost:3000/test-guide/session?step=66-19) Photo 19 (asset 15) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 19 (asset 15) — inspect the preview.
- **Expected.** Preview 15-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-20](http://localhost:3000/test-guide/session?step=66-20) Photo 20 (asset 16) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 20 (asset 16) — inspect the preview.
- **Expected.** Preview 16-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-21](http://localhost:3000/test-guide/session?step=66-21) Photo 21 (asset 18) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 21 (asset 18) — inspect the preview.
- **Expected.** Preview 18-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-22](http://localhost:3000/test-guide/session?step=66-22) Photo 22 (asset 19) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 22 (asset 19) — inspect the preview.
- **Expected.** Preview 19-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-23](http://localhost:3000/test-guide/session?step=66-23) Photo 23 (asset 20) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 23 (asset 20) — inspect the preview.
- **Expected.** Preview 20-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-24](http://localhost:3000/test-guide/session?step=66-24) Photo 24 (asset 21) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 24 (asset 21) — inspect the preview.
- **Expected.** Preview 21-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-25](http://localhost:3000/test-guide/session?step=66-25) Photo 25 (asset 22) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 25 (asset 22) — inspect the preview.
- **Expected.** Preview 22-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-26](http://localhost:3000/test-guide/session?step=66-26) Photo 26 (asset 23) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 26 (asset 23) — inspect the preview.
- **Expected.** Preview 23-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-27](http://localhost:3000/test-guide/session?step=66-27) Photo 27 (asset 24) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 27 (asset 24) — inspect the preview.
- **Expected.** Preview 24-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-28](http://localhost:3000/test-guide/session?step=66-28) Photo 28 (asset 26) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 28 (asset 26) — inspect the preview.
- **Expected.** Preview 26-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-29](http://localhost:3000/test-guide/session?step=66-29) Photo 29 (asset 27) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 29 (asset 27) — inspect the preview.
- **Expected.** Preview 27-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-30](http://localhost:3000/test-guide/session?step=66-30) Photo 30 (asset 28) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 30 (asset 28) — inspect the preview.
- **Expected.** Preview 28-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-31](http://localhost:3000/test-guide/session?step=66-31) Photo 31 (asset 29) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 31 (asset 29) — inspect the preview.
- **Expected.** Preview 29-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-32](http://localhost:3000/test-guide/session?step=66-32) Photo 32 (asset 31) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 32 (asset 31) — inspect the preview.
- **Expected.** Preview 31-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-33](http://localhost:3000/test-guide/session?step=66-33) Photo 33 (asset 32) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 33 (asset 32) — inspect the preview.
- **Expected.** Preview 32-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-34](http://localhost:3000/test-guide/session?step=66-34) Photo 34 (asset 33) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 34 (asset 33) — inspect the preview.
- **Expected.** Preview 33-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-35](http://localhost:3000/test-guide/session?step=66-35) Photo 35 (asset 34) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 35 (asset 34) — inspect the preview.
- **Expected.** Preview 34-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-36](http://localhost:3000/test-guide/session?step=66-36) Photo 36 (asset 35) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 36 (asset 35) — inspect the preview.
- **Expected.** Preview 35-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-37](http://localhost:3000/test-guide/session?step=66-37) Photo 37 (asset 37) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 37 (asset 37) — inspect the preview.
- **Expected.** Preview 37-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-38](http://localhost:3000/test-guide/session?step=66-38) Photo 38 (asset 38) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 38 (asset 38) — inspect the preview.
- **Expected.** Preview 38-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-39](http://localhost:3000/test-guide/session?step=66-39) Photo 39 (asset 39) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 39 (asset 39) — inspect the preview.
- **Expected.** Preview 39-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-40](http://localhost:3000/test-guide/session?step=66-40) Photo 40 (asset 40) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 40 (asset 40) — inspect the preview.
- **Expected.** Preview 40-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-41](http://localhost:3000/test-guide/session?step=66-41) Photo 41 (asset 41) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 41 (asset 41) — inspect the preview.
- **Expected.** Preview 41-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-42](http://localhost:3000/test-guide/session?step=66-42) Photo 42 (asset 42) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 42 (asset 42) — inspect the preview.
- **Expected.** Preview 42-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-43](http://localhost:3000/test-guide/session?step=66-43) Photo 43 (asset 43) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 43 (asset 43) — inspect the preview.
- **Expected.** Preview 43-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-44](http://localhost:3000/test-guide/session?step=66-44) Photo 44 (asset 45) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 44 (asset 45) — inspect the preview.
- **Expected.** Preview 45-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-45](http://localhost:3000/test-guide/session?step=66-45) Photo 45 (asset 46) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 45 (asset 46) — inspect the preview.
- **Expected.** Preview 46-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-46](http://localhost:3000/test-guide/session?step=66-46) Photo 46 (asset 47) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 46 (asset 47) — inspect the preview.
- **Expected.** Preview 47-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-47](http://localhost:3000/test-guide/session?step=66-47) Photo 47 (asset 48) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 47 (asset 48) — inspect the preview.
- **Expected.** Preview 48-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-48](http://localhost:3000/test-guide/session?step=66-48) Photo 48 (asset 49) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 48 (asset 49) — inspect the preview.
- **Expected.** Preview 49-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-49](http://localhost:3000/test-guide/session?step=66-49) Photo 49 (asset 50) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 49 (asset 50) — inspect the preview.
- **Expected.** Preview 50-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-50](http://localhost:3000/test-guide/session?step=66-50) Photo 50 (asset 51) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 50 (asset 51) — inspect the preview.
- **Expected.** Preview 51-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-51](http://localhost:3000/test-guide/session?step=66-51) Photo 51 (asset 52) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 51 (asset 52) — inspect the preview.
- **Expected.** Preview 52-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-52](http://localhost:3000/test-guide/session?step=66-52) Photo 52 (asset 53) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 52 (asset 53) — inspect the preview.
- **Expected.** Preview 53-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-53](http://localhost:3000/test-guide/session?step=66-53) Photo 53 (asset 54) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 53 (asset 54) — inspect the preview.
- **Expected.** Preview 54-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-54](http://localhost:3000/test-guide/session?step=66-54) Photo 54 (asset 55) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 54 (asset 55) — inspect the preview.
- **Expected.** Preview 55-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-55](http://localhost:3000/test-guide/session?step=66-55) Photo 55 (asset 56) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 55 (asset 56) — inspect the preview.
- **Expected.** Preview 56-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-56](http://localhost:3000/test-guide/session?step=66-56) Photo 56 (asset 57) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 56 (asset 57) — inspect the preview.
- **Expected.** Preview 57-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-57](http://localhost:3000/test-guide/session?step=66-57) Photo 57 (asset 58) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 57 (asset 58) — inspect the preview.
- **Expected.** Preview 58-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-58](http://localhost:3000/test-guide/session?step=66-58) Photo 58 (asset 59) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 58 (asset 59) — inspect the preview.
- **Expected.** Preview 59-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-59](http://localhost:3000/test-guide/session?step=66-59) Photo 59 (asset 60) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 59 (asset 60) — inspect the preview.
- **Expected.** Preview 60-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-60](http://localhost:3000/test-guide/session?step=66-60) Photo 60 (asset 62) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 60 (asset 62) — inspect the preview.
- **Expected.** Preview 62-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-61](http://localhost:3000/test-guide/session?step=66-61) Photo 61 (asset 63) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 61 (asset 63) — inspect the preview.
- **Expected.** Preview 63-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-62](http://localhost:3000/test-guide/session?step=66-62) Photo 62 (asset 64) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 62 (asset 64) — inspect the preview.
- **Expected.** Preview 64-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-63](http://localhost:3000/test-guide/session?step=66-63) Photo 63 (asset 65) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 63 (asset 65) — inspect the preview.
- **Expected.** Preview 65-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-64](http://localhost:3000/test-guide/session?step=66-64) Photo 64 (asset 66) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 64 (asset 66) — inspect the preview.
- **Expected.** Preview 66-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-65](http://localhost:3000/test-guide/session?step=66-65) Photo 65 (asset 67) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 65 (asset 67) — inspect the preview.
- **Expected.** Preview 67-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-66](http://localhost:3000/test-guide/session?step=66-66) Photo 66 (asset 68) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 66 (asset 68) — inspect the preview.
- **Expected.** Preview 68-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-67](http://localhost:3000/test-guide/session?step=66-67) Photo 67 (asset 69) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 67 (asset 69) — inspect the preview.
- **Expected.** Preview 69-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-68](http://localhost:3000/test-guide/session?step=66-68) Photo 68 (asset 70) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 68 (asset 70) — inspect the preview.
- **Expected.** Preview 70-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-69](http://localhost:3000/test-guide/session?step=66-69) Photo 69 (asset 78) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 69 (asset 78) — inspect the preview.
- **Expected.** Preview 78-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-70](http://localhost:3000/test-guide/session?step=66-70) Photo 70 (asset 79) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 70 (asset 79) — inspect the preview.
- **Expected.** Preview 79-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-71](http://localhost:3000/test-guide/session?step=66-71) Photo 71 (asset 80) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 71 (asset 80) — inspect the preview.
- **Expected.** Preview 80-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-72](http://localhost:3000/test-guide/session?step=66-72) Photo 72 (asset 81) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 72 (asset 81) — inspect the preview.
- **Expected.** Preview 81-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-73](http://localhost:3000/test-guide/session?step=66-73) Photo 73 (asset 82) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 73 (asset 82) — inspect the preview.
- **Expected.** Preview 82-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-74](http://localhost:3000/test-guide/session?step=66-74) Photo 74 (asset 83) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 74 (asset 83) — inspect the preview.
- **Expected.** Preview 83-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-75](http://localhost:3000/test-guide/session?step=66-75) Photo 75 (asset 1) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 75 (asset 1) — inspect the preview.
- **Expected.** Preview 1-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-76](http://localhost:3000/test-guide/session?step=66-76) Photo 76 (asset 72) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 76 (asset 72) — inspect the preview.
- **Expected.** Preview 72-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-77](http://localhost:3000/test-guide/session?step=66-77) Photo 77 (asset 73) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 77 (asset 73) — inspect the preview.
- **Expected.** Preview 73-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-78](http://localhost:3000/test-guide/session?step=66-78) Photo 78 (asset 74) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 78 (asset 74) — inspect the preview.
- **Expected.** Preview 74-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-79](http://localhost:3000/test-guide/session?step=66-79) Photo 79 (asset 75) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 79 (asset 75) — inspect the preview.
- **Expected.** Preview 75-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-80](http://localhost:3000/test-guide/session?step=66-80) Photo 80 (asset 76) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 80 (asset 76) — inspect the preview.
- **Expected.** Preview 76-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-81](http://localhost:3000/test-guide/session?step=66-81) Photo 81 (asset 77) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 81 (asset 77) — inspect the preview.
- **Expected.** Preview 77-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-82](http://localhost:3000/test-guide/session?step=66-82) Photo 82 (asset 2) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 82 (asset 2) — inspect the preview.
- **Expected.** Preview 2-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-83](http://localhost:3000/test-guide/session?step=66-83) Photo 83 (asset 3) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 83 (asset 3) — inspect the preview.
- **Expected.** Preview 3-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.

**[66-84](http://localhost:3000/test-guide/session?step=66-84) Photo 84 (asset 4) — inspect the preview**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 84 (asset 4) — inspect the preview.
- **Expected.** Preview 4-small.webp decodes in the grid.
- **Evidence.** Record the browser result and any assertion mismatch.


### Module 67 — Student captions

**[67-1](http://localhost:3000/test-guide/session?step=67-1) Photo 1 (asset 17) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 1 (asset 17) — read the caption.
- **Expected.** Jananisree Lokeshkumar · Under-7 state and national player
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-2](http://localhost:3000/test-guide/session?step=67-2) Photo 2 (asset 71) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 2 (asset 71) — read the caption.
- **Expected.** Dharun · Canada
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-3](http://localhost:3000/test-guide/session?step=67-3) Photo 3 (asset 25) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 3 (asset 25) — read the caption.
- **Expected.** Ghazal Susan Shalu · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-4](http://localhost:3000/test-guide/session?step=67-4) Photo 4 (asset 44) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 4 (asset 44) — read the caption.
- **Expected.** Suren · Chennai
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-5](http://localhost:3000/test-guide/session?step=67-5) Photo 5 (asset 84) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 5 (asset 84) — read the caption.
- **Expected.** Adrena · USA
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-6](http://localhost:3000/test-guide/session?step=67-6) Photo 6 (asset 36) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 6 (asset 36) — read the caption.
- **Expected.** Our players in Canada
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-7](http://localhost:3000/test-guide/session?step=67-7) Photo 7 (asset 61) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 7 (asset 61) — read the caption.
- **Expected.** Shubana · Qatar
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-8](http://localhost:3000/test-guide/session?step=67-8) Photo 8 (asset 30) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 8 (asset 30) — read the caption.
- **Expected.** Ruthvik · Belgium
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-9](http://localhost:3000/test-guide/session?step=67-9) Photo 9 (asset 5) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 9 (asset 5) — read the caption.
- **Expected.** Advith · USA
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-10](http://localhost:3000/test-guide/session?step=67-10) Photo 10 (asset 6) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 10 (asset 6) — read the caption.
- **Expected.** Jananisree Lokeshkumar · Under-7 state and national player
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-11](http://localhost:3000/test-guide/session?step=67-11) Photo 11 (asset 7) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 11 (asset 7) — read the caption.
- **Expected.** Jananisree Lokeshkumar · Under-7 state and national player
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-12](http://localhost:3000/test-guide/session?step=67-12) Photo 12 (asset 8) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 12 (asset 8) — read the caption.
- **Expected.** Jananisree Lokeshkumar · Under-7 state and national player
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-13](http://localhost:3000/test-guide/session?step=67-13) Photo 13 (asset 9) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 13 (asset 9) — read the caption.
- **Expected.** Jananisree Lokeshkumar · Under-7 state and national player
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-14](http://localhost:3000/test-guide/session?step=67-14) Photo 14 (asset 10) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 14 (asset 10) — read the caption.
- **Expected.** Jananisree Lokeshkumar · Under-7 state and national player
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-15](http://localhost:3000/test-guide/session?step=67-15) Photo 15 (asset 11) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 15 (asset 11) — read the caption.
- **Expected.** Jananisree Lokeshkumar · Under-7 state and national player
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-16](http://localhost:3000/test-guide/session?step=67-16) Photo 16 (asset 12) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 16 (asset 12) — read the caption.
- **Expected.** Jananisree Lokeshkumar · Under-7 state and national player
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-17](http://localhost:3000/test-guide/session?step=67-17) Photo 17 (asset 13) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 17 (asset 13) — read the caption.
- **Expected.** Jananisree Lokeshkumar · Under-7 state and national player
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-18](http://localhost:3000/test-guide/session?step=67-18) Photo 18 (asset 14) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 18 (asset 14) — read the caption.
- **Expected.** Jananisree Lokeshkumar · Under-7 state and national player
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-19](http://localhost:3000/test-guide/session?step=67-19) Photo 19 (asset 15) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 19 (asset 15) — read the caption.
- **Expected.** Jananisree Lokeshkumar · Under-7 state and national player
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-20](http://localhost:3000/test-guide/session?step=67-20) Photo 20 (asset 16) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 20 (asset 16) — read the caption.
- **Expected.** Jananisree Lokeshkumar · Under-7 state and national player
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-21](http://localhost:3000/test-guide/session?step=67-21) Photo 21 (asset 18) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 21 (asset 18) — read the caption.
- **Expected.** Ghazal Susan Shalu · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-22](http://localhost:3000/test-guide/session?step=67-22) Photo 22 (asset 19) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 22 (asset 19) — read the caption.
- **Expected.** Ghazal Susan Shalu · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-23](http://localhost:3000/test-guide/session?step=67-23) Photo 23 (asset 20) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 23 (asset 20) — read the caption.
- **Expected.** Ghazal Susan Shalu · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-24](http://localhost:3000/test-guide/session?step=67-24) Photo 24 (asset 21) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 24 (asset 21) — read the caption.
- **Expected.** Ghazal Susan Shalu · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-25](http://localhost:3000/test-guide/session?step=67-25) Photo 25 (asset 22) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 25 (asset 22) — read the caption.
- **Expected.** Ghazal Susan Shalu · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-26](http://localhost:3000/test-guide/session?step=67-26) Photo 26 (asset 23) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 26 (asset 23) — read the caption.
- **Expected.** Ghazal Susan Shalu · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-27](http://localhost:3000/test-guide/session?step=67-27) Photo 27 (asset 24) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 27 (asset 24) — read the caption.
- **Expected.** Ghazal Susan Shalu · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-28](http://localhost:3000/test-guide/session?step=67-28) Photo 28 (asset 26) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 28 (asset 26) — read the caption.
- **Expected.** Ghazal Susan Shalu · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-29](http://localhost:3000/test-guide/session?step=67-29) Photo 29 (asset 27) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 29 (asset 27) — read the caption.
- **Expected.** Ghazal Susan Shalu · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-30](http://localhost:3000/test-guide/session?step=67-30) Photo 30 (asset 28) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 30 (asset 28) — read the caption.
- **Expected.** Ghazal Susan Shalu · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-31](http://localhost:3000/test-guide/session?step=67-31) Photo 31 (asset 29) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 31 (asset 29) — read the caption.
- **Expected.** Ruthvik · Belgium
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-32](http://localhost:3000/test-guide/session?step=67-32) Photo 32 (asset 31) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 32 (asset 31) — read the caption.
- **Expected.** Ruthvik · Belgium
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-33](http://localhost:3000/test-guide/session?step=67-33) Photo 33 (asset 32) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 33 (asset 32) — read the caption.
- **Expected.** Ruthvik · Belgium
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-34](http://localhost:3000/test-guide/session?step=67-34) Photo 34 (asset 33) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 34 (asset 33) — read the caption.
- **Expected.** Ruthvik · Belgium
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-35](http://localhost:3000/test-guide/session?step=67-35) Photo 35 (asset 34) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 35 (asset 34) — read the caption.
- **Expected.** Our players in Canada
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-36](http://localhost:3000/test-guide/session?step=67-36) Photo 36 (asset 35) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 36 (asset 35) — read the caption.
- **Expected.** Our players in Canada
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-37](http://localhost:3000/test-guide/session?step=67-37) Photo 37 (asset 37) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 37 (asset 37) — read the caption.
- **Expected.** Our players in Canada
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-38](http://localhost:3000/test-guide/session?step=67-38) Photo 38 (asset 38) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 38 (asset 38) — read the caption.
- **Expected.** Our players in Canada
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-39](http://localhost:3000/test-guide/session?step=67-39) Photo 39 (asset 39) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 39 (asset 39) — read the caption.
- **Expected.** Our players in Canada
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-40](http://localhost:3000/test-guide/session?step=67-40) Photo 40 (asset 40) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 40 (asset 40) — read the caption.
- **Expected.** Chess community
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-41](http://localhost:3000/test-guide/session?step=67-41) Photo 41 (asset 41) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 41 (asset 41) — read the caption.
- **Expected.** Chess community
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-42](http://localhost:3000/test-guide/session?step=67-42) Photo 42 (asset 42) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 42 (asset 42) — read the caption.
- **Expected.** Suren · Chennai
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-43](http://localhost:3000/test-guide/session?step=67-43) Photo 43 (asset 43) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 43 (asset 43) — read the caption.
- **Expected.** Suren · Chennai
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-44](http://localhost:3000/test-guide/session?step=67-44) Photo 44 (asset 45) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 44 (asset 45) — read the caption.
- **Expected.** Suren · Chennai
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-45](http://localhost:3000/test-guide/session?step=67-45) Photo 45 (asset 46) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 45 (asset 46) — read the caption.
- **Expected.** Suren · Chennai
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-46](http://localhost:3000/test-guide/session?step=67-46) Photo 46 (asset 47) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 46 (asset 47) — read the caption.
- **Expected.** Sivadarhani · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-47](http://localhost:3000/test-guide/session?step=67-47) Photo 47 (asset 48) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 47 (asset 48) — read the caption.
- **Expected.** Sivadarhani · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-48](http://localhost:3000/test-guide/session?step=67-48) Photo 48 (asset 49) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 48 (asset 49) — read the caption.
- **Expected.** Sivadarhani · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-49](http://localhost:3000/test-guide/session?step=67-49) Photo 49 (asset 50) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 49 (asset 50) — read the caption.
- **Expected.** Sivadarhani · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-50](http://localhost:3000/test-guide/session?step=67-50) Photo 50 (asset 51) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 50 (asset 51) — read the caption.
- **Expected.** Sivadarhani · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-51](http://localhost:3000/test-guide/session?step=67-51) Photo 51 (asset 52) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 51 (asset 52) — read the caption.
- **Expected.** Sivadarhani · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-52](http://localhost:3000/test-guide/session?step=67-52) Photo 52 (asset 53) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 52 (asset 53) — read the caption.
- **Expected.** Sivadarhani · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-53](http://localhost:3000/test-guide/session?step=67-53) Photo 53 (asset 54) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 53 (asset 54) — read the caption.
- **Expected.** Sivadarhani · Tournament highlights
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-54](http://localhost:3000/test-guide/session?step=67-54) Photo 54 (asset 55) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 54 (asset 55) — read the caption.
- **Expected.** Shubana · Qatar
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-55](http://localhost:3000/test-guide/session?step=67-55) Photo 55 (asset 56) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 55 (asset 56) — read the caption.
- **Expected.** Shubana · Qatar
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-56](http://localhost:3000/test-guide/session?step=67-56) Photo 56 (asset 57) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 56 (asset 57) — read the caption.
- **Expected.** Shubana · Qatar
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-57](http://localhost:3000/test-guide/session?step=67-57) Photo 57 (asset 58) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 57 (asset 58) — read the caption.
- **Expected.** Shubana · Qatar
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-58](http://localhost:3000/test-guide/session?step=67-58) Photo 58 (asset 59) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 58 (asset 59) — read the caption.
- **Expected.** Shubana · Qatar
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-59](http://localhost:3000/test-guide/session?step=67-59) Photo 59 (asset 60) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 59 (asset 60) — read the caption.
- **Expected.** Shubana · Qatar
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-60](http://localhost:3000/test-guide/session?step=67-60) Photo 60 (asset 62) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 60 (asset 62) — read the caption.
- **Expected.** Shubana · Qatar
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-61](http://localhost:3000/test-guide/session?step=67-61) Photo 61 (asset 63) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 61 (asset 63) — read the caption.
- **Expected.** Shubana · Qatar
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-62](http://localhost:3000/test-guide/session?step=67-62) Photo 62 (asset 64) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 62 (asset 64) — read the caption.
- **Expected.** Tournament awards · Oman
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-63](http://localhost:3000/test-guide/session?step=67-63) Photo 63 (asset 65) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 63 (asset 65) — read the caption.
- **Expected.** Tournament awards · Oman
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-64](http://localhost:3000/test-guide/session?step=67-64) Photo 64 (asset 66) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 64 (asset 66) — read the caption.
- **Expected.** Sivakarthik · Qatar
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-65](http://localhost:3000/test-guide/session?step=67-65) Photo 65 (asset 67) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 65 (asset 67) — read the caption.
- **Expected.** Avinash · Qatar
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-66](http://localhost:3000/test-guide/session?step=67-66) Photo 66 (asset 68) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 66 (asset 68) — read the caption.
- **Expected.** Sivakarthik · Qatar
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-67](http://localhost:3000/test-guide/session?step=67-67) Photo 67 (asset 69) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 67 (asset 69) — read the caption.
- **Expected.** Avinash · Qatar
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-68](http://localhost:3000/test-guide/session?step=67-68) Photo 68 (asset 70) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 68 (asset 70) — read the caption.
- **Expected.** Viswabala · Kuwait
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-69](http://localhost:3000/test-guide/session?step=67-69) Photo 69 (asset 78) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 69 (asset 78) — read the caption.
- **Expected.** Ruthvik · Belgium
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-70](http://localhost:3000/test-guide/session?step=67-70) Photo 70 (asset 79) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 70 (asset 79) — read the caption.
- **Expected.** Ruthvik · Belgium
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-71](http://localhost:3000/test-guide/session?step=67-71) Photo 71 (asset 80) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 71 (asset 80) — read the caption.
- **Expected.** Ruthvik · Belgium
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-72](http://localhost:3000/test-guide/session?step=67-72) Photo 72 (asset 81) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 72 (asset 81) — read the caption.
- **Expected.** Ruthvik · Belgium
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-73](http://localhost:3000/test-guide/session?step=67-73) Photo 73 (asset 82) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 73 (asset 82) — read the caption.
- **Expected.** Ruthvik · Belgium
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-74](http://localhost:3000/test-guide/session?step=67-74) Photo 74 (asset 83) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 74 (asset 83) — read the caption.
- **Expected.** Ruthvik · Belgium
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-75](http://localhost:3000/test-guide/session?step=67-75) Photo 75 (asset 1) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 75 (asset 1) — read the caption.
- **Expected.** Ananchaperumal Pavanasam · Head coach
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-76](http://localhost:3000/test-guide/session?step=67-76) Photo 76 (asset 72) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 76 (asset 72) — read the caption.
- **Expected.** R. Vinodh · Senior coach
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-77](http://localhost:3000/test-guide/session?step=67-77) Photo 77 (asset 73) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 77 (asset 73) — read the caption.
- **Expected.** R. Vinodh · Senior coach
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-78](http://localhost:3000/test-guide/session?step=67-78) Photo 78 (asset 74) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 78 (asset 74) — read the caption.
- **Expected.** R. Vinodh · Senior coach
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-79](http://localhost:3000/test-guide/session?step=67-79) Photo 79 (asset 75) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 79 (asset 75) — read the caption.
- **Expected.** R. Vinodh · Senior coach
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-80](http://localhost:3000/test-guide/session?step=67-80) Photo 80 (asset 76) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 80 (asset 76) — read the caption.
- **Expected.** R. Vinodh · Senior coach
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-81](http://localhost:3000/test-guide/session?step=67-81) Photo 81 (asset 77) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 81 (asset 77) — read the caption.
- **Expected.** R. Vinodh · Senior coach
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-82](http://localhost:3000/test-guide/session?step=67-82) Photo 82 (asset 2) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 82 (asset 2) — read the caption.
- **Expected.** Ganesh Aranganathan · Trainer
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-83](http://localhost:3000/test-guide/session?step=67-83) Photo 83 (asset 3) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 83 (asset 3) — read the caption.
- **Expected.** Ganesh Aranganathan · Trainer
- **Evidence.** Record the browser result and any assertion mismatch.

**[67-84](http://localhost:3000/test-guide/session?step=67-84) Photo 84 (asset 4) — read the caption**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 84 (asset 4) — read the caption.
- **Expected.** Praveendar Sing C. · Trainer
- **Evidence.** Record the browser result and any assertion mismatch.


### Module 68 — Full-size photographs

**[68-1](http://localhost:3000/test-guide/session?step=68-1) Photo 1 (asset 17) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 1 (asset 17) — open the full photograph.
- **Expected.** Viewer decodes 17.webp and displays Jananisree Lokeshkumar · Under-7 state and national player.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-2](http://localhost:3000/test-guide/session?step=68-2) Photo 2 (asset 71) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 2 (asset 71) — open the full photograph.
- **Expected.** Viewer decodes 71.webp and displays Dharun · Canada.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-3](http://localhost:3000/test-guide/session?step=68-3) Photo 3 (asset 25) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 3 (asset 25) — open the full photograph.
- **Expected.** Viewer decodes 25.webp and displays Ghazal Susan Shalu · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-4](http://localhost:3000/test-guide/session?step=68-4) Photo 4 (asset 44) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 4 (asset 44) — open the full photograph.
- **Expected.** Viewer decodes 44.webp and displays Suren · Chennai.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-5](http://localhost:3000/test-guide/session?step=68-5) Photo 5 (asset 84) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 5 (asset 84) — open the full photograph.
- **Expected.** Viewer decodes 84.webp and displays Adrena · USA.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-6](http://localhost:3000/test-guide/session?step=68-6) Photo 6 (asset 36) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 6 (asset 36) — open the full photograph.
- **Expected.** Viewer decodes 36.webp and displays Our players in Canada.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-7](http://localhost:3000/test-guide/session?step=68-7) Photo 7 (asset 61) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 7 (asset 61) — open the full photograph.
- **Expected.** Viewer decodes 61.webp and displays Shubana · Qatar.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-8](http://localhost:3000/test-guide/session?step=68-8) Photo 8 (asset 30) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 8 (asset 30) — open the full photograph.
- **Expected.** Viewer decodes 30.webp and displays Ruthvik · Belgium.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-9](http://localhost:3000/test-guide/session?step=68-9) Photo 9 (asset 5) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 9 (asset 5) — open the full photograph.
- **Expected.** Viewer decodes 5.webp and displays Advith · USA.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-10](http://localhost:3000/test-guide/session?step=68-10) Photo 10 (asset 6) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 10 (asset 6) — open the full photograph.
- **Expected.** Viewer decodes 6.webp and displays Jananisree Lokeshkumar · Under-7 state and national player.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-11](http://localhost:3000/test-guide/session?step=68-11) Photo 11 (asset 7) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 11 (asset 7) — open the full photograph.
- **Expected.** Viewer decodes 7.webp and displays Jananisree Lokeshkumar · Under-7 state and national player.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-12](http://localhost:3000/test-guide/session?step=68-12) Photo 12 (asset 8) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 12 (asset 8) — open the full photograph.
- **Expected.** Viewer decodes 8.webp and displays Jananisree Lokeshkumar · Under-7 state and national player.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-13](http://localhost:3000/test-guide/session?step=68-13) Photo 13 (asset 9) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 13 (asset 9) — open the full photograph.
- **Expected.** Viewer decodes 9.webp and displays Jananisree Lokeshkumar · Under-7 state and national player.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-14](http://localhost:3000/test-guide/session?step=68-14) Photo 14 (asset 10) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 14 (asset 10) — open the full photograph.
- **Expected.** Viewer decodes 10.webp and displays Jananisree Lokeshkumar · Under-7 state and national player.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-15](http://localhost:3000/test-guide/session?step=68-15) Photo 15 (asset 11) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 15 (asset 11) — open the full photograph.
- **Expected.** Viewer decodes 11.webp and displays Jananisree Lokeshkumar · Under-7 state and national player.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-16](http://localhost:3000/test-guide/session?step=68-16) Photo 16 (asset 12) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 16 (asset 12) — open the full photograph.
- **Expected.** Viewer decodes 12.webp and displays Jananisree Lokeshkumar · Under-7 state and national player.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-17](http://localhost:3000/test-guide/session?step=68-17) Photo 17 (asset 13) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 17 (asset 13) — open the full photograph.
- **Expected.** Viewer decodes 13.webp and displays Jananisree Lokeshkumar · Under-7 state and national player.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-18](http://localhost:3000/test-guide/session?step=68-18) Photo 18 (asset 14) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 18 (asset 14) — open the full photograph.
- **Expected.** Viewer decodes 14.webp and displays Jananisree Lokeshkumar · Under-7 state and national player.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-19](http://localhost:3000/test-guide/session?step=68-19) Photo 19 (asset 15) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 19 (asset 15) — open the full photograph.
- **Expected.** Viewer decodes 15.webp and displays Jananisree Lokeshkumar · Under-7 state and national player.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-20](http://localhost:3000/test-guide/session?step=68-20) Photo 20 (asset 16) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 20 (asset 16) — open the full photograph.
- **Expected.** Viewer decodes 16.webp and displays Jananisree Lokeshkumar · Under-7 state and national player.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-21](http://localhost:3000/test-guide/session?step=68-21) Photo 21 (asset 18) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 21 (asset 18) — open the full photograph.
- **Expected.** Viewer decodes 18.webp and displays Ghazal Susan Shalu · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-22](http://localhost:3000/test-guide/session?step=68-22) Photo 22 (asset 19) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 22 (asset 19) — open the full photograph.
- **Expected.** Viewer decodes 19.webp and displays Ghazal Susan Shalu · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-23](http://localhost:3000/test-guide/session?step=68-23) Photo 23 (asset 20) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 23 (asset 20) — open the full photograph.
- **Expected.** Viewer decodes 20.webp and displays Ghazal Susan Shalu · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-24](http://localhost:3000/test-guide/session?step=68-24) Photo 24 (asset 21) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 24 (asset 21) — open the full photograph.
- **Expected.** Viewer decodes 21.webp and displays Ghazal Susan Shalu · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-25](http://localhost:3000/test-guide/session?step=68-25) Photo 25 (asset 22) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 25 (asset 22) — open the full photograph.
- **Expected.** Viewer decodes 22.webp and displays Ghazal Susan Shalu · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-26](http://localhost:3000/test-guide/session?step=68-26) Photo 26 (asset 23) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 26 (asset 23) — open the full photograph.
- **Expected.** Viewer decodes 23.webp and displays Ghazal Susan Shalu · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-27](http://localhost:3000/test-guide/session?step=68-27) Photo 27 (asset 24) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 27 (asset 24) — open the full photograph.
- **Expected.** Viewer decodes 24.webp and displays Ghazal Susan Shalu · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-28](http://localhost:3000/test-guide/session?step=68-28) Photo 28 (asset 26) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 28 (asset 26) — open the full photograph.
- **Expected.** Viewer decodes 26.webp and displays Ghazal Susan Shalu · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-29](http://localhost:3000/test-guide/session?step=68-29) Photo 29 (asset 27) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 29 (asset 27) — open the full photograph.
- **Expected.** Viewer decodes 27.webp and displays Ghazal Susan Shalu · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-30](http://localhost:3000/test-guide/session?step=68-30) Photo 30 (asset 28) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 30 (asset 28) — open the full photograph.
- **Expected.** Viewer decodes 28.webp and displays Ghazal Susan Shalu · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-31](http://localhost:3000/test-guide/session?step=68-31) Photo 31 (asset 29) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 31 (asset 29) — open the full photograph.
- **Expected.** Viewer decodes 29.webp and displays Ruthvik · Belgium.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-32](http://localhost:3000/test-guide/session?step=68-32) Photo 32 (asset 31) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 32 (asset 31) — open the full photograph.
- **Expected.** Viewer decodes 31.webp and displays Ruthvik · Belgium.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-33](http://localhost:3000/test-guide/session?step=68-33) Photo 33 (asset 32) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 33 (asset 32) — open the full photograph.
- **Expected.** Viewer decodes 32.webp and displays Ruthvik · Belgium.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-34](http://localhost:3000/test-guide/session?step=68-34) Photo 34 (asset 33) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 34 (asset 33) — open the full photograph.
- **Expected.** Viewer decodes 33.webp and displays Ruthvik · Belgium.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-35](http://localhost:3000/test-guide/session?step=68-35) Photo 35 (asset 34) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 35 (asset 34) — open the full photograph.
- **Expected.** Viewer decodes 34.webp and displays Our players in Canada.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-36](http://localhost:3000/test-guide/session?step=68-36) Photo 36 (asset 35) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 36 (asset 35) — open the full photograph.
- **Expected.** Viewer decodes 35.webp and displays Our players in Canada.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-37](http://localhost:3000/test-guide/session?step=68-37) Photo 37 (asset 37) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 37 (asset 37) — open the full photograph.
- **Expected.** Viewer decodes 37.webp and displays Our players in Canada.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-38](http://localhost:3000/test-guide/session?step=68-38) Photo 38 (asset 38) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 38 (asset 38) — open the full photograph.
- **Expected.** Viewer decodes 38.webp and displays Our players in Canada.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-39](http://localhost:3000/test-guide/session?step=68-39) Photo 39 (asset 39) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 39 (asset 39) — open the full photograph.
- **Expected.** Viewer decodes 39.webp and displays Our players in Canada.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-40](http://localhost:3000/test-guide/session?step=68-40) Photo 40 (asset 40) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 40 (asset 40) — open the full photograph.
- **Expected.** Viewer decodes 40.webp and displays Chess community.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-41](http://localhost:3000/test-guide/session?step=68-41) Photo 41 (asset 41) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 41 (asset 41) — open the full photograph.
- **Expected.** Viewer decodes 41.webp and displays Chess community.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-42](http://localhost:3000/test-guide/session?step=68-42) Photo 42 (asset 42) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 42 (asset 42) — open the full photograph.
- **Expected.** Viewer decodes 42.webp and displays Suren · Chennai.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-43](http://localhost:3000/test-guide/session?step=68-43) Photo 43 (asset 43) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 43 (asset 43) — open the full photograph.
- **Expected.** Viewer decodes 43.webp and displays Suren · Chennai.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-44](http://localhost:3000/test-guide/session?step=68-44) Photo 44 (asset 45) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 44 (asset 45) — open the full photograph.
- **Expected.** Viewer decodes 45.webp and displays Suren · Chennai.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-45](http://localhost:3000/test-guide/session?step=68-45) Photo 45 (asset 46) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 45 (asset 46) — open the full photograph.
- **Expected.** Viewer decodes 46.webp and displays Suren · Chennai.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-46](http://localhost:3000/test-guide/session?step=68-46) Photo 46 (asset 47) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 46 (asset 47) — open the full photograph.
- **Expected.** Viewer decodes 47.webp and displays Sivadarhani · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-47](http://localhost:3000/test-guide/session?step=68-47) Photo 47 (asset 48) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 47 (asset 48) — open the full photograph.
- **Expected.** Viewer decodes 48.webp and displays Sivadarhani · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-48](http://localhost:3000/test-guide/session?step=68-48) Photo 48 (asset 49) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 48 (asset 49) — open the full photograph.
- **Expected.** Viewer decodes 49.webp and displays Sivadarhani · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-49](http://localhost:3000/test-guide/session?step=68-49) Photo 49 (asset 50) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 49 (asset 50) — open the full photograph.
- **Expected.** Viewer decodes 50.webp and displays Sivadarhani · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-50](http://localhost:3000/test-guide/session?step=68-50) Photo 50 (asset 51) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 50 (asset 51) — open the full photograph.
- **Expected.** Viewer decodes 51.webp and displays Sivadarhani · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-51](http://localhost:3000/test-guide/session?step=68-51) Photo 51 (asset 52) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 51 (asset 52) — open the full photograph.
- **Expected.** Viewer decodes 52.webp and displays Sivadarhani · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-52](http://localhost:3000/test-guide/session?step=68-52) Photo 52 (asset 53) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 52 (asset 53) — open the full photograph.
- **Expected.** Viewer decodes 53.webp and displays Sivadarhani · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-53](http://localhost:3000/test-guide/session?step=68-53) Photo 53 (asset 54) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 53 (asset 54) — open the full photograph.
- **Expected.** Viewer decodes 54.webp and displays Sivadarhani · Tournament highlights.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-54](http://localhost:3000/test-guide/session?step=68-54) Photo 54 (asset 55) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 54 (asset 55) — open the full photograph.
- **Expected.** Viewer decodes 55.webp and displays Shubana · Qatar.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-55](http://localhost:3000/test-guide/session?step=68-55) Photo 55 (asset 56) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 55 (asset 56) — open the full photograph.
- **Expected.** Viewer decodes 56.webp and displays Shubana · Qatar.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-56](http://localhost:3000/test-guide/session?step=68-56) Photo 56 (asset 57) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 56 (asset 57) — open the full photograph.
- **Expected.** Viewer decodes 57.webp and displays Shubana · Qatar.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-57](http://localhost:3000/test-guide/session?step=68-57) Photo 57 (asset 58) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 57 (asset 58) — open the full photograph.
- **Expected.** Viewer decodes 58.webp and displays Shubana · Qatar.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-58](http://localhost:3000/test-guide/session?step=68-58) Photo 58 (asset 59) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 58 (asset 59) — open the full photograph.
- **Expected.** Viewer decodes 59.webp and displays Shubana · Qatar.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-59](http://localhost:3000/test-guide/session?step=68-59) Photo 59 (asset 60) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 59 (asset 60) — open the full photograph.
- **Expected.** Viewer decodes 60.webp and displays Shubana · Qatar.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-60](http://localhost:3000/test-guide/session?step=68-60) Photo 60 (asset 62) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 60 (asset 62) — open the full photograph.
- **Expected.** Viewer decodes 62.webp and displays Shubana · Qatar.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-61](http://localhost:3000/test-guide/session?step=68-61) Photo 61 (asset 63) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 61 (asset 63) — open the full photograph.
- **Expected.** Viewer decodes 63.webp and displays Shubana · Qatar.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-62](http://localhost:3000/test-guide/session?step=68-62) Photo 62 (asset 64) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 62 (asset 64) — open the full photograph.
- **Expected.** Viewer decodes 64.webp and displays Tournament awards · Oman.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-63](http://localhost:3000/test-guide/session?step=68-63) Photo 63 (asset 65) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 63 (asset 65) — open the full photograph.
- **Expected.** Viewer decodes 65.webp and displays Tournament awards · Oman.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-64](http://localhost:3000/test-guide/session?step=68-64) Photo 64 (asset 66) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 64 (asset 66) — open the full photograph.
- **Expected.** Viewer decodes 66.webp and displays Sivakarthik · Qatar.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-65](http://localhost:3000/test-guide/session?step=68-65) Photo 65 (asset 67) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 65 (asset 67) — open the full photograph.
- **Expected.** Viewer decodes 67.webp and displays Avinash · Qatar.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-66](http://localhost:3000/test-guide/session?step=68-66) Photo 66 (asset 68) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 66 (asset 68) — open the full photograph.
- **Expected.** Viewer decodes 68.webp and displays Sivakarthik · Qatar.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-67](http://localhost:3000/test-guide/session?step=68-67) Photo 67 (asset 69) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 67 (asset 69) — open the full photograph.
- **Expected.** Viewer decodes 69.webp and displays Avinash · Qatar.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-68](http://localhost:3000/test-guide/session?step=68-68) Photo 68 (asset 70) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 68 (asset 70) — open the full photograph.
- **Expected.** Viewer decodes 70.webp and displays Viswabala · Kuwait.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-69](http://localhost:3000/test-guide/session?step=68-69) Photo 69 (asset 78) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 69 (asset 78) — open the full photograph.
- **Expected.** Viewer decodes 78.webp and displays Ruthvik · Belgium.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-70](http://localhost:3000/test-guide/session?step=68-70) Photo 70 (asset 79) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 70 (asset 79) — open the full photograph.
- **Expected.** Viewer decodes 79.webp and displays Ruthvik · Belgium.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-71](http://localhost:3000/test-guide/session?step=68-71) Photo 71 (asset 80) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 71 (asset 80) — open the full photograph.
- **Expected.** Viewer decodes 80.webp and displays Ruthvik · Belgium.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-72](http://localhost:3000/test-guide/session?step=68-72) Photo 72 (asset 81) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 72 (asset 81) — open the full photograph.
- **Expected.** Viewer decodes 81.webp and displays Ruthvik · Belgium.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-73](http://localhost:3000/test-guide/session?step=68-73) Photo 73 (asset 82) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 73 (asset 82) — open the full photograph.
- **Expected.** Viewer decodes 82.webp and displays Ruthvik · Belgium.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-74](http://localhost:3000/test-guide/session?step=68-74) Photo 74 (asset 83) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 74 (asset 83) — open the full photograph.
- **Expected.** Viewer decodes 83.webp and displays Ruthvik · Belgium.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-75](http://localhost:3000/test-guide/session?step=68-75) Photo 75 (asset 1) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 75 (asset 1) — open the full photograph.
- **Expected.** Viewer decodes 1.webp and displays Ananchaperumal Pavanasam · Head coach.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-76](http://localhost:3000/test-guide/session?step=68-76) Photo 76 (asset 72) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 76 (asset 72) — open the full photograph.
- **Expected.** Viewer decodes 72.webp and displays R. Vinodh · Senior coach.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-77](http://localhost:3000/test-guide/session?step=68-77) Photo 77 (asset 73) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 77 (asset 73) — open the full photograph.
- **Expected.** Viewer decodes 73.webp and displays R. Vinodh · Senior coach.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-78](http://localhost:3000/test-guide/session?step=68-78) Photo 78 (asset 74) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 78 (asset 74) — open the full photograph.
- **Expected.** Viewer decodes 74.webp and displays R. Vinodh · Senior coach.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-79](http://localhost:3000/test-guide/session?step=68-79) Photo 79 (asset 75) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 79 (asset 75) — open the full photograph.
- **Expected.** Viewer decodes 75.webp and displays R. Vinodh · Senior coach.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-80](http://localhost:3000/test-guide/session?step=68-80) Photo 80 (asset 76) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 80 (asset 76) — open the full photograph.
- **Expected.** Viewer decodes 76.webp and displays R. Vinodh · Senior coach.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-81](http://localhost:3000/test-guide/session?step=68-81) Photo 81 (asset 77) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 81 (asset 77) — open the full photograph.
- **Expected.** Viewer decodes 77.webp and displays R. Vinodh · Senior coach.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-82](http://localhost:3000/test-guide/session?step=68-82) Photo 82 (asset 2) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 82 (asset 2) — open the full photograph.
- **Expected.** Viewer decodes 2.webp and displays Ganesh Aranganathan · Trainer.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-83](http://localhost:3000/test-guide/session?step=68-83) Photo 83 (asset 3) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 83 (asset 3) — open the full photograph.
- **Expected.** Viewer decodes 3.webp and displays Ganesh Aranganathan · Trainer.
- **Evidence.** Record the browser result and any assertion mismatch.

**[68-84](http://localhost:3000/test-guide/session?step=68-84) Photo 84 (asset 4) — open the full photograph**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 84 (asset 4) — open the full photograph.
- **Expected.** Viewer decodes 4.webp and displays Praveendar Sing C. · Trainer.
- **Evidence.** Record the browser result and any assertion mismatch.


### Module 69 — Gallery navigation and keyboard controls

**[69-1](http://localhost:3000/test-guide/session?step=69-1) Photo 1 (asset 17) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 1 (asset 17) — go back by keyboard.
- **Expected.** The viewer shows photo 84 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-2](http://localhost:3000/test-guide/session?step=69-2) Photo 2 (asset 71) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 2 (asset 71) — go forward by keyboard.
- **Expected.** The viewer shows photo 3 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-3](http://localhost:3000/test-guide/session?step=69-3) Photo 3 (asset 25) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 3 (asset 25) — go back by button.
- **Expected.** The viewer shows photo 2 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-4](http://localhost:3000/test-guide/session?step=69-4) Photo 4 (asset 44) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 4 (asset 44) — go forward by button.
- **Expected.** The viewer shows photo 5 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-5](http://localhost:3000/test-guide/session?step=69-5) Photo 5 (asset 84) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 5 (asset 84) — go back by keyboard.
- **Expected.** The viewer shows photo 4 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-6](http://localhost:3000/test-guide/session?step=69-6) Photo 6 (asset 36) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 6 (asset 36) — go forward by keyboard.
- **Expected.** The viewer shows photo 7 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-7](http://localhost:3000/test-guide/session?step=69-7) Photo 7 (asset 61) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 7 (asset 61) — go back by button.
- **Expected.** The viewer shows photo 6 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-8](http://localhost:3000/test-guide/session?step=69-8) Photo 8 (asset 30) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 8 (asset 30) — go forward by button.
- **Expected.** The viewer shows photo 9 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-9](http://localhost:3000/test-guide/session?step=69-9) Photo 9 (asset 5) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 9 (asset 5) — go back by keyboard.
- **Expected.** The viewer shows photo 8 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-10](http://localhost:3000/test-guide/session?step=69-10) Photo 10 (asset 6) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 10 (asset 6) — go forward by keyboard.
- **Expected.** The viewer shows photo 11 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-11](http://localhost:3000/test-guide/session?step=69-11) Photo 11 (asset 7) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 11 (asset 7) — go back by button.
- **Expected.** The viewer shows photo 10 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-12](http://localhost:3000/test-guide/session?step=69-12) Photo 12 (asset 8) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 12 (asset 8) — go forward by button.
- **Expected.** The viewer shows photo 13 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-13](http://localhost:3000/test-guide/session?step=69-13) Photo 13 (asset 9) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 13 (asset 9) — go back by keyboard.
- **Expected.** The viewer shows photo 12 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-14](http://localhost:3000/test-guide/session?step=69-14) Photo 14 (asset 10) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 14 (asset 10) — go forward by keyboard.
- **Expected.** The viewer shows photo 15 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-15](http://localhost:3000/test-guide/session?step=69-15) Photo 15 (asset 11) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 15 (asset 11) — go back by button.
- **Expected.** The viewer shows photo 14 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-16](http://localhost:3000/test-guide/session?step=69-16) Photo 16 (asset 12) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 16 (asset 12) — go forward by button.
- **Expected.** The viewer shows photo 17 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-17](http://localhost:3000/test-guide/session?step=69-17) Photo 17 (asset 13) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 17 (asset 13) — go back by keyboard.
- **Expected.** The viewer shows photo 16 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-18](http://localhost:3000/test-guide/session?step=69-18) Photo 18 (asset 14) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 18 (asset 14) — go forward by keyboard.
- **Expected.** The viewer shows photo 19 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-19](http://localhost:3000/test-guide/session?step=69-19) Photo 19 (asset 15) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 19 (asset 15) — go back by button.
- **Expected.** The viewer shows photo 18 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-20](http://localhost:3000/test-guide/session?step=69-20) Photo 20 (asset 16) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 20 (asset 16) — go forward by button.
- **Expected.** The viewer shows photo 21 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-21](http://localhost:3000/test-guide/session?step=69-21) Photo 21 (asset 18) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 21 (asset 18) — go back by keyboard.
- **Expected.** The viewer shows photo 20 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-22](http://localhost:3000/test-guide/session?step=69-22) Photo 22 (asset 19) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 22 (asset 19) — go forward by keyboard.
- **Expected.** The viewer shows photo 23 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-23](http://localhost:3000/test-guide/session?step=69-23) Photo 23 (asset 20) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 23 (asset 20) — go back by button.
- **Expected.** The viewer shows photo 22 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-24](http://localhost:3000/test-guide/session?step=69-24) Photo 24 (asset 21) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 24 (asset 21) — go forward by button.
- **Expected.** The viewer shows photo 25 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-25](http://localhost:3000/test-guide/session?step=69-25) Photo 25 (asset 22) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 25 (asset 22) — go back by keyboard.
- **Expected.** The viewer shows photo 24 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-26](http://localhost:3000/test-guide/session?step=69-26) Photo 26 (asset 23) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 26 (asset 23) — go forward by keyboard.
- **Expected.** The viewer shows photo 27 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-27](http://localhost:3000/test-guide/session?step=69-27) Photo 27 (asset 24) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 27 (asset 24) — go back by button.
- **Expected.** The viewer shows photo 26 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-28](http://localhost:3000/test-guide/session?step=69-28) Photo 28 (asset 26) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 28 (asset 26) — go forward by button.
- **Expected.** The viewer shows photo 29 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-29](http://localhost:3000/test-guide/session?step=69-29) Photo 29 (asset 27) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 29 (asset 27) — go back by keyboard.
- **Expected.** The viewer shows photo 28 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-30](http://localhost:3000/test-guide/session?step=69-30) Photo 30 (asset 28) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 30 (asset 28) — go forward by keyboard.
- **Expected.** The viewer shows photo 31 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-31](http://localhost:3000/test-guide/session?step=69-31) Photo 31 (asset 29) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 31 (asset 29) — go back by button.
- **Expected.** The viewer shows photo 30 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-32](http://localhost:3000/test-guide/session?step=69-32) Photo 32 (asset 31) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 32 (asset 31) — go forward by button.
- **Expected.** The viewer shows photo 33 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-33](http://localhost:3000/test-guide/session?step=69-33) Photo 33 (asset 32) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 33 (asset 32) — go back by keyboard.
- **Expected.** The viewer shows photo 32 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-34](http://localhost:3000/test-guide/session?step=69-34) Photo 34 (asset 33) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 34 (asset 33) — go forward by keyboard.
- **Expected.** The viewer shows photo 35 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-35](http://localhost:3000/test-guide/session?step=69-35) Photo 35 (asset 34) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 35 (asset 34) — go back by button.
- **Expected.** The viewer shows photo 34 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-36](http://localhost:3000/test-guide/session?step=69-36) Photo 36 (asset 35) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 36 (asset 35) — go forward by button.
- **Expected.** The viewer shows photo 37 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-37](http://localhost:3000/test-guide/session?step=69-37) Photo 37 (asset 37) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 37 (asset 37) — go back by keyboard.
- **Expected.** The viewer shows photo 36 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-38](http://localhost:3000/test-guide/session?step=69-38) Photo 38 (asset 38) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 38 (asset 38) — go forward by keyboard.
- **Expected.** The viewer shows photo 39 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-39](http://localhost:3000/test-guide/session?step=69-39) Photo 39 (asset 39) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 39 (asset 39) — go back by button.
- **Expected.** The viewer shows photo 38 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-40](http://localhost:3000/test-guide/session?step=69-40) Photo 40 (asset 40) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 40 (asset 40) — go forward by button.
- **Expected.** The viewer shows photo 41 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-41](http://localhost:3000/test-guide/session?step=69-41) Photo 41 (asset 41) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 41 (asset 41) — go back by keyboard.
- **Expected.** The viewer shows photo 40 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-42](http://localhost:3000/test-guide/session?step=69-42) Photo 42 (asset 42) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 42 (asset 42) — go forward by keyboard.
- **Expected.** The viewer shows photo 43 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-43](http://localhost:3000/test-guide/session?step=69-43) Photo 43 (asset 43) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 43 (asset 43) — go back by button.
- **Expected.** The viewer shows photo 42 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-44](http://localhost:3000/test-guide/session?step=69-44) Photo 44 (asset 45) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 44 (asset 45) — go forward by button.
- **Expected.** The viewer shows photo 45 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-45](http://localhost:3000/test-guide/session?step=69-45) Photo 45 (asset 46) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 45 (asset 46) — go back by keyboard.
- **Expected.** The viewer shows photo 44 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-46](http://localhost:3000/test-guide/session?step=69-46) Photo 46 (asset 47) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 46 (asset 47) — go forward by keyboard.
- **Expected.** The viewer shows photo 47 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-47](http://localhost:3000/test-guide/session?step=69-47) Photo 47 (asset 48) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 47 (asset 48) — go back by button.
- **Expected.** The viewer shows photo 46 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-48](http://localhost:3000/test-guide/session?step=69-48) Photo 48 (asset 49) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 48 (asset 49) — go forward by button.
- **Expected.** The viewer shows photo 49 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-49](http://localhost:3000/test-guide/session?step=69-49) Photo 49 (asset 50) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 49 (asset 50) — go back by keyboard.
- **Expected.** The viewer shows photo 48 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-50](http://localhost:3000/test-guide/session?step=69-50) Photo 50 (asset 51) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 50 (asset 51) — go forward by keyboard.
- **Expected.** The viewer shows photo 51 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-51](http://localhost:3000/test-guide/session?step=69-51) Photo 51 (asset 52) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 51 (asset 52) — go back by button.
- **Expected.** The viewer shows photo 50 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-52](http://localhost:3000/test-guide/session?step=69-52) Photo 52 (asset 53) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 52 (asset 53) — go forward by button.
- **Expected.** The viewer shows photo 53 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-53](http://localhost:3000/test-guide/session?step=69-53) Photo 53 (asset 54) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 53 (asset 54) — go back by keyboard.
- **Expected.** The viewer shows photo 52 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-54](http://localhost:3000/test-guide/session?step=69-54) Photo 54 (asset 55) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 54 (asset 55) — go forward by keyboard.
- **Expected.** The viewer shows photo 55 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-55](http://localhost:3000/test-guide/session?step=69-55) Photo 55 (asset 56) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 55 (asset 56) — go back by button.
- **Expected.** The viewer shows photo 54 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-56](http://localhost:3000/test-guide/session?step=69-56) Photo 56 (asset 57) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 56 (asset 57) — go forward by button.
- **Expected.** The viewer shows photo 57 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-57](http://localhost:3000/test-guide/session?step=69-57) Photo 57 (asset 58) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 57 (asset 58) — go back by keyboard.
- **Expected.** The viewer shows photo 56 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-58](http://localhost:3000/test-guide/session?step=69-58) Photo 58 (asset 59) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 58 (asset 59) — go forward by keyboard.
- **Expected.** The viewer shows photo 59 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-59](http://localhost:3000/test-guide/session?step=69-59) Photo 59 (asset 60) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 59 (asset 60) — go back by button.
- **Expected.** The viewer shows photo 58 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-60](http://localhost:3000/test-guide/session?step=69-60) Photo 60 (asset 62) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 60 (asset 62) — go forward by button.
- **Expected.** The viewer shows photo 61 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-61](http://localhost:3000/test-guide/session?step=69-61) Photo 61 (asset 63) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 61 (asset 63) — go back by keyboard.
- **Expected.** The viewer shows photo 60 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-62](http://localhost:3000/test-guide/session?step=69-62) Photo 62 (asset 64) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 62 (asset 64) — go forward by keyboard.
- **Expected.** The viewer shows photo 63 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-63](http://localhost:3000/test-guide/session?step=69-63) Photo 63 (asset 65) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 63 (asset 65) — go back by button.
- **Expected.** The viewer shows photo 62 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-64](http://localhost:3000/test-guide/session?step=69-64) Photo 64 (asset 66) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 64 (asset 66) — go forward by button.
- **Expected.** The viewer shows photo 65 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-65](http://localhost:3000/test-guide/session?step=69-65) Photo 65 (asset 67) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 65 (asset 67) — go back by keyboard.
- **Expected.** The viewer shows photo 64 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-66](http://localhost:3000/test-guide/session?step=69-66) Photo 66 (asset 68) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 66 (asset 68) — go forward by keyboard.
- **Expected.** The viewer shows photo 67 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-67](http://localhost:3000/test-guide/session?step=69-67) Photo 67 (asset 69) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 67 (asset 69) — go back by button.
- **Expected.** The viewer shows photo 66 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-68](http://localhost:3000/test-guide/session?step=69-68) Photo 68 (asset 70) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 68 (asset 70) — go forward by button.
- **Expected.** The viewer shows photo 69 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-69](http://localhost:3000/test-guide/session?step=69-69) Photo 69 (asset 78) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 69 (asset 78) — go back by keyboard.
- **Expected.** The viewer shows photo 68 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-70](http://localhost:3000/test-guide/session?step=69-70) Photo 70 (asset 79) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 70 (asset 79) — go forward by keyboard.
- **Expected.** The viewer shows photo 71 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-71](http://localhost:3000/test-guide/session?step=69-71) Photo 71 (asset 80) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 71 (asset 80) — go back by button.
- **Expected.** The viewer shows photo 70 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-72](http://localhost:3000/test-guide/session?step=69-72) Photo 72 (asset 81) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 72 (asset 81) — go forward by button.
- **Expected.** The viewer shows photo 73 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-73](http://localhost:3000/test-guide/session?step=69-73) Photo 73 (asset 82) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 73 (asset 82) — go back by keyboard.
- **Expected.** The viewer shows photo 72 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-74](http://localhost:3000/test-guide/session?step=69-74) Photo 74 (asset 83) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 74 (asset 83) — go forward by keyboard.
- **Expected.** The viewer shows photo 75 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-75](http://localhost:3000/test-guide/session?step=69-75) Photo 75 (asset 1) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 75 (asset 1) — go back by button.
- **Expected.** The viewer shows photo 74 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-76](http://localhost:3000/test-guide/session?step=69-76) Photo 76 (asset 72) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 76 (asset 72) — go forward by button.
- **Expected.** The viewer shows photo 77 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-77](http://localhost:3000/test-guide/session?step=69-77) Photo 77 (asset 73) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 77 (asset 73) — go back by keyboard.
- **Expected.** The viewer shows photo 76 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-78](http://localhost:3000/test-guide/session?step=69-78) Photo 78 (asset 74) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 78 (asset 74) — go forward by keyboard.
- **Expected.** The viewer shows photo 79 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-79](http://localhost:3000/test-guide/session?step=69-79) Photo 79 (asset 75) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 79 (asset 75) — go back by button.
- **Expected.** The viewer shows photo 78 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-80](http://localhost:3000/test-guide/session?step=69-80) Photo 80 (asset 76) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 80 (asset 76) — go forward by button.
- **Expected.** The viewer shows photo 81 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-81](http://localhost:3000/test-guide/session?step=69-81) Photo 81 (asset 77) — go back by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 81 (asset 77) — go back by keyboard.
- **Expected.** The viewer shows photo 80 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-82](http://localhost:3000/test-guide/session?step=69-82) Photo 82 (asset 2) — go forward by keyboard**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 82 (asset 2) — go forward by keyboard.
- **Expected.** The viewer shows photo 83 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-83](http://localhost:3000/test-guide/session?step=69-83) Photo 83 (asset 3) — go back by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 83 (asset 3) — go back by button.
- **Expected.** The viewer shows photo 82 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.

**[69-84](http://localhost:3000/test-guide/session?step=69-84) Photo 84 (asset 4) — go forward by button**

- **Role and start.** Guest at `/achievements`.
- **Action.** At /achievements, Photo 84 (asset 4) — go forward by button.
- **Expected.** The viewer shows photo 1 of 84 with the matching file.
- **Evidence.** Record the browser result and any assertion mismatch.


### Module 70 — Homepage and admissions at 360 × 800

**[70-1](http://localhost:3000/test-guide/session?step=70-1) 360px — check page width**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — check page width.
- **Expected.** No horizontal page overflow.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-2](http://localhost:3000/test-guide/session?step=70-2) 360px — read the main heading**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — read the main heading.
- **Expected.** The academy name appears in one primary heading.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-3](http://localhost:3000/test-guide/session?step=70-3) 360px — inspect the crest**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect the crest.
- **Expected.** The academy crest loads.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-4](http://localhost:3000/test-guide/session?step=70-4) 360px — locate the trial button**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — locate the trial button.
- **Expected.** The button fits in the first screen.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-5](http://localhost:3000/test-guide/session?step=70-5) 360px — inspect Classes & fees**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect Classes & fees.
- **Expected.** Visible link points to /plans
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-6](http://localhost:3000/test-guide/session?step=70-6) 360px — inspect Meet the team**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect Meet the team.
- **Expected.** Visible link points to /coaches
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-7](http://localhost:3000/test-guide/session?step=70-7) 360px — inspect Courses**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect Courses.
- **Expected.** Visible link points to /courses
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-8](http://localhost:3000/test-guide/session?step=70-8) 360px — inspect Play chess**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect Play chess.
- **Expected.** Visible link points to /play
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-9](http://localhost:3000/test-guide/session?step=70-9) 360px — inspect Ask about private coaching rates**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect Ask about private coaching rates.
- **Expected.** Visible link points to https://wa.me/919629223331?text=Please%20share%20one-to-one%20coaching%20rates
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-10](http://localhost:3000/test-guide/session?step=70-10) 360px — inspect Arrange payment on WhatsApp**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect Arrange payment on WhatsApp.
- **Expected.** Visible link points to https://wa.me/919629223331
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-11](http://localhost:3000/test-guide/session?step=70-11) 360px — inspect Call +91 96292 23331**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect Call +91 96292 23331.
- **Expected.** Visible link points to tel:+919629223331
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-12](http://localhost:3000/test-guide/session?step=70-12) 360px — inspect Instagram @chanakkya_chess_academy**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect Instagram @chanakkya_chess_academy.
- **Expected.** Visible link points to https://www.instagram.com/chanakkya_chess_academy/
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-13](http://localhost:3000/test-guide/session?step=70-13) 360px — inspect Ananchaperumal Pavanasam**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect Ananchaperumal Pavanasam.
- **Expected.** Coach portrait 1 and credential “FIDE Master” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-14](http://localhost:3000/test-guide/session?step=70-14) 360px — inspect R. Vinodh**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect R. Vinodh.
- **Expected.** Coach portrait 75 and credential “21 years” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-15](http://localhost:3000/test-guide/session?step=70-15) 360px — inspect Ganesh Aranganathan**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect Ganesh Aranganathan.
- **Expected.** Coach portrait 2 and credential “university chess player” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-16](http://localhost:3000/test-guide/session?step=70-16) 360px — inspect Praveendar Sing C.**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect Praveendar Sing C..
- **Expected.** Coach portrait 4 and credential “Senior State Arbiter” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-17](http://localhost:3000/test-guide/session?step=70-17) 360px — compare In person fees**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — compare In person fees.
- **Expected.** ₹700 per month
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-18](http://localhost:3000/test-guide/session?step=70-18) 360px — compare Online worldwide fees**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — compare Online worldwide fees.
- **Expected.** ₹2,000–₹7,000 per month
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-19](http://localhost:3000/test-guide/session?step=70-19) 360px — find Ladies Club, Block 26**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — find Ladies Club, Block 26.
- **Expected.** One branch lists Ladies Club, Block 26
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-20](http://localhost:3000/test-guide/session?step=70-20) 360px — find Ragevenda City**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — find Ragevenda City.
- **Expected.** One branch lists Ragevenda City
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-21](http://localhost:3000/test-guide/session?step=70-21) 360px — find Arch Gate**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — find Arch Gate.
- **Expected.** One branch lists Arch Gate
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-22](http://localhost:3000/test-guide/session?step=70-22) 360px — find Mullai School**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — find Mullai School.
- **Expected.** One branch lists Mullai School
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-23](http://localhost:3000/test-guide/session?step=70-23) 360px — find Chidambaram (Online)**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — find Chidambaram (Online).
- **Expected.** One branch lists Chidambaram (Online)
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-24](http://localhost:3000/test-guide/session?step=70-24) 360px — check official site label and branch count**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — check official site label and branch count.
- **Expected.** Official website and four branches are shown.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-25](http://localhost:3000/test-guide/session?step=70-25) 360px — count highlights**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — count highlights.
- **Expected.** Eight student highlights appear.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-26](http://localhost:3000/test-guide/session?step=70-26) 360px — find all achievements**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — find all achievements.
- **Expected.** Gallery link leads to /achievements.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-27](http://localhost:3000/test-guide/session?step=70-27) 360px — advance the spotlight**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — advance the spotlight.
- **Expected.** The featured student changes and playback pauses.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-28](http://localhost:3000/test-guide/session?step=70-28) 360px — return to the previous student**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — return to the previous student.
- **Expected.** The previous portrait decodes.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-29](http://localhost:3000/test-guide/session?step=70-29) 360px — scroll the achievements rail**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — scroll the achievements rail.
- **Expected.** The first thumbnail moves left.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-30](http://localhost:3000/test-guide/session?step=70-30) 360px — inspect the trial dialog**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect the trial dialog.
- **Expected.** All fields fit horizontally.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-31](http://localhost:3000/test-guide/session?step=70-31) 360px — validate parent with "   "**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — validate parent with "   ".
- **Expected.** Browser rejects the invalid parent value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-32](http://localhost:3000/test-guide/session?step=70-32) 360px — validate student with "  "**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — validate student with "  ".
- **Expected.** Browser rejects the invalid student value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-33](http://localhost:3000/test-guide/session?step=70-33) 360px — validate age with "0"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — validate age with "0".
- **Expected.** Browser rejects the invalid age value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-34](http://localhost:3000/test-guide/session?step=70-34) 360px — validate age with "100"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — validate age with "100".
- **Expected.** Browser rejects the invalid age value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-35](http://localhost:3000/test-guide/session?step=70-35) 360px — validate phone with "123"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — validate phone with "123".
- **Expected.** Browser rejects the invalid phone value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-36](http://localhost:3000/test-guide/session?step=70-36) 360px — validate email with "wrong@"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — validate email with "wrong@".
- **Expected.** Browser rejects the invalid email value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-37](http://localhost:3000/test-guide/session?step=70-37) 360px — choose in-person classes**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — choose in-person classes.
- **Expected.** All three in-person branches are available and selection is mandatory.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-38](http://localhost:3000/test-guide/session?step=70-38) 360px — switch to online classes**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — switch to online classes.
- **Expected.** Branch selection disappears.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-39](http://localhost:3000/test-guide/session?step=70-39) 360px — inspect the levels**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — inspect the levels.
- **Expected.** Four experience choices are available.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-40](http://localhost:3000/test-guide/session?step=70-40) 360px — simulate a 500 response without sending an enquiry**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — simulate a 500 response without sending an enquiry.
- **Expected.** An error appears and input is retained.
- **Evidence.** Record the browser result and any assertion mismatch.

**[70-41](http://localhost:3000/test-guide/session?step=70-41) 360px — simulate a 201 response without sending an enquiry**

- **Role and start.** Guest at `/`.
- **Action.** At /, 360px — simulate a 201 response without sending an enquiry.
- **Expected.** Receipt appears with a private WhatsApp handoff and no booking promise.
- **Evidence.** Record the browser result and any assertion mismatch.


### Module 71 — Homepage and admissions at 390 × 844

**[71-1](http://localhost:3000/test-guide/session?step=71-1) 390px — check page width**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — check page width.
- **Expected.** No horizontal page overflow.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-2](http://localhost:3000/test-guide/session?step=71-2) 390px — read the main heading**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — read the main heading.
- **Expected.** The academy name appears in one primary heading.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-3](http://localhost:3000/test-guide/session?step=71-3) 390px — inspect the crest**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect the crest.
- **Expected.** The academy crest loads.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-4](http://localhost:3000/test-guide/session?step=71-4) 390px — locate the trial button**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — locate the trial button.
- **Expected.** The button fits in the first screen.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-5](http://localhost:3000/test-guide/session?step=71-5) 390px — inspect Classes & fees**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect Classes & fees.
- **Expected.** Visible link points to /plans
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-6](http://localhost:3000/test-guide/session?step=71-6) 390px — inspect Meet the team**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect Meet the team.
- **Expected.** Visible link points to /coaches
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-7](http://localhost:3000/test-guide/session?step=71-7) 390px — inspect Courses**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect Courses.
- **Expected.** Visible link points to /courses
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-8](http://localhost:3000/test-guide/session?step=71-8) 390px — inspect Play chess**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect Play chess.
- **Expected.** Visible link points to /play
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-9](http://localhost:3000/test-guide/session?step=71-9) 390px — inspect Ask about private coaching rates**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect Ask about private coaching rates.
- **Expected.** Visible link points to https://wa.me/919629223331?text=Please%20share%20one-to-one%20coaching%20rates
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-10](http://localhost:3000/test-guide/session?step=71-10) 390px — inspect Arrange payment on WhatsApp**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect Arrange payment on WhatsApp.
- **Expected.** Visible link points to https://wa.me/919629223331
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-11](http://localhost:3000/test-guide/session?step=71-11) 390px — inspect Call +91 96292 23331**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect Call +91 96292 23331.
- **Expected.** Visible link points to tel:+919629223331
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-12](http://localhost:3000/test-guide/session?step=71-12) 390px — inspect Instagram @chanakkya_chess_academy**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect Instagram @chanakkya_chess_academy.
- **Expected.** Visible link points to https://www.instagram.com/chanakkya_chess_academy/
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-13](http://localhost:3000/test-guide/session?step=71-13) 390px — inspect Ananchaperumal Pavanasam**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect Ananchaperumal Pavanasam.
- **Expected.** Coach portrait 1 and credential “FIDE Master” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-14](http://localhost:3000/test-guide/session?step=71-14) 390px — inspect R. Vinodh**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect R. Vinodh.
- **Expected.** Coach portrait 75 and credential “21 years” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-15](http://localhost:3000/test-guide/session?step=71-15) 390px — inspect Ganesh Aranganathan**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect Ganesh Aranganathan.
- **Expected.** Coach portrait 2 and credential “university chess player” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-16](http://localhost:3000/test-guide/session?step=71-16) 390px — inspect Praveendar Sing C.**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect Praveendar Sing C..
- **Expected.** Coach portrait 4 and credential “Senior State Arbiter” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-17](http://localhost:3000/test-guide/session?step=71-17) 390px — compare In person fees**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — compare In person fees.
- **Expected.** ₹700 per month
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-18](http://localhost:3000/test-guide/session?step=71-18) 390px — compare Online worldwide fees**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — compare Online worldwide fees.
- **Expected.** ₹2,000–₹7,000 per month
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-19](http://localhost:3000/test-guide/session?step=71-19) 390px — find Ladies Club, Block 26**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — find Ladies Club, Block 26.
- **Expected.** One branch lists Ladies Club, Block 26
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-20](http://localhost:3000/test-guide/session?step=71-20) 390px — find Ragevenda City**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — find Ragevenda City.
- **Expected.** One branch lists Ragevenda City
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-21](http://localhost:3000/test-guide/session?step=71-21) 390px — find Arch Gate**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — find Arch Gate.
- **Expected.** One branch lists Arch Gate
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-22](http://localhost:3000/test-guide/session?step=71-22) 390px — find Mullai School**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — find Mullai School.
- **Expected.** One branch lists Mullai School
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-23](http://localhost:3000/test-guide/session?step=71-23) 390px — find Chidambaram (Online)**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — find Chidambaram (Online).
- **Expected.** One branch lists Chidambaram (Online)
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-24](http://localhost:3000/test-guide/session?step=71-24) 390px — check official site label and branch count**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — check official site label and branch count.
- **Expected.** Official website and four branches are shown.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-25](http://localhost:3000/test-guide/session?step=71-25) 390px — count highlights**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — count highlights.
- **Expected.** Eight student highlights appear.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-26](http://localhost:3000/test-guide/session?step=71-26) 390px — find all achievements**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — find all achievements.
- **Expected.** Gallery link leads to /achievements.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-27](http://localhost:3000/test-guide/session?step=71-27) 390px — advance the spotlight**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — advance the spotlight.
- **Expected.** The featured student changes and playback pauses.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-28](http://localhost:3000/test-guide/session?step=71-28) 390px — return to the previous student**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — return to the previous student.
- **Expected.** The previous portrait decodes.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-29](http://localhost:3000/test-guide/session?step=71-29) 390px — scroll the achievements rail**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — scroll the achievements rail.
- **Expected.** The first thumbnail moves left.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-30](http://localhost:3000/test-guide/session?step=71-30) 390px — inspect the trial dialog**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect the trial dialog.
- **Expected.** All fields fit horizontally.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-31](http://localhost:3000/test-guide/session?step=71-31) 390px — validate parent with "   "**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — validate parent with "   ".
- **Expected.** Browser rejects the invalid parent value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-32](http://localhost:3000/test-guide/session?step=71-32) 390px — validate student with "  "**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — validate student with "  ".
- **Expected.** Browser rejects the invalid student value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-33](http://localhost:3000/test-guide/session?step=71-33) 390px — validate age with "0"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — validate age with "0".
- **Expected.** Browser rejects the invalid age value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-34](http://localhost:3000/test-guide/session?step=71-34) 390px — validate age with "100"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — validate age with "100".
- **Expected.** Browser rejects the invalid age value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-35](http://localhost:3000/test-guide/session?step=71-35) 390px — validate phone with "123"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — validate phone with "123".
- **Expected.** Browser rejects the invalid phone value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-36](http://localhost:3000/test-guide/session?step=71-36) 390px — validate email with "wrong@"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — validate email with "wrong@".
- **Expected.** Browser rejects the invalid email value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-37](http://localhost:3000/test-guide/session?step=71-37) 390px — choose in-person classes**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — choose in-person classes.
- **Expected.** All three in-person branches are available and selection is mandatory.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-38](http://localhost:3000/test-guide/session?step=71-38) 390px — switch to online classes**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — switch to online classes.
- **Expected.** Branch selection disappears.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-39](http://localhost:3000/test-guide/session?step=71-39) 390px — inspect the levels**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — inspect the levels.
- **Expected.** Four experience choices are available.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-40](http://localhost:3000/test-guide/session?step=71-40) 390px — simulate a 500 response without sending an enquiry**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — simulate a 500 response without sending an enquiry.
- **Expected.** An error appears and input is retained.
- **Evidence.** Record the browser result and any assertion mismatch.

**[71-41](http://localhost:3000/test-guide/session?step=71-41) 390px — simulate a 201 response without sending an enquiry**

- **Role and start.** Guest at `/`.
- **Action.** At /, 390px — simulate a 201 response without sending an enquiry.
- **Expected.** Receipt appears with a private WhatsApp handoff and no booking promise.
- **Evidence.** Record the browser result and any assertion mismatch.


### Module 72 — Homepage and admissions at 768 × 1024

**[72-1](http://localhost:3000/test-guide/session?step=72-1) 768px — check page width**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — check page width.
- **Expected.** No horizontal page overflow.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-2](http://localhost:3000/test-guide/session?step=72-2) 768px — read the main heading**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — read the main heading.
- **Expected.** The academy name appears in one primary heading.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-3](http://localhost:3000/test-guide/session?step=72-3) 768px — inspect the crest**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect the crest.
- **Expected.** The academy crest loads.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-4](http://localhost:3000/test-guide/session?step=72-4) 768px — locate the trial button**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — locate the trial button.
- **Expected.** The button fits in the first screen.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-5](http://localhost:3000/test-guide/session?step=72-5) 768px — inspect Classes & fees**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect Classes & fees.
- **Expected.** Visible link points to /plans
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-6](http://localhost:3000/test-guide/session?step=72-6) 768px — inspect Meet the team**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect Meet the team.
- **Expected.** Visible link points to /coaches
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-7](http://localhost:3000/test-guide/session?step=72-7) 768px — inspect Courses**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect Courses.
- **Expected.** Visible link points to /courses
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-8](http://localhost:3000/test-guide/session?step=72-8) 768px — inspect Play chess**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect Play chess.
- **Expected.** Visible link points to /play
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-9](http://localhost:3000/test-guide/session?step=72-9) 768px — inspect Ask about private coaching rates**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect Ask about private coaching rates.
- **Expected.** Visible link points to https://wa.me/919629223331?text=Please%20share%20one-to-one%20coaching%20rates
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-10](http://localhost:3000/test-guide/session?step=72-10) 768px — inspect Arrange payment on WhatsApp**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect Arrange payment on WhatsApp.
- **Expected.** Visible link points to https://wa.me/919629223331
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-11](http://localhost:3000/test-guide/session?step=72-11) 768px — inspect Call +91 96292 23331**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect Call +91 96292 23331.
- **Expected.** Visible link points to tel:+919629223331
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-12](http://localhost:3000/test-guide/session?step=72-12) 768px — inspect Instagram @chanakkya_chess_academy**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect Instagram @chanakkya_chess_academy.
- **Expected.** Visible link points to https://www.instagram.com/chanakkya_chess_academy/
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-13](http://localhost:3000/test-guide/session?step=72-13) 768px — inspect Ananchaperumal Pavanasam**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect Ananchaperumal Pavanasam.
- **Expected.** Coach portrait 1 and credential “FIDE Master” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-14](http://localhost:3000/test-guide/session?step=72-14) 768px — inspect R. Vinodh**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect R. Vinodh.
- **Expected.** Coach portrait 75 and credential “21 years” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-15](http://localhost:3000/test-guide/session?step=72-15) 768px — inspect Ganesh Aranganathan**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect Ganesh Aranganathan.
- **Expected.** Coach portrait 2 and credential “university chess player” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-16](http://localhost:3000/test-guide/session?step=72-16) 768px — inspect Praveendar Sing C.**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect Praveendar Sing C..
- **Expected.** Coach portrait 4 and credential “Senior State Arbiter” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-17](http://localhost:3000/test-guide/session?step=72-17) 768px — compare In person fees**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — compare In person fees.
- **Expected.** ₹700 per month
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-18](http://localhost:3000/test-guide/session?step=72-18) 768px — compare Online worldwide fees**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — compare Online worldwide fees.
- **Expected.** ₹2,000–₹7,000 per month
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-19](http://localhost:3000/test-guide/session?step=72-19) 768px — find Ladies Club, Block 26**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — find Ladies Club, Block 26.
- **Expected.** One branch lists Ladies Club, Block 26
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-20](http://localhost:3000/test-guide/session?step=72-20) 768px — find Ragevenda City**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — find Ragevenda City.
- **Expected.** One branch lists Ragevenda City
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-21](http://localhost:3000/test-guide/session?step=72-21) 768px — find Arch Gate**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — find Arch Gate.
- **Expected.** One branch lists Arch Gate
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-22](http://localhost:3000/test-guide/session?step=72-22) 768px — find Mullai School**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — find Mullai School.
- **Expected.** One branch lists Mullai School
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-23](http://localhost:3000/test-guide/session?step=72-23) 768px — find Chidambaram (Online)**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — find Chidambaram (Online).
- **Expected.** One branch lists Chidambaram (Online)
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-24](http://localhost:3000/test-guide/session?step=72-24) 768px — check official site label and branch count**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — check official site label and branch count.
- **Expected.** Official website and four branches are shown.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-25](http://localhost:3000/test-guide/session?step=72-25) 768px — count highlights**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — count highlights.
- **Expected.** Eight student highlights appear.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-26](http://localhost:3000/test-guide/session?step=72-26) 768px — find all achievements**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — find all achievements.
- **Expected.** Gallery link leads to /achievements.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-27](http://localhost:3000/test-guide/session?step=72-27) 768px — advance the spotlight**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — advance the spotlight.
- **Expected.** The featured student changes and playback pauses.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-28](http://localhost:3000/test-guide/session?step=72-28) 768px — return to the previous student**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — return to the previous student.
- **Expected.** The previous portrait decodes.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-29](http://localhost:3000/test-guide/session?step=72-29) 768px — scroll the achievements rail**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — scroll the achievements rail.
- **Expected.** The first thumbnail moves left.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-30](http://localhost:3000/test-guide/session?step=72-30) 768px — inspect the trial dialog**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect the trial dialog.
- **Expected.** All fields fit horizontally.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-31](http://localhost:3000/test-guide/session?step=72-31) 768px — validate parent with "   "**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — validate parent with "   ".
- **Expected.** Browser rejects the invalid parent value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-32](http://localhost:3000/test-guide/session?step=72-32) 768px — validate student with "  "**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — validate student with "  ".
- **Expected.** Browser rejects the invalid student value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-33](http://localhost:3000/test-guide/session?step=72-33) 768px — validate age with "0"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — validate age with "0".
- **Expected.** Browser rejects the invalid age value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-34](http://localhost:3000/test-guide/session?step=72-34) 768px — validate age with "100"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — validate age with "100".
- **Expected.** Browser rejects the invalid age value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-35](http://localhost:3000/test-guide/session?step=72-35) 768px — validate phone with "123"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — validate phone with "123".
- **Expected.** Browser rejects the invalid phone value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-36](http://localhost:3000/test-guide/session?step=72-36) 768px — validate email with "wrong@"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — validate email with "wrong@".
- **Expected.** Browser rejects the invalid email value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-37](http://localhost:3000/test-guide/session?step=72-37) 768px — choose in-person classes**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — choose in-person classes.
- **Expected.** All three in-person branches are available and selection is mandatory.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-38](http://localhost:3000/test-guide/session?step=72-38) 768px — switch to online classes**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — switch to online classes.
- **Expected.** Branch selection disappears.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-39](http://localhost:3000/test-guide/session?step=72-39) 768px — inspect the levels**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — inspect the levels.
- **Expected.** Four experience choices are available.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-40](http://localhost:3000/test-guide/session?step=72-40) 768px — simulate a 500 response without sending an enquiry**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — simulate a 500 response without sending an enquiry.
- **Expected.** An error appears and input is retained.
- **Evidence.** Record the browser result and any assertion mismatch.

**[72-41](http://localhost:3000/test-guide/session?step=72-41) 768px — simulate a 201 response without sending an enquiry**

- **Role and start.** Guest at `/`.
- **Action.** At /, 768px — simulate a 201 response without sending an enquiry.
- **Expected.** Receipt appears with a private WhatsApp handoff and no booking promise.
- **Evidence.** Record the browser result and any assertion mismatch.


### Module 73 — Homepage and admissions at 1440 × 920

**[73-1](http://localhost:3000/test-guide/session?step=73-1) 1440px — check page width**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — check page width.
- **Expected.** No horizontal page overflow.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-2](http://localhost:3000/test-guide/session?step=73-2) 1440px — read the main heading**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — read the main heading.
- **Expected.** The academy name appears in one primary heading.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-3](http://localhost:3000/test-guide/session?step=73-3) 1440px — inspect the crest**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect the crest.
- **Expected.** The academy crest loads.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-4](http://localhost:3000/test-guide/session?step=73-4) 1440px — locate the trial button**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — locate the trial button.
- **Expected.** The button fits in the first screen.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-5](http://localhost:3000/test-guide/session?step=73-5) 1440px — inspect Classes & fees**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect Classes & fees.
- **Expected.** Visible link points to /plans
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-6](http://localhost:3000/test-guide/session?step=73-6) 1440px — inspect Meet the team**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect Meet the team.
- **Expected.** Visible link points to /coaches
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-7](http://localhost:3000/test-guide/session?step=73-7) 1440px — inspect Courses**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect Courses.
- **Expected.** Visible link points to /courses
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-8](http://localhost:3000/test-guide/session?step=73-8) 1440px — inspect Play chess**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect Play chess.
- **Expected.** Visible link points to /play
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-9](http://localhost:3000/test-guide/session?step=73-9) 1440px — inspect Ask about private coaching rates**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect Ask about private coaching rates.
- **Expected.** Visible link points to https://wa.me/919629223331?text=Please%20share%20one-to-one%20coaching%20rates
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-10](http://localhost:3000/test-guide/session?step=73-10) 1440px — inspect Arrange payment on WhatsApp**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect Arrange payment on WhatsApp.
- **Expected.** Visible link points to https://wa.me/919629223331
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-11](http://localhost:3000/test-guide/session?step=73-11) 1440px — inspect Call +91 96292 23331**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect Call +91 96292 23331.
- **Expected.** Visible link points to tel:+919629223331
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-12](http://localhost:3000/test-guide/session?step=73-12) 1440px — inspect Instagram @chanakkya_chess_academy**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect Instagram @chanakkya_chess_academy.
- **Expected.** Visible link points to https://www.instagram.com/chanakkya_chess_academy/
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-13](http://localhost:3000/test-guide/session?step=73-13) 1440px — inspect Ananchaperumal Pavanasam**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect Ananchaperumal Pavanasam.
- **Expected.** Coach portrait 1 and credential “FIDE Master” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-14](http://localhost:3000/test-guide/session?step=73-14) 1440px — inspect R. Vinodh**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect R. Vinodh.
- **Expected.** Coach portrait 75 and credential “21 years” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-15](http://localhost:3000/test-guide/session?step=73-15) 1440px — inspect Ganesh Aranganathan**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect Ganesh Aranganathan.
- **Expected.** Coach portrait 2 and credential “university chess player” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-16](http://localhost:3000/test-guide/session?step=73-16) 1440px — inspect Praveendar Sing C.**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect Praveendar Sing C..
- **Expected.** Coach portrait 4 and credential “Senior State Arbiter” appear together.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-17](http://localhost:3000/test-guide/session?step=73-17) 1440px — compare In person fees**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — compare In person fees.
- **Expected.** ₹700 per month
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-18](http://localhost:3000/test-guide/session?step=73-18) 1440px — compare Online worldwide fees**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — compare Online worldwide fees.
- **Expected.** ₹2,000–₹7,000 per month
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-19](http://localhost:3000/test-guide/session?step=73-19) 1440px — find Ladies Club, Block 26**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — find Ladies Club, Block 26.
- **Expected.** One branch lists Ladies Club, Block 26
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-20](http://localhost:3000/test-guide/session?step=73-20) 1440px — find Ragevenda City**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — find Ragevenda City.
- **Expected.** One branch lists Ragevenda City
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-21](http://localhost:3000/test-guide/session?step=73-21) 1440px — find Arch Gate**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — find Arch Gate.
- **Expected.** One branch lists Arch Gate
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-22](http://localhost:3000/test-guide/session?step=73-22) 1440px — find Mullai School**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — find Mullai School.
- **Expected.** One branch lists Mullai School
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-23](http://localhost:3000/test-guide/session?step=73-23) 1440px — find Chidambaram (Online)**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — find Chidambaram (Online).
- **Expected.** One branch lists Chidambaram (Online)
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-24](http://localhost:3000/test-guide/session?step=73-24) 1440px — check official site label and branch count**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — check official site label and branch count.
- **Expected.** Official website and four branches are shown.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-25](http://localhost:3000/test-guide/session?step=73-25) 1440px — count highlights**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — count highlights.
- **Expected.** Eight student highlights appear.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-26](http://localhost:3000/test-guide/session?step=73-26) 1440px — find all achievements**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — find all achievements.
- **Expected.** Gallery link leads to /achievements.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-27](http://localhost:3000/test-guide/session?step=73-27) 1440px — advance the spotlight**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — advance the spotlight.
- **Expected.** The featured student changes and playback pauses.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-28](http://localhost:3000/test-guide/session?step=73-28) 1440px — return to the previous student**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — return to the previous student.
- **Expected.** The previous portrait decodes.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-29](http://localhost:3000/test-guide/session?step=73-29) 1440px — scroll the achievements rail**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — scroll the achievements rail.
- **Expected.** The first thumbnail moves left.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-30](http://localhost:3000/test-guide/session?step=73-30) 1440px — inspect the trial dialog**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect the trial dialog.
- **Expected.** All fields fit horizontally.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-31](http://localhost:3000/test-guide/session?step=73-31) 1440px — validate parent with "   "**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — validate parent with "   ".
- **Expected.** Browser rejects the invalid parent value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-32](http://localhost:3000/test-guide/session?step=73-32) 1440px — validate student with "  "**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — validate student with "  ".
- **Expected.** Browser rejects the invalid student value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-33](http://localhost:3000/test-guide/session?step=73-33) 1440px — validate age with "0"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — validate age with "0".
- **Expected.** Browser rejects the invalid age value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-34](http://localhost:3000/test-guide/session?step=73-34) 1440px — validate age with "100"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — validate age with "100".
- **Expected.** Browser rejects the invalid age value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-35](http://localhost:3000/test-guide/session?step=73-35) 1440px — validate phone with "123"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — validate phone with "123".
- **Expected.** Browser rejects the invalid phone value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-36](http://localhost:3000/test-guide/session?step=73-36) 1440px — validate email with "wrong@"**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — validate email with "wrong@".
- **Expected.** Browser rejects the invalid email value.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-37](http://localhost:3000/test-guide/session?step=73-37) 1440px — choose in-person classes**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — choose in-person classes.
- **Expected.** All three in-person branches are available and selection is mandatory.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-38](http://localhost:3000/test-guide/session?step=73-38) 1440px — switch to online classes**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — switch to online classes.
- **Expected.** Branch selection disappears.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-39](http://localhost:3000/test-guide/session?step=73-39) 1440px — inspect the levels**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — inspect the levels.
- **Expected.** Four experience choices are available.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-40](http://localhost:3000/test-guide/session?step=73-40) 1440px — simulate a 500 response without sending an enquiry**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — simulate a 500 response without sending an enquiry.
- **Expected.** An error appears and input is retained.
- **Evidence.** Record the browser result and any assertion mismatch.

**[73-41](http://localhost:3000/test-guide/session?step=73-41) 1440px — simulate a 201 response without sending an enquiry**

- **Role and start.** Guest at `/`.
- **Action.** At /, 1440px — simulate a 201 response without sending an enquiry.
- **Expected.** Receipt appears with a private WhatsApp handoff and no booking promise.
- **Evidence.** Record the browser result and any assertion mismatch.


### Module 74 — Chanakkya custom domain and admissions

**[74-1](http://localhost:3000/test-guide/session?step=74-1) Check the academy page for Senior State Arbiter**

- **Role and start.** Guest at `/coaches`.
- **Action.** At /coaches, Check the academy page for Senior State Arbiter.
- **Expected.** Visible content includes Senior State Arbiter
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-2](http://localhost:3000/test-guide/session?step=74-2) Check the academy page for Mullai School**

- **Role and start.** Guest at `/branches`.
- **Action.** At /branches, Check the academy page for Mullai School.
- **Expected.** Visible content includes Mullai School
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-3](http://localhost:3000/test-guide/session?step=74-3) Check the academy page for Arrange payment on WhatsApp**

- **Role and start.** Guest at `/plans`.
- **Action.** At /plans, Check the academy page for Arrange payment on WhatsApp.
- **Expected.** Visible content includes Arrange payment on WhatsApp
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-4](http://localhost:3000/test-guide/session?step=74-4) Check the academy page for Practice worksheets**

- **Role and start.** Guest at `/resources`.
- **Action.** At /resources, Check the academy page for Practice worksheets.
- **Expected.** Visible content includes Practice worksheets
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-5](http://localhost:3000/test-guide/session?step=74-5) Check the academy page for Upcoming Tournaments & Events**

- **Role and start.** Guest at `/events`.
- **Action.** At /events, Check the academy page for Upcoming Tournaments & Events.
- **Expected.** Visible content includes Upcoming Tournaments & Events
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-6](http://localhost:3000/test-guide/session?step=74-6) Check the academy page for Frequently Asked Questions**

- **Role and start.** Guest at `/faq`.
- **Action.** At /faq, Check the academy page for Frequently Asked Questions.
- **Expected.** Visible content includes Frequently Asked Questions
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-7](http://localhost:3000/test-guide/session?step=74-7) Check the academy page for Complete Chess Ecosystem**

- **Role and start.** Guest at `/tools`.
- **Action.** At /tools, Check the academy page for Complete Chess Ecosystem.
- **Expected.** Visible content includes Complete Chess Ecosystem
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-8](http://localhost:3000/test-guide/session?step=74-8) Check the academy page for Road to Chess Mastery**

- **Role and start.** Guest at `/roadmap`.
- **Action.** At /roadmap, Check the academy page for Road to Chess Mastery.
- **Expected.** Visible content includes Road to Chess Mastery
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-9](http://localhost:3000/test-guide/session?step=74-9) Check the academy page for Lichess Puzzle Racer**

- **Role and start.** Guest at `/puzzles`.
- **Action.** At /puzzles, Check the academy page for Lichess Puzzle Racer.
- **Expected.** Visible content includes Lichess Puzzle Racer
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-10](http://localhost:3000/test-guide/session?step=74-10) Check the academy page for Grandmaster Student**

- **Role and start.** Guest at `/register`.
- **Action.** At /register, Check the academy page for Grandmaster Student.
- **Expected.** Visible content includes Grandmaster Student
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-11](http://localhost:3000/test-guide/session?step=74-11) Check the academy page for Password**

- **Role and start.** Guest at `/login`.
- **Action.** At /login, Check the academy page for Password.
- **Expected.** Visible content includes Password
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-12](http://localhost:3000/test-guide/session?step=74-12) Check guest access to /play**

- **Role and start.** Guest at `/play`.
- **Action.** At /play, Check guest access to /play.
- **Expected.** Guest sees the sign-in path without protected content
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-13](http://localhost:3000/test-guide/session?step=74-13) Check guest access to /games**

- **Role and start.** Guest at `/games`.
- **Action.** At /games, Check guest access to /games.
- **Expected.** Guest sees the sign-in path without protected content
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-14](http://localhost:3000/test-guide/session?step=74-14) Check guest access to /games/external**

- **Role and start.** Guest at `/games/external`.
- **Action.** At /games/external, Check guest access to /games/external.
- **Expected.** Guest sees the sign-in path without protected content
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-15](http://localhost:3000/test-guide/session?step=74-15) Check guest access to /tournaments**

- **Role and start.** Guest at `/tournaments`.
- **Action.** At /tournaments, Check guest access to /tournaments.
- **Expected.** Guest sees the sign-in path without protected content
- **Evidence.** Record the browser result and any assertion mismatch.

**[74-16](http://localhost:3000/test-guide/session?step=74-16) Check guest access to /resources**

- **Role and start.** Guest at `/resources`.
- **Action.** At /resources, Check guest access to /resources.
- **Expected.** Guest sees the sign-in path without protected content
- **Evidence.** Record the browser result and any assertion mismatch.
<!-- END expanded academy checks -->

### Live classroom library and meetings

1. In the coach browser open a daily puzzle and a public tournament game detail page. A game list alone only caches titles and results. Open an active classroom. Join as an assigned student in a separate browser profile.
2. Under Teaching board open Local puzzles & games. Select the puzzle. Verify the student board stays unchanged until Share board. Confirm that no solution or library appears for the student.
3. Load the saved game. Use Next, Back and the move selector. Share a middlegame position and compare boards. Import a single PGN under 150 KB, reload and reselect it. Files with the same name replace earlier imports for this coach in this browser. Clearing site storage can remove saved lessons.
4. Clear board, place pieces, drag them freely, remove one, switch the side to move and share. Check the student sees the same diagram even without kings.
5. For optional Daily Prebuilt video, set CLASSROOM_DAILY_ORIGIN to the exact academy domain (for example https://academy.daily.co without a trailing slash) before building and restart or redeploy. Create a classroom with an existing room URL on that domain, without tokens or query strings. Use a private room with admission controls. On HTTPS or localhost open the classroom from the list, choose Join video here on both devices and verify audio, video, board updates and Leave video. Check that ending class removes the call. Daily includes 10,000 participant-minutes per month and can charge for overages. Check https://www.daily.co/pricing/video-sdk/ before enabling.
6. With Daily and signed video disabled, add a Google Meet link. Verify it opens in a separate tab and the classroom stays open.

### Coach sharing shortcuts

1. Start an active class with a student in another browser. Move a piece, select Return to student board, then Undo. Confirm the student sees no change until Share board.
2. Turn on Share moves automatically. Play a legal move and confirm the student sees it without another click. Load a new lesson and verify automatic sharing turns off.
3. Share a saved game position, enable automatic sharing, then use Next and Back. Verify the student follows each step. Enter setup, rearrange pieces and confirm changes stay private.
4. Simulate a failed share by going offline in the coach browser. Confirm the preview remains, automatic sharing turns off and Share board retries after reconnection. Refresh and check automatic sharing is off.

### Live classroom participation, scoring and homework

Use the disposable walkthrough fixtures in local MongoDB. Sign in as the coach in Chromium and the assigned student in WebKit. The repeatable check runs with `pnpm exec tsx scripts/walkthrough/live-room-check.ts` against http://localhost:3138 and creates a fresh class for the Walkthrough practice cohort. Keep Supabase and external storage disabled for local checks. The report is `test-results/live-room.json`.

1. Start a classroom with the normal opening position. Have the student open its link twice. Attendance and rankings should show one attendance with the first join time in IST.
2. Select the student under Give board to. Play e4 as the student. Check both boards, then take back control. Check the student can no longer move.
3. Set the best move to e5 and start a one-minute puzzle. The student should see the clock and an independent board. Submit e5, check 10 points and rank 1, and verify a second answer cannot be submitted. End the puzzle. Assign unfinished work and check zero deliveries.
4. Start a 15-second puzzle with c5 as the answer. Submit d5 and wait for the timer to expire. The answer should become visible, points remain at 10 and the shared board should be unchanged.
5. Assign the unfinished puzzle before starting another. Confirm the student dashboard shows a single homework item due in seven days. Incorrect answers and non-responses, including absent students on the current roster, qualify. A correct answer excludes the student.
6. With a larger cohort check equal scores share rank, students see only their own answers and the coach sees all attempts. End class and verify closed-room access is denied to students. Starting another session resets attendance, control and points.

### Live classroom — lesson plans, activities and follow-up

Use a fresh disposable local MongoDB database named chess_qa_<run> and a unique test secret. Follow the seed:walkthrough setup above with local media, mail capture, QA_DISPOSABLE_DATA=1, NODE_ENV=development, NEXT_PUBLIC_SERVER_URL=http://localhost:3138 and external integrations disabled. Run pnpm dev -p 3138. Never run this against client records.

- Run `pnpm exec tsx scripts/walkthrough/live-room-check.ts` for separate Chromium coach and WebKit student sign-ins. Evidence goes to test-results/live-room.json. Each run creates a class and may add homework. After it passes, run `pnpm exec tsx scripts/walkthrough/classroom-recap-check.ts` on the same local server to check the linked guardian and unrelated student. See test-results/classroom-recaps.json.
- With the same disposable environment, run `pnpm exec tsx scripts/walkthrough/classroom-load.ts`. This exercises the session service directly with 10, 30 and 100 synthetic seats, pairing, simultaneous answers and reads. Evidence goes to test-results/classroom-load.json. It does not simulate video, web traffic or subscription limits.
- For manual pair tests, assign two additional demo students to a separate coach batch and use separate browser profiles. Keep the default single-student practice cohort unchanged.

1. **Prepare.** Sign in at /login. Coach opens /coach/classrooms, creates a live class and copies the student link. A student signs in at /dashboard/classrooms. Check that a different batch cannot join. Confirm the attendee count after reloading.
2. **Queue.** Open Lesson plans. Name a plan, add the initial position, load a PGN under Local puzzles & games and add a middlegame position with arrows. Name both steps and add private notes. Drag the second step up, then restore it with the arrow buttons. Reload. Expect the same order and notes. Check another coach cannot see them. Export, duplicate, import and try a malformed JSON file. Expect a separate plan for a valid import and no loss on failure. Exports contain private notes.
3. **Teach.** Choose First step or Next step. Check that automatic sharing stops, the student still sees the previous position and Share preview updates both boards. Test tap-to-move, undo and each board colour. Switch Student view to Blindfold, Pawns only and All pieces. These are display drills, not secure examination modes.
4. **Review games.** Under Local puzzles & games, open Review a public student game. Choose a roster member with saved games or enter an authorised public Lichess or Chess.com username. Verify a no-games message and PGN fallback for empty history. Pick a game, stop before a mistake and share. The student should get only the position. Ask for an alternative move. Keep the next game move private until discussion.
5. **Interact.** Raise hand, dismiss as coach and try Repeat, Slower and Understood. Grant White only, Black only and One move separately. Verify a second move, a stale request and moves of the wrong colour are rejected. Return control before changing modes.
6. **Ask.** From the initial position try e4 e5 | d4 d5 with a 60-second limit. Submit d2d4 d5 and check 10 points. Try an illegal sequence, a duplicate answer and a late join. Select Multiple choice, enter a prompt, put Bishop and Knight on separate lines and select Knight. Verify that students see no answer key or peer names before closing. Check aggregated counts, ranking and anonymous answer review. Only chess-move puzzles generate formal homework.
7. **Practice.** Expand Pair practice and choose Pair students. Check odd numbers leave one observer. White enters e4 and Black replies e5. Confirm each player sees just one match, wrong turns fail and the coach can inspect each board. Stop practice. Try submitting an old turn.
8. **Replay and recap.** Share several changed positions. Under Lesson plans load the replay and preview an earlier position without publishing. End the round, open Class recap and homework, enter shared notes and publish. Update once. Verify a single report under /dashboard/classrooms and for the linked guardian under /dashboard/guardian. No other child's marks or private notes should appear. Check review positions, solutions and print preview. End class, verify the student loses access to the board, then review the coach recap before restarting with clean scores. Reuse the saved lesson with another batch.
9. **Recovery.** At 390, 768 and 1440 pixels, test long names, keyboard navigation and 200% zoom. Disconnect, try sharing and reconnect. Verify the local preview survives, a stale version cannot overwrite a newer board, and a hidden tab refreshes on return. Record errors and latency separately for local polling and realtime deployments.

### Meeting choices and student permissions

1. Sign in as a coach. Verify Google Meet is selected and Board only is absent. Check that starting and scheduling are blocked without a meeting. Reject a non-Google URL for Meet. Verify a legacy classroom prompts its coach for a meeting before use. Paste a real meeting link and verify both participants can open the call in another tab while the board stays open.
2. Without Jitsi settings the option must be disabled. For a self-hosted server configure CLASSROOM_VIDEO_ORIGIN (HTTPS origin without a trailing slash), CLASSROOM_VIDEO_APP_ID and CLASSROOM_VIDEO_SECRET on the server. Require signed tokens on Jitsi, restrict moderator privileges to coaches, allow embedding by the academy site and rebuild the app. Never use a public client variable for the secret.
3. Join from two accounts, test muted entry, expand, compact and leave. Verify ending the class removes video and restarting creates a new room. Check a non-member cannot obtain a join URL. Test the board and controls on a phone and a desktop in both themes.
4. Open Coach → Students → Student profile. Save the name, groups, date of birth, age group and rating with a source. Refresh and verify. Check that another coach outside the batch cannot edit the same student.
5. Open Management → Students and choose the student. Confirm the edits, update the email and verify the profile after reload. On a disposable account only, try two mismatched passwords and then a matching pair of 12 or more characters. Verify previous sessions expire and the new password works. Coaches and students must have no password controls.
6. For automated access checks, use a fresh loopback MongoDB database named chess_qa_meet followed by digits. Seed with the walkthrough fixtures, then run `pnpm exec tsx scripts/walkthrough/check-classroom-access.ts`. This modifies the demo student and invalidates their sessions.

### Opening academy — two-browser regression

Use Node 22.22 or newer, local media, development mode, QA_MAIL_CAPTURE=1 and a disposable DATABASE_URL such as mongodb://127.0.0.1:27017/chess_qa_open123456. Keep the same database and local server URL in both terminals. Disable external mail, payments, storage and realtime integrations. Never seed a client database.

1. Run `pnpm seed:walkthrough`, then `pnpm exec tsx scripts/walkthrough/opening-fixtures.ts` for sample Lichess and Chess.com archives. Start Next on http://localhost:3138. Set QA_OPENING_GAMES=1 and run `pnpm exec tsx scripts/walkthrough/opening-check.ts`. This uses Chromium and mobile-sized WebKit, creates homework and opens a temporary live class. Use a fresh seed for repeatable repertoire comparisons.
2. Manually sign in as coach in Chrome and student in a separate browser. Open **Opening academy** at /coach/openings and /dashboard/openings. Check five courses, 33 chapters and 3,865 catalogue lines. Search B90, Sicilian and 1. e4 c5. Step through moves, flip, add an alternative move and save a Black repertoire. Reload and reopen under My library. Disconnect after loading and verify local practice still works in the open tab.
3. Open Italian crossroads. After Bc4 try both replies. Add a hint, comment, coloured arrow, square and private note. Export and reimport PGN. Check chapters and variations survive, with no private note in the file. Duplicate before changing a starting position. Confirm invalid PGN displays an error.
4. Assign the beginner course to Aarav Mehta, then test a batch separately. Refresh Assignments as the student. Check an unrelated account cannot read the lesson. In chapter one practise White with d4 then e4, Nf3, Bc4 and O-O. Expect one miss, automatic replies, 4/5 and one day of activity. Repeat today and verify the streak stays at one. Refresh coach Progress and check the latest result. Check a linked guardian sees a summary only.
5. Check Test hides hints, Random varies replies on branching chapters, Speed expires after 15 seconds, Review revisits a missed position and Play from here starts a local engine. Confirm completed assignments persist after reload. Local courses and drafts stay on the same browser.
6. Under Game review choose Aarav and analyse. Before adding other assigned alternatives expect two Bc4 deviations. Create homework, assign and verify the starting position as student. These fixtures test archived games without connecting to external providers.
7. In Explorer select B90, advance one move, choose Teach live. Start a classroom with a meeting in the same browser for Walkthrough practice cohort. Join as student. Under Opening academy load the prepared chapter. Check preview stays private until Share board. Confirm e4 appears on the student board and end class.
8. Run `pnpm exec vitest run --config vitest.config.mts tests/int/openings.int.spec.ts`. The catalogue is generated offline from a pinned CC0 source using `node scripts/build-openings.mjs`. When changing the data bump the filename and browser cache version together.

### In-class teaching library

1. Join a class with a meeting in separate coach and student browsers. Only the coach should see Teaching library. Open Opening academy, select Italian crossroads and advance to Bc4. Verify the student stays on the original board until Share with class. Play Bc5, Back and Nf6 without sharing again. Only the main board should follow. Choose Pause sync · Private preview, then Back. The student should still see Nf6. Share again to resume. A new chapter or puzzle starts privately. When starting on an identical board, use Start opening sync.
2. Open Puzzle library and choose Ready-made → Mate in one · 1. Check the coach sees a private preview. Share with class and verify both boards match. In Ask the class verify the private Best move is Rd1#. Start the puzzle and submit Rd1 from the student window. End the round before changing positions.
3. Open My puzzles on the browser used to import the coach's puzzle CSV. Search by theme and #ID. Check paging, switch to Academy shared and verify a shared puzzle loads. A coach without any imports should still be able to teach ready-made puzzles. Only the first move is prefilled for multi-move puzzles.

### Client walkthrough · Saturday Knights

Keep regression tests and the presentation in different local databases. Use the local-only settings in Opening academy above. In a fresh chess_qa_open database followed by digits run `pnpm seed:walkthrough` then `pnpm exec tsx scripts/walkthrough/client-class.ts` instead of opening-fixtures. The second command renames the walkthrough cohort and adds simulated scores and eight sample rapid game excerpts across the two providers. It refuses a database that already contains studies.

1. Present the coach's Opening academy → Progress. Show the completed king safety course, three of seven Italian chapters completed, and the weekend challenge. Point out that the figures are demo data.
2. Open Game review, choose Aarav Mehta and analyse the sample games. Explain why a move can differ from the repertoire without being a blunder.
3. Create a class with a meeting for Saturday Knights. Join as Aarav in a second browser. Choose Italian crossroads and play e4, share once, then play e5, Nf3, Nc6 and Bc4. Show Back and private preview. Resume before moving on.
4. Switch to the first ready-made puzzle, share and start a timed round. Submit Rd1 as Aarav. Show the result and end the puzzle. Save a short class recap.
5. Open Assignments in Aarav's account. Use Continue on the Italian study and practise the next chapter. Return to coach Progress to show the updated count. Open the student recap under Live Classrooms.

For regression tests run live-room-check.ts and opening-check.ts sequentially against the original walkthrough fixture database. The opening check also tests Test, Random, Review, Speed expiry and a Stockfish reply. Set QA_CLASSROOM_API_LOGIN=1 to reuse the application login API within separate browser sessions on slow local builds.

## Live classroom — Academy courses

Use a local demo database. Sign in as a coach and an enrolled student in different browsers. Open /coach/classrooms, create a batch class with a valid meeting URL and join from /dashboard/classrooms. Keep the two boards visible.

1. Under Teaching library, expand Academy courses. Choose Intermediate and Knight forks. Open the topic. Confirm six lessons, 300 puzzles and ten games. The student should have no library or coach notes.
2. Choose Preview example. Compare boards before sharing. Share with class once. Use Next move and Back one. Confirm the student follows each change. Pause sync and step again. Only the coach board should change.
3. Choose Replay game, then Preview key position. Predict the move before stepping. Browse Games by opening or game ID and Puzzles by rating or ID. Try an empty search and a query with no matches.
4. Select Try 1. Share the board, check Best move under Ask the class and start a timed round. Submit the answer in the student browser. Confirm the answer stays private until the round ends. Repeat with Preview homework and leave the second puzzle unanswered. End it and choose Assign unfinished puzzle. Check the student dashboard.
5. In Offline packs choose Save level. Confirm 10/10 topics and only nine new pack requests after opening one topic. Block only */curriculum/*.pack in developer tools. Open another saved topic. Confirm it still works with no new pack request. Live board polling continues.
6. Remove the level. Check that personal imports still open. Open an uncached topic with requests blocked. Expect recovery guidance. Unblock downloads and retry. Repeat in a fresh browser profile to verify separate storage.
7. Check small phone, tablet and desktop widths. End the class and verify the student loses room access. End the external call separately.

This extra workflow requires the source project's course pack and teaching library. Set QA_ACADEMY_COURSES=1 only on a disposable local fixture with those features installed.
