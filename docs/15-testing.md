# 15 — Testing & Quality Assurance Strategy

This document outlines the testing architecture, automated test suites, manual verification workflows, and deployment sign-off procedures for the FM Maheswaran Chess Academy platform.

---

## 1. Testing Architecture & Tiers

The academy platform employs a multi-tiered testing strategy to guarantee security, chess engine accuracy, UI responsiveness, and AI capabilities:

```
                  ┌─────────────────────────────────┐
                  │    Playwright E2E Test Suite    │
                  │   Critical User Checkout & PGN  │
                  └────────────────┬────────────────┘
                                   │
                  ┌────────────────┴────────────────┐
                  │  Interactive Manual QA Dashboard│
                  │ 21 Modules / 133 Checks / Live  │
                  └────────────────┬────────────────┘
                                   │
                  ┌────────────────┴────────────────┐
                  │   Integration Tests (Vitest)    │
                  │  RBAC Security, AI APIs, Hooks  │
                  └────────────────┬────────────────┘
                                   │
                  ┌────────────────┴────────────────┐
                  │   Unit Tests & Static Typing    │
                  │   Vitest / TypeScript tsc / MCP │
                  └─────────────────────────────────┘
```

| Tier | Tooling | Purpose | Command |
| :--- | :--- | :--- | :--- |
| **Static Analysis** | TypeScript `tsc --noEmit` | Strict type validation, Payload types | `pnpm tsc --noEmit` |
| **Integration** | Vitest (`tests/int/`) | RBAC access control, Admin AI endpoints, hooks | `pnpm test:quick` |
| **Feature Smoke** | Node CLI scripts | HTTP 200 checks, Razorpay HMAC, attendance | `node scripts/test-features.mjs` |
| **Interactive Manual QA** | Web Dashboard (`/test-guide`) | 21 modules (133 checks), live MCP/AI runner | Browser: `http://localhost:3000/test-guide` |
| **End-to-End (E2E)** | Playwright (`tests/e2e/`) | Browser user journeys, video classes, checkout | `pnpm test:e2e` |

---

## 2. Interactive Manual QA Dashboard (`/test-guide`)

For comprehensive manual testing and stakeholder demonstrations, an interactive QA dashboard is hosted at `http://localhost:3000/test-guide/index.html`.

### Key Capabilities of the QA Dashboard
- **State Persistence**: Checklist state automatically synchronizes with browser `localStorage`.
- **Category Filters**: Filter modules by Auth, Chess, AI & MCP Tools, Content, Coaching, Admin, Academy Play & Operations, or Unchecked items.
- **Interactive Live AI & MCP Console (Tab 7)**: Directly trigger and inspect responses for:
  - `GET /api/mcp` (Discovery)
  - JSON-RPC `initialize`, `tools/list`, and `tools/call` (`get_daily_puzzle`, `explain_fen_position`)
  - `POST /api/ai/coach` (Student conversational tactical advice)
  - `POST /api/ai/puzzle-hint` (Pedagogical chess clues)
  - `POST /api/ai/analyze-position` (FEN analysis)
  - `POST /api/admin/ai/generate-curriculum` (RBAC security barrier check)
- **Built-in Chess Engine & Live FEN Sandbox (Tab 3)**: Live client-side `chess.js` board analyzer to validate legal moves and FEN notations.
- **Audit Sign-off Exporter**: One-click generation of Markdown audit reports ready to paste into PR reviews or release notes.

---

## 3. Test Execution Modules (21 Modules, 133 Checks)

### Module 01: Authentication, Registration & RBAC Access Control
- [ ] Sign up with email/password and verify auto-assignment of student role.
- [ ] User login and session cookie persistence.
- [ ] Protected route redirection (`/attendance` redirects non-coaches to login or 403).
- [ ] User profile updates and password change.
- [ ] Logout functionality and session invalidation.
- [ ] Password reset flow.

### Module 02: Daily Chess Puzzles & Interactive Move Solver
- [ ] Daily puzzle board rendering with correct orientation (White/Black to move).
- [ ] Drag-and-drop piece moves and click-to-move input.
- [ ] Incorrect move animation and retry option.
- [ ] Correct move progression and victory state.
- [ ] Solution hint toggle.
- [ ] Streak calculation and local solve history.
- [ ] Mobile responsive touch move interactions.

### Module 03: FEN Converter, Board Editor & Stockfish 17 Engine
- [ ] Custom FEN string loading and board setup.
- [ ] Legal move generation via Stockfish WASM.
- [ ] Engine evaluation depth slider and evaluation bar.
- [ ] Best move arrow rendering on the board.
- [ ] FEN export to clipboard.
- [ ] Clear board / Reset to starting position.
- [ ] Mobile touch drag-and-drop performance.

