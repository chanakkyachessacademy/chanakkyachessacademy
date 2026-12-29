# Local chess website QA report

December 5, 2026 · Local Next.js development server · Chromium, desktop and 375px mobile viewport

## Results

All 16 modules were visited in guide order. The table records each of the 93 guide checks. Totals: 44 untested, 1 fail, 7 mismatch, 26 partial, 11 pass, 4 inconclusive.

The local student sign-in exposed the submitted password in the navigation URL. The sign-in form has no explicit POST method. This can expose credentials in history and request logs. Values are redacted. Coach and admin browser persona tests also timed out. Separate API-authenticated sessions reached their respective dashboards or workbenches.

The repository smoke runner reported 29 successful assertions. The contact submission was skipped to avoid delivering an inquiry. Several assertions accept an HTTP 200 or a nonempty result. These counts are separate from the manual checks.

The report records a mismatch when a directly observed behavior differs from the guide. Partial means that only part of the expectation was observed. Inconclusive means the attempt could not establish the outcome. No payment was completed, no inquiry was sent, and no provider credentials or site-wide settings were changed.

## 01 Authentication, Registration & RBAC Access Control
| Guide check | Result | Observation |
|---|---|---|
| 1. Student Registration Flow | Untested | No end-to-end result recorded for this check. |
| 2. Standard Credential Login & Cookie Check | Fail | Student browser submission placed the email and password in the URL and missed the dashboard redirect. All three fixture accounts authenticated via the API. Their cookies had HttpOnly and SameSite=Lax. The student session then opened the dashboard. |
| 3. Invalid Credentials Error Handling | Untested | No end-to-end result recorded for this check. |
| 4. Role Escalation Prevention Check | Untested | No end-to-end result recorded for this check. |
| 5. Unauthenticated Protected Route Redirect | Mismatch | Guest /plans displayed prices. The guide also lists it as a protected route. Guest attendance showed an intermediate loading screen. |
| 6. Logout Invalidation | Untested | No end-to-end result recorded for this check. |

## 02 Daily Chess Puzzles & Interactive Move Solver
| Guide check | Result | Observation |
|---|---|---|
| 1. Daily Puzzle Initial Board Load | Partial | The puzzle page displayed a 64-square board and the featured puzzle fallback. Orientation was not independently verified. |
| 2. Illegal Move Rejection | Partial | An illegal knight move from c3 to a3 left the board snapshot unchanged. Selection and snap-back timing were not measured. |
| 3. Correct Move Validation & Counter-Move | Partial | Nd5 produced “Correct move! Keep going...”. The attempted b4 continuation was rejected. The selected archived fixture could not be matched to the displayed title. |
| 4. Incorrect Move Warning & Reset | Pass | Na4 produced “Incorrect move. Try another tactical path.” The board subsequently accepted Nd5. |
| 5. Puzzle Solved Checkmate Victory | Inconclusive | The attempted continuation did not reach the victory state. |
| 6. Tactical Hint Reveal | Mismatch | Hint revealed “Candidate move is Nd5”. The guide expects a piece or tactical motif as a clue. |
| 7. Date Picker Archive Navigation | Partial | Choosing December 4 updated the date and showed a fallback. The November 24 fixture title could not be confirmed on the resulting page. |

## 03 FEN Converter, Board Editor & Stockfish 17 Engine
| Guide check | Result | Observation |
|---|---|---|
| 1. Studio Layout & Piece Palette Load | Pass | Board, controls, FEN input and both six-piece palettes rendered. |
| 2. FEN String Import Parsing | Pass | Loaded the guide’s Italian Game FEN. The subsequent bishop capture produced the expected piece placement. |
| 3. Real-Time FEN Sync on Move | Pass | Bxf7+ removed the f7 pawn and moved the white bishop to f7. FEN ended in b KQkq - 0 4. Fullmove 4 correctly remains unchanged after White moves. |
| 4. Board Controls (Flip, Clear, Reset) | Pass | Flip changed the orientation control to Black. Clear produced eight empty ranks. Initial Board restored all pieces and White to move. |
| 5. Stockfish 17 WASM WebWorker Spawn | Partial | Both engine assets returned HTTP 200. The WASM MIME type was application/wasm and the engine reached depth 15. |
| 6. Evaluation Bar & Centipawn Depth | Partial | The running engine showed depth 15/15 and +0.36. Bar behavior across positions was not measured. |
| 7. Best Move Principal Variation | Mismatch | The engine panel displayed a single best move, e4. The specified multi-move variation was absent from the panel. |

## 04 Master Games Library & Bulk PGN Import
| Guide check | Result | Observation |
|---|---|---|
| 1. Games Archive Directory | Pass | Games archive displayed six games and category and result filters. |
| 2. Player & ECO Filtering | Untested | No end-to-end result recorded for this check. |
| 3. Interactive Replay Viewer Initialization | Partial | A game detail page opened and rendered a board and move numbers. Replay controls had not appeared at the observation point. |
| 4. Step Navigation Buttons & Arrow Keys | Untested | No end-to-end result recorded for this check. |
| 5. Direct Move Notation Clicking | Untested | No end-to-end result recorded for this check. |
| 6. Autoplay Mode | Untested | No end-to-end result recorded for this check. |
| 7. Bulk PGN Import API Route | Untested | No end-to-end result recorded for this check. |

