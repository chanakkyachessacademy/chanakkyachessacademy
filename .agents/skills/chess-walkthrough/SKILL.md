---
name: chess-walkthrough
description: Run or resume the local chess academy's guided browser walkthrough, test one module or step, and export evidence.
---

# Chess academy walkthrough

Run from the repository root. The runner uses the installed Playwright Chromium and http://localhost:3000/test-guide/session. Start the local site with `pnpm dev` if needed.

For a local production build, leave the guide on the development server and set `QA_TARGET_ORIGIN` to the built app's loopback origin. Use `QA_GUIDE_ORIGIN` if the development server uses another port. A separate target does not inherit the guide server's fixture flags. Use a new run name for a different target. For a disposable production-build test, seed a fresh loopback database, enable local capture on that target and verify its database, storage and sandbox settings. Generate a random 32-character lowercase hex marker in that disposable checkout and serve a temporary public file named qa-fixture-MARKER.json with its exact origin, marker, and verified fixtures array. Pass the same marker to the runner in QA_TARGET_FIXTURE_MARKER. Remove the temporary file when the candidate stops. Checks requiring a disposable fixture remain blocked on an unmarked separate target.

## Commands

- Check the mapping after guide edits with `pnpm test:walkthrough --coverage`.
- Run all modules in a visible browser with `pnpm test:walkthrough --assist`. Keep the terminal open for assisted actions.
- Use `--module 3` or `--step 3-3` to narrow a run. Add `--run NAME` to name it.
- Resume with `pnpm test:walkthrough --resume --assist`. Use `--resume --step 3-3 --retry` to revisit a specific recorded check.
- To repeat registration or inquiry submission with a fresh disposable record, pass `--fixture-tag TAG` to the automated checks. Use the same tag for related checks and when resuming that trial. Existing records for the tag are reconciled before a repeat submission.
- Report the exported JSON path and module totals. A module-only export includes Untested for steps outside the selection.

## Fixtures

For a fresh walkthrough, point `DATABASE_URL` at a new loopback MongoDB database named `chess_qa_<run>`. Set `NODE_ENV=development` and `QA_MAIL_CAPTURE=1`, use local media storage, then run `pnpm seed:walkthrough`. This seeds the academy personas, games, tournaments, lessons and a practice cohort with an assigned coach and student. Start the development server with the same database, mail settings and `QA_DISPOSABLE_DATA=1`. Set its public server URL to the exact loopback origin used by the browser. Keep sandbox credentials in the test environment.

The runner defaults to the site's existing local test personas. To override one, supply QA_STUDENT_EMAIL and QA_STUDENT_PASSWORD or the corresponding QA_COACH, QA_ADMIN or QA_FREE pair. The student video check expects a premium student. Checkout uses the separate free account. Keep overrides in the process environment and out of reports.

Start the local development server with QA_DISPOSABLE_DATA=1 only when it uses a disposable fixture database. The runner reads fixture availability from the running guide. Prefix records with the run name. Check for existing records, orders and entitlements before repeating a write. Restore changed global settings. Use synthetic values for key-field tests.

For delivery flows start the development server with QA_MAIL_CAPTURE=1. The local Payload adapter writes messages under test-results/chess-walkthrough/mail. Inspect only messages for the test recipient. For payments enable capture and use disposable accounts and the Razorpay sandbox. Set QA_OFFLINE_AI=1 on a server deliberately configured without provider access.

## Assisted steps

Use `--supervised-only` to pause on manual procedures while keeping automatic assertions unattended. When resuming a long run, `--review-file filename.json` accepts previously observed supervised results from that run directory. Each entry maps one supervised check ID to `outcome` and `evidence`. Preserve the observation's actual scope, including browser timeouts and fixtures that only reached the API.

The guide tab and role-specific work tabs have separate sessions. Read the active check's action and expected result. Use the work tab or the terminal's compact actions. `inspect` shows buttons and labels, `click button Next move` clicks an accessible button, and `fill Session topic = QA Lucena` fills a labeled field. For repeated controls scope browser actions to the relevant card, form or dialog.

Compare the resulting UI state or API response with the expected observation. Review privilege checks defensively in source. Enter one line such as `Pass Previous restored the original board position.` The runner saves it in the guide. Record Fail for a mismatch, Partial for incomplete evidence or Blocked with the missing prerequisite. Use a focused screenshot only when it helps resolve a visual check or failure.

In assisted mode a partial or failed automated observation can also open a review. Enter `keep` to preserve it, or inspect the work tab and enter the corrected outcome with evidence. Use `scope dialog Dialog name` to limit actions to a named container and `scope clear` to leave it. Use `choose LABEL = OPTION` for a dropdown and `drag e2 e4` for a board move.

For the hosted membership checks, sign in as a dedicated free buyer and record the locked lesson ID. Select monthly Intermediate and verify the order currency and 19,900 paise. The Razorpay test bank opens in a separate browser page after choosing Netbanking. Listen for that page before choosing a bank, wait for the Razorpay HTTPS origin, then choose the mock bank’s Success control. Start listening for the verification callback before confirming. Reconcile the payment ledger and local receipt by buyer, sign in through a fresh context and play the same lesson. Use another buyer for cancellation, confirm any exit prompt and check the visible notice, free plan and receipt count.

## Local model for AI acceptance checks

Use a Python 3.11+ virtual environment with `gpt4all==2.8.2`. Download `qwen2.5-1.5b-instruct-q4_k_m.gguf` from the official Qwen/Qwen2.5-1.5B-Instruct-GGUF repository on Hugging Face into a local model directory. Run `python scripts/walkthrough/local-ai.py MODEL_DIRECTORY`. The server verifies the model checksum before listening on 127.0.0.1:18081. Set `QA_LOCAL_AI=1` and `QA_DISPOSABLE_DATA=1` on the loopback application with a disposable `chess_qa_` database. No provider key is needed. Check the rendered answers for the submitted position, moves, or requested curriculum and record local-model evidence. Stop the test server when finished.
