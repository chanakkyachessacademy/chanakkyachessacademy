# Local release candidate QA

**Decision: Hold.** The disposable-fixture walkthrough recorded 45 passes, 13 failures, 30 partial results and 5 blockers. The exported JSON contains all 93 unique guide IDs across 16 modules, with evidence on every row.

[JSON export](../test-results/chess-walkthrough/fixture-final/report.json) · [Module totals and observations](../test-results/chess-walkthrough/fixture-final/summary.md)

## Verified fixes

- Registration created one disposable account and landed on the login confirmation. Valid login, invalid login and logout were exercised in separate guest and student contexts.
- The coach finalized attendance, received save feedback and the admin read back the session topic and present student record. All four status controls exposed their selected state.
- An inquiry submitted with local mail capture enabled produced one database record. The confirmation reopened a blank form and the admin could inspect the submitted subject.
- Switching AI off removed the chat launcher and puzzle clue. Both returned when enabled. The original setting was restored.
- MCP returned the latest eligible puzzle, including its FEN, date, rating, theme and solution. The tournament, media and navigation checks still have gaps in their end-to-end evidence.

## Release gates

- The Razorpay test order endpoint responded, but browser checkout, payment capture, receipt, entitlement and cancellation remain unverified. Duplicate-safe fulfillment across callback and webhook also needs verification before accepting payments.
- Tournament standings and pairings, lesson playback, achievement content, media upload and navigation edits still lack passing end-to-end evidence. Browser timeouts are reported as observations and need reproduction before attributing them to the application.
- The faculty route redirect and MCP discovery have failing walkthrough observations. The production build completed, but its final smoke run could not start because the local execution environment rejected the server launch.
- TypeScript passed and all 37 integration tests passed. The previous lint run reported 47 errors; lint was not rerun in this verification.

## Test environment

The walkthrough used a separate loopback MongoDB database with seeded personas, games, lessons and a disposable attendance cohort. Mail was captured locally. AI fallback was exercised offline. No live payment was taken. Assisted checks include API readback, UI actions or both, as described in each row. Previously collected assisted observations from the same run were reused on the final pass. The browser retried changed registration, attendance and inquiry flows with fresh disposable records.