## 05 Chess Tournaments & Dynamic Standings
| Guide check | Result | Observation |
|---|---|---|
| 1. Tournaments Listing & Cards | Pass | Tournament hub displayed a featured Tata Steel Masters 2026 card with dates and venue. |
| 2. Status Badge Verification | Partial | Completed and Featured labels appeared. Color and all three status variants were not verified. |
| 3. Tournament Detail Slug Page | Pass | Opening the featured tournament showed the matching title, venue, dates and game list. |
| 4. Leaderboard & Standings Table | Partial | The sampled event displayed Tournament Games. No standings control appeared during the observation. |
| 5. Round Pairings & Board Results | Partial | A Round 5 game was listed. A separate round-pairings view was not verified. |
| 6. Admin Tournament Management in CMS | Untested | No end-to-end result recorded for this check. |

## 06 Video Classes Library & Content Gating
| Guide check | Result | Observation |
|---|---|---|
| 1. Video Curriculum Directory | Partial | Catalog and category controls rendered. All per-card metadata was not verified. |
| 2. Free Lesson Immediate Playback | Untested | No end-to-end result recorded for this check. |
| 3. Premium Video Lock for Free Users | Untested | No end-to-end result recorded for this check. |
| 4. Premium Student Unrestricted Access | Untested | No end-to-end result recorded for this check. |
| 5. Access Check Endpoint Validation | Untested | No end-to-end result recorded for this check. |
| 6. Difficulty & Category Filtering | Inconclusive | Opening filter was clicked. The card locator returned zero before and after, so filtering correctness is unresolved. |

## 07 Subscription Plans & Razorpay Checkout
| Guide check | Result | Observation |
|---|---|---|
| 1. Pricing Plans Matrix | Partial | Pricing page showed monthly and yearly memberships, per-class sessions, prices and a billing switch. Exact fixture tier comparison is pending. |
| 2. Order Creation API Call | Untested | No end-to-end result recorded for this check. |
| 3. Razorpay Checkout Modal Popup | Untested | No end-to-end result recorded for this check. |
| 4. Payment Verification Route | Partial | The webhook rejected an invalid test signature with HTTP 400. Successful payment verification was not exercised. |
| 5. Automatic Account Upgrade | Untested | No end-to-end result recorded for this check. |
| 6. User Cancel / Dismissal Handling | Untested | No end-to-end result recorded for this check. |

## 08 Student Attendance & Batch Management System
| Guide check | Result | Observation |
|---|---|---|
| 1. Faculty Attendance Portal Access | Mismatch | The authenticated coach reached Student Attendance Hub at the guide URL. The expected faculty roster and batch controls were absent in the observed view. |
| 2. Batch Roster Retrieval | Untested | No end-to-end result recorded for this check. |
| 3. Session Date & Topic Input | Untested | No end-to-end result recorded for this check. |
| 4. Status Button Toggling | Untested | No end-to-end result recorded for this check. |
| 5. Save Batch Attendance Submission | Untested | No end-to-end result recorded for this check. |
| 6. Student Personal Attendance History | Partial | Authenticated student reached Student Attendance Hub. Individual attendance calculations and remarks were not verified. |
| 7. Unauthorized Student Modification Blocked | Untested | No end-to-end result recorded for this check. |

## 09 Achievements Gallery & Student Hall of Fame
| Guide check | Result | Observation |
|---|---|---|
| 1. Achievements Showcase Rendering | Partial | The gallery rendered a named student, dated tournament and silver medal milestone. |
| 2. Responsive Media WebP/AVIF Loading | Untested | No end-to-end result recorded for this check. |
| 3. FIDE Rating Milestones | Untested | No end-to-end result recorded for this check. |
| 4. FM Maheswaran Career Highlights | Untested | No end-to-end result recorded for this check. |
| 5. Admin Achievements Management | Untested | No end-to-end result recorded for this check. |

## 10 Payload CMS Admin Panel & Content Management
| Guide check | Result | Observation |
|---|---|---|
| 1. Admin Panel Dashboard Access | Pass | An authenticated admin reached the Collections dashboard. A guest visiting /admin reached /admin/login. |
| 2. Non-Admin Rejection | Untested | No end-to-end result recorded for this check. |
| 3. Article Creation in Posts Collection | Untested | No end-to-end result recorded for this check. |
| 4. Daily Puzzle CMS Ingestion | Untested | No end-to-end result recorded for this check. |
| 5. Media Upload & Thumbnail Processing | Untested | No end-to-end result recorded for this check. |
| 6. Navigation Globals (Header & Footer) | Untested | No end-to-end result recorded for this check. |