### Module 04: Master Games Library & Bulk PGN Import
- [ ] Master games catalog browsing and pagination.
- [ ] Opening tree and ECO code filtering.
- [ ] Interactive PGN move replay (Next, Previous, First, Last, Auto-play).
- [ ] Move annotations and commentary rendering.
- [ ] Download PGN file.
- [ ] Admin bulk PGN import interface.
- [ ] Invalid PGN error boundary.

### Module 05: Chess Tournaments & Dynamic Standings
- [ ] Upcoming and past tournament listings.
- [ ] Tournament details (time control, rounds, venue, arbiter).
- [ ] Swiss-system / Round-robin live standings table.
- [ ] Student registration for upcoming tournament.
- [ ] Admin tournament creation and round pairing.
- [ ] Export tournament results.

### Module 06: Video Classes Library & Content Gating
- [ ] Video library catalog categorized by skill level (Beginner, Intermediate, Master).
- [ ] Free preview / sample video playback for unauthenticated visitors.
- [ ] Premium masterclass gating (locks for free users, prompts upgrade).
- [ ] Premium student access to full-length video courses.
- [ ] Video progress tracking.
- [ ] Video search and tag filtering.

### Module 07: Subscription Plans & Razorpay Checkout
- [ ] Membership tiers comparison table (Free, Monthly, Quarterly, Annual).
- [ ] Razorpay order creation via `/api/create-order`.
- [ ] Razorpay checkout modal launch with test credentials.
- [ ] Payment verification and cryptographic HMAC check (`/api/verify-payment`).
- [ ] Immediate user premium role upgrade in database.
- [ ] Invoice download / payment receipt display.

### Module 08: Student Attendance & Batch Management System
- [ ] Coach dashboard listing assigned batches.
- [ ] Date-based session attendance sheet.
- [ ] Marking Present, Absent, Late, or Excused for students.
- [ ] Bulk attendance save with feedback toast.
- [ ] Student attendance percentage calculation.
- [ ] Coach notes and session summary input.
- [ ] Strict 403 Forbidden protection for non-coach users.

### Module 09: Achievements Gallery & Student Hall of Fame
- [ ] FIDE rated player showcase and titles (FM, CM, WFM).
- [ ] Trophy cabinet and national/state tournament winners.
- [ ] Student testimonial carousel.
- [ ] Image gallery lightbox.
- [ ] Filter achievements by year and category.

### Module 10: Payload CMS Admin Panel & Content Management
- [ ] Admin panel login at `/admin`.
- [ ] Managing `Users`, `Puzzles`, `Games`, `Tournaments`, `Videos`, `Batches`.
- [ ] Role assignment (Admin, Coach, User).
- [ ] Rich text lexical editor formatting.
- [ ] Media upload and asset optimization.
- [ ] Audit logs inspection.

### Module 11: Contact Form & Academy Inquiries
- [ ] Academy inquiry form submission (Name, Phone, Email, Skill level, Message).
- [ ] Frontend form validation (email format, required fields).
- [ ] Lead record creation in Payload database.
- [ ] Anti-spam rate limiting.
- [ ] Success confirmation banner.

### Module 12: SEO, Responsiveness, Theme & Asset Integrity
- [ ] Mobile responsive chessboard scaling down to 375px.
- [ ] Mobile navigation hamburger drawer.
- [ ] Theme switcher (Dark & Light) with high-contrast legibility and 0 FOUC.
- [ ] `robots.txt` and `sitemap.xml` endpoints returning HTTP 200.
- [ ] Stockfish static asset serving (`/stockfish/stockfish.wasm` with 0 duplication).
- [ ] Browser console verification (0 uncaught errors or hydration warnings).

### Module 13: Student AI Coaching Ecosystem
- [ ] **Floating AI Coach Widget**: Opens drawer with Coach Maheswaran greeting and prompt suggestions.
- [ ] **Conversational Tactical Advice (`/api/ai/coach`)**: AI returns pedagogical explanations of chess openings and principles.
- [ ] **Daily Puzzle AI Clue (`/api/ai/puzzle-hint`)**: Provides pedagogical hints highlighting tactical motifs without spoiling the solution.
- [ ] **FEN Studio Position Explainer (`/api/ai/analyze-position`)**: AI explains pawn structure, imbalances, and plans for both sides.
- [ ] **Graceful Fallbacks**: Offline and API key-free scenarios return clean rule-based advice without throwing uncaught exceptions.

### Module 14: Admin & Coach AI Studio (RBAC & Security)
- [ ] **Route Access Guard**: `/coach/ai-tools` redirects anonymous visitors to login and denies free students.
- [ ] **API Security Barrier**: `POST /api/admin/ai/*` returns HTTP 401/403 for non-faculty users.
- [ ] **Curriculum Generator**: Generates 4-week structured syllabus with homework and evaluation criteria.
- [ ] **PGN Game Annotator**: Produces move-by-move pedagogical annotations and tactical warnings.
- [ ] **Audit Trail Generation**: Records `admin_ai_operation` in AuditLogs collection with action, model, and timestamp.