## 11 Contact Form & Academy Inquiries
| Guide check | Result | Observation |
|---|---|---|
| 1. Contact Form Fields & UI | Mismatch | The walkthrough link /contact displayed the site’s 404 page. The alternate homepage inquiry form exists with five controls. |
| 2. Client-Side Input Validation | Inconclusive | Blank submit was attempted on the homepage. No native invalid fields were reported. Custom validation feedback was not confirmed. |
| 3. Successful Inquiry Submission | Untested | No end-to-end result recorded for this check. |
| 4. Success Feedback & Reset | Untested | No end-to-end result recorded for this check. |
| 5. Admin Inquiry Review | Untested | No end-to-end result recorded for this check. |

## 12 SEO, Responsiveness, Theme & Asset Integrity
| Guide check | Result | Observation |
|---|---|---|
| 1. Mobile Chessboard Scaling | Partial | At 375 CSS pixels, the FEN board’s left and right outer squares both fit horizontally. Touch behavior and whole-page overflow were not checked. |
| 2. Mobile Navigation Menu | Untested | No end-to-end result recorded for this check. |
| 3. Theme Switching (Dark & Light) | Inconclusive | The root dark class did not change in the immediate sample following the toggle. A completed repaint was not verified. |
| 4. Robots & XML Sitemaps | Partial | Both assets returned HTTP 200. robots.txt contained crawler rules and sitemap.xml was a sitemap index. Individual indexed routes were not exhausted. |
| 5. Stockfish Static Asset Delivery | Partial | Stockfish WASM returned HTTP 200 with application/wasm. Transfer compression was not verified. |
| 6. Zero Console Errors Check | Untested | No end-to-end result recorded for this check. |

## 13 Student AI Coaching Ecosystem & Interactive Assistance
| Guide check | Result | Observation |
|---|---|---|
| 1. Floating AI Coach Widget Launch & Visibility | Untested | No end-to-end result recorded for this check. |
| 2. Natural Language Tactical Advice (/api/ai/coach) | Partial | The AI coaching endpoint returned HTTP 200 and a 368-character reply. Teaching quality and model provenance were not assessed. |
| 3. Daily Puzzle Pedagogical AI Clue (/api/ai/puzzle-hint) | Partial | The hint endpoint responded successfully. Hint quality and spoiler behavior were not reviewed. |
| 4. FEN Studio Strategic Position Analysis (/api/ai/analyze-position) | Partial | The position-analysis endpoint returned a successful response. Coverage of the requested strategic themes is pending. |
| 5. Graceful Fallback & Error Handling | Untested | No end-to-end result recorded for this check. |

## 14 Admin & Coach AI Studio (RBAC & Audit Trail)
| Guide check | Result | Observation |
|---|---|---|
| 1. Privileged Route Access Guard (/coach/ai-tools) | Partial | The authenticated coach saw Admin & Coach AI Studio. Guest and student observations did not establish their final redirect destination. |
| 2. API Authorization Barrier (/api/admin/ai/*) | Partial | Two unauthenticated faculty API calls returned HTTP 403. The student-role variant and exact response body were not verified. |
| 3. Curriculum Generator Workbench Execution | Untested | No end-to-end result recorded for this check. |
| 4. PGN Game Annotation & Student Progress Reporting | Untested | No end-to-end result recorded for this check. |
| 5. Security Audit Log Persistence | Untested | No end-to-end result recorded for this check. |

## 15 Model Context Protocol (MCP) Server & External Agents
| Guide check | Result | Observation |
|---|---|---|
| 1. MCP HTTP Discovery (GET /api/mcp) | Mismatch | Discovery returned HTTP 200 and version 1.0.0. Actual server name was maheswaran-chess-academy-mcp. The guide expects fm-maheswaran-chess-mcp. |
| 2. JSON-RPC 2.0 Initialization Handshake | Pass | HTTP initialize returned protocol version 2024-11-05. The stdio handshake also advertised tools, resources and prompts. |
| 3. Tool Listing & Schema Discovery (tools/list) | Partial | All six named tools were returned. Individual input schemas were not exhaustively validated. |
| 4. Tool Execution via JSON-RPC (tools/call) | Partial | The tool call returned content. The runner does not assert the date or all four expected puzzle fields. |
| 5. Stdio CLI Transport for Desktop Agents | Pass | Started the repository stdio server, sent an initialize request and received a JSON-RPC result with matching id and protocol version. |

## 16 Payload CMS Admin AI Configuration Global
| Guide check | Result | Observation |
|---|---|---|
| 1. AI Settings Global Navigation & Access Control | Partial | Authenticated admin opened the AI & Coach Settings global. Sidebar navigation and the complete role matrix were not exercised. |
| 2. Multi-Provider Selection & Model Switching | Untested | No end-to-end result recorded for this check. |
| 3. Secure API Key Masking | Mismatch | The admin page had zero password inputs and the global config declares apiKey as a text field. No real key was entered or read. |
| 4. Live Feature Toggles & Global Switch | Untested | No end-to-end result recorded for this check. |