### Module 15: Model Context Protocol (MCP) Server
- [ ] **Discovery (`GET /api/mcp`)**: Returns HTTP 200 JSON with MCP server identification and protocol version.
- [ ] **JSON-RPC Handshake (`initialize`)**: Validates protocol version `2024-11-05` and declares tools/resources capabilities.
- [ ] **Tools Discovery (`tools/list`)**: Exposes all 6 tools with strict JSON schemas.
- [ ] **Tool Call (`tools/call`)**: Executes `get_daily_puzzle` and returns current daily puzzle data.
- [ ] **Stdio CLI Integration**: `scripts/mcp-server.ts` can be spawned by external agents (Cursor, Claude Desktop).

### Module 16: Payload CMS Admin AI Configuration
- [ ] **Global Navigation**: AI Engine Settings accessible under Globals at `/admin/globals/ai-settings`.
- [ ] **Multi-Provider Switching**: Select between Gemini, OpenAI, Groq, OpenRouter, and Anthropic.
- [ ] **API Key Masking**: Passwords/keys masked in UI with admin-only read access controls.
- [ ] **Live Feature Toggles**: Disabling global AI switch immediately deactivates student widgets.

---

### Module 17 — Academy Play, Teaching and Operations

Open `/test-guide/session?step=17-1` for the guided checks. The module covers computer play, external games, quizzes, classrooms, tournament registration and pairing, simultaneous exhibitions, guardian reports, branch schedules, and fees.

1. Set `DATABASE_URL` to a disposable loopback MongoDB database such as `mongodb://127.0.0.1:27017/chess_qa_academy`. Use `NODE_ENV=development`, `QA_MAIL_CAPTURE=1`, and local media storage. Run `pnpm seed:walkthrough`, then start the site with the same settings and `QA_DISPOSABLE_DATA=1`.
2. Run `pnpm test:walkthrough --module 17 --headless --run academy-qa`. Use a fresh run name to create fresh tournaments and a new exhibition.
3. Read `test-results/chess-walkthrough/academy-qa/report.json` for the per-check evidence. If the guide uses a different loopback port, set `QA_GUIDE_ORIGIN` for the runner.

The seeded guardian's local credentials are defined in `scripts/walkthrough/academy-fixtures.ts`. The sample classroom link checks visibility without starting a video meeting.

### Module 18 — Extended Academy Workflows

1. Run `pnpm test:walkthrough --coverage` to verify the role, route, action, expected result and procedure for every guide entry.
2. Seed a fresh disposable loopback MongoDB database with `QA_EXTENDED_ACADEMY=1` and the Module 17 seed settings above. Start the site with the same settings and `QA_DISPOSABLE_DATA=1`. The fresh database lets the checks observe both background imports and the initial unpaid state of the sample orders.
3. Open `/test-guide/session?step=18-1` for the instructions. For the standard fixtures, run `pnpm test:walkthrough --step 18-1,18-2,18-3,18-4,18-5,18-6,18-7,18-8,18-9,18-10 --headless --run extended-qa`. Set `QA_GUIDE_ORIGIN` if the guide uses a different loopback port.
4. Read `test-results/chess-walkthrough/extended-qa/summary.md` and `report.json` for the totals and observations. Use a new database and run name to repeat the full workflow.

| Steps | Fixture or configuration |
| --- | --- |
| 18-1 | Set `MAIA_ENGINE_BINARY` and `MAIA_NETWORK_FILE` on the app and runner for the installed Lc0 engine and Maia model. |
| 18-2 | The student is linked to the public Hikaru and DrNykterstein profiles. Both providers must be reachable from the app. |
| 18-3 | Set `CLASSROOM_VIDEO_ORIGIN`, `CLASSROOM_VIDEO_APP_ID` and `CLASSROOM_VIDEO_SECRET` for the fixture room on the app and runner. The check covers the iframe and access tokens. Live media requires a deployed Jitsi host. |
| 18-4 | Set `FIDE_PAIRINGS_BINARY` on the app and runner to a local BBP Pairings 6 executable. The sample event has five entrants. |
| 18-5 to 18-7 | Seeding creates the branch manager, an overlapping Saturday batch, the coaching fee schedule, an upcoming fee, and a linked guardian with a prior-month puzzle rating of 1412. |
| 18-8 and 18-9 | Use a synthetic `STRIPE_SECRET_KEY` beginning with `sk_test_` and the same synthetic `STRIPE_WEBHOOK_SECRET` on the app and runner. Seeding creates a payable fee and a held tournament seat. The checks reject invalid inputs and verify signed-event settlement and replay. |
| 18-10 | Include `academy.example.invalid` in `ACADEMY_VERIFIED_HOSTS` for the seed, app and runner. The check verifies metadata for that fixture hostname. DNS and TLS are outside the browser check. |
| 18-11 | Configure a JWT-enabled Jitsi test deployment and set `QA_LIVE_CLASSROOM=1` for the runner. The two isolated browser sessions exchange test camera and microphone streams over WebRTC. |
| 18-12 and 18-13 | Set `QA_HOSTED_STRIPE=1` for a fresh extended seed, app and runner. This uses the disposable buyer `academy-checkout-test@example.com` and leaves Checkout Session creation to Stripe. |

#### Live provider browser checks

- **Classroom.** Point `CLASSROOM_VIDEO_ORIGIN` at the Jitsi HTTPS origin. On Jitsi, enable JWT authentication, use the app ID as an accepted issuer and `jitsi` as an accepted audience, and require a JWT. Mirror its app ID and secret in `CLASSROOM_VIDEO_APP_ID` and `CLASSROOM_VIDEO_SECRET`. The automated check opens independent coach and student sessions, enables fake cameras and microphones, verifies inbound audio packets and decoded video on both sides, and leaves both frames. [Jitsi deployment guide](https://jitsi.github.io/handbook/docs/devops-guide/devops-guide-docker/)
- **Stripe.** Use a sandbox secret and start `stripe listen --events checkout.session.completed,checkout.session.expired --forward-to http://localhost:3000/api/webhooks/stripe`. Supply the listener's signing secret as `STRIPE_WEBHOOK_SECRET` and use the actual local app port. Run the browser against the same sandbox account. The test checks the Stripe-hosted origin and the provider session's test mode before it enters the Stripe test Visa. It then verifies the paid session and the resulting fee or tournament record. [Stripe test cards](https://docs.stripe.com/testing) · [Local webhook forwarding](https://docs.stripe.com/webhooks)
- Run `pnpm test:walkthrough --step 18-11,18-12,18-13 --headless --run hosted-providers-qa` when both providers are ready. To repeat a paid scenario, use a fresh database and run name.

### Modules 19–21 — Public Pages, Dashboards, and Record Access

The [hands-on checks](../TEST_GUIDE.md#6-public-pages-dashboards-and-record-access) cover public browsing, role-specific navigation and sign-in, and record access for bookings, classrooms, quizzes, guardian reports, branch schedules, fees, and exhibitions.

## 4. Test Personas & Credentials

| Role | Email | Password | Primary Purpose |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@fmchess.com` | `Admin@123` | Full CMS authority, AI API key configuration, batch assignment |
| **Chess Coach** | `coach.priya@fmchess.com` | `Coach@123` | Attendance marking, Faculty AI Studio workbench (`/coach/ai-tools`) |
| **Premium Student** | `student.rahul@fmchess.com` | `Student@123` | Access to paid video classes, unlimited puzzles, AI coach |
| **Free Student** | `student.ananya@fmchess.com` | `Student@123` | Daily puzzles, basic FEN tools, testing paywalls and rate limits |
| **Anonymous Visitor** | *None* | *None* | Public pages, marketing CTA, pricing, authentication redirects |

---

## 5. Automated Test Commands

### 1. Integration Tests (Quick Suite)
Runs the fast in-memory integration test suite covering RBAC security, local API operations, and Admin AI protections:
```bash
pnpm test:quick
```

### 2. Full Feature Smoke Suite
Tests page accessibility, authentication, puzzle fetching, and Razorpay endpoints:
```bash
node scripts/test-features.mjs
```

### 3. Attendance & RBAC Access Control Suite
Tests batch management, attendance recording, and authorization barriers:
```bash
node scripts/test-attendance.mjs
```

### 4. TypeScript Strict Compilation Check
Validates type definitions and checks for zero compilation warnings:
```bash
pnpm tsc --noEmit
```

### 5. Playwright End-to-End Tests
Executes headless browser tests for end-to-end user journeys:
```bash
pnpm test:e2e
```

### 6. MCP Server Stdio Transport Test
Verifies that external AI agents can connect over stdio:
```bash
pnpm exec tsx scripts/mcp-server.ts
```

---

## 6. Pre-Deployment Release Checklist

Before pushing changes to production:

1. [ ] **TypeScript Check**: `pnpm tsc --noEmit` exits with code 0.
2. [ ] **Types Generation**: `pnpm run generate:types` runs cleanly.
3. [ ] **Automated Tests**: `pnpm test:quick` passes 100%.
4. [ ] **Feature Script**: `node scripts/test-features.mjs` exits with code 0.
5. [ ] **Manual QA Sign-off**: Open `http://localhost:3000/test-guide`, verify critical modules, and export the QA Audit Report.
6. [ ] **Console Cleanliness**: Zero unhandled React hydration errors or uncaught exceptions.
