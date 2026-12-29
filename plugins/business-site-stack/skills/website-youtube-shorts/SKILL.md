---
name: website-youtube-shorts
description: Handle Viyaga YouTube Shorts cover creation, upload and verification with the company logo on every authorized upload. Use for continuous homepage-to-feature navigation, rehearsal QA, English and Tamil SRT production, YouTube Studio publishing, upload recovery and caption or playlist corrections. Build a bank of client questions from a real website, dashboard, or web app, then turn selected questions into branded YouTube Shorts. Use for product demos, feature walkthroughs, and client Q&A series with portrait footage, narration, timed captions, or upload copy.
---

# Website YouTube Shorts

Make each Short answer one question a customer would actually ask. Start where the viewer would start, show the action in the product, and end on a visible result. Explain the feature in the language of its intended audience.

## Recording and publishing checks

Read the [shared release workflow](../website-youtube-client-demo/references/release.md) before testing or uploading. For each new video, record a pass or failure with fresh evidence for every item in status.md. Do not capture even a framing sample until all seven pass.

1. Run every required workflow end to end and confirm the expected outcome.
2. Test every relevant role, including permitted actions and denied access.
3. Verify the same records, statuses and totals after refresh and again after signing out and logging back in.
4. Resolve and retest all critical functional defects and all privacy issues.
5. Resolve every visible UI issue on the recording path. Check screenshots at the intended viewing size.
6. Complete two consecutive successful rehearsals from Home to the final result. Log each separately on the approved build.
7. Review the Indian English narration script and both English and Tamil subtitle texts against the verified steps, client questions and visible outcomes.

If evidence is missing or a check fails, stop recording preparation, log the issue, fix it within scope and repeat affected tests before both rehearsals. Before upload, replay the full export with each subtitle track. Require audible Indian English narration matching the demonstrated workflow and separate synchronized English and Tamil SRT files. Block release for missing tracks, mistranslations or timing errors.

For authorized uploads, reconcile drafts, schedules and saved IDs first. Log the ID immediately, verify each requested subtitle track is published, then check saved artwork, metadata, playlist and release status. Resume incomplete items on the same ID. Apply only requested edits to existing releases.

## Required for every video and Short — one continuous take from Home

The first frame must show the actual public homepage with navigation visible. Begin the client question there. No opening card, preview montage, dashboard start or direct feature link. Explain where to go before each click or tap. Name the visible label, move smoothly to it, pause briefly, activate it and let the next page settle. Show every menu, submenu, role selection and workspace entry. On mobile, explain and open the menu. Identify the destination by its heading before demonstrating the feature. Keep the full route to each subsequent feature visible too.

Record one uninterrupted screen capture at normal speed from Home through the final result. Keep scrolling gradual and the cursor easy to follow. No cuts, joins, pause and resume, speed changes, skipped loaders, instant scroll jumps or switches to preloaded pages. Keep the question, captions and closing message over the live page clear of controls.

Use a safe fictional session prepared before capture. Explain the signed-in role on Home and use the real account or portal entry. If sign-in is part of the lesson, use a safe demo flow with sensitive fields protected throughout. Never show secrets. For a separate staff portal, explain the handoff on Home and visibly open its approved entry point. If no safe reproducible path exists, report the blocker.

Log the route using exact labels and timestamps. Replay the whole export against the rehearsal path. Reject missing clicks, unexplained jumps or unreadable navigation. If a take fails, reset the fixtures and record again from Home. Never patch in another clip. Rehearse timing to fit the requested duration without removing navigation.

## Generate the client question bank first

- Inspect the website and any available client FAQs, help pages, support questions, and demo accounts. Walk through the main journeys for each relevant role, from getting started through routine work, common problems, permissions, and visible results.
- When verified workflow results are available from the build, use the recorded roles, routes, fictional records and outcomes to ground the questions and verify each selected workflow in the recording environment.
- Generate as many distinct and useful questions as the evidence supports. Write them in the client's everyday words and group them by role or journey. Merge duplicates and keep features out of the recording queue until you can verify that they exist and can be demonstrated.
- Give each question a short record with the audience, verified feature, starting page or menu, action, expected result, and any demo prerequisite. Rank questions by client value and how clearly the answer can be shown. Deliver the broader numbered question bank first, then use the requested number of questions from that bank as the production queue. Keep the remaining questions available as future ideas.

## Use the same pattern across the series

- Use the requested audience, language, voice, runtime, and visual style. Reuse the established pattern when available. For a new series with an undefined style, make one representative sample to settle the layout and pacing. Pause at the sample when the user asks to review it first. When the user requests the full series in an established format, proceed through the queue after presenting the question bank.
- Use the same sequence for each Short. Open with the customer question, show the real steps, hold on the result, explain the benefit, and close with the series call to action when appropriate. Keep the framing, typography, colors, role labels, voice, and caption treatment consistent across episodes.
- For a narrated customer Q&A, default to a 60-second 1080 × 1920 portrait video. Fit the workflow to the time it needs. Use the user's existing style when one is supplied, while preserving narration and both subtitle tracks.
- Inspect the relevant pages and the real role or account needed for each action. Write down the path, visible control labels, action, expected result, and customer benefit. Tailor the benefit to the viewer's job. Base it on what the video demonstrates.

## Record and edit

- Prefer a demo or test environment with representative records and fictional identities. For actions that write data, verify the permitted environment and confirm the resulting state through the normal product UI. Show the exact status the product displays, such as **Paid**, **Pending**, or **Simulated**. Describe the limitation clearly if a gateway, permission, or demo setting blocks the intended action.
- Record the actual responsive page at a fixed portrait viewport. For full-screen or no-zoom requests, keep all four edges visible. Use smooth scrolling and brief tap indicators for emphasis. Place the question in a short caption over the homepage, clear of navigation.
- Match the site's type, theme, accent color, and component styling for added cards, labels, and captions. Use a small role and page-path label where it helps navigation. Update it when the role or page changes. Keep labels and captions clear of forms, buttons, and the result.
- Show one action at a time. Synchronize Indian English narration and captions to the controls and role changes. Hold the verified result long enough to read it, explain one concrete benefit, and end with a brief call to action if appropriate.
- For capture decisions, timing, and final checks, read [the production reference](references/production.md).

## Deliver

- Provide the MP4 and copy-ready YouTube title and description. Provide separate timed English and Tamil SRT files. Include burned-in captions when requested. Open with the question and outcome, then give the role, menu path and concise steps.
- Verify the exported video at phone size, the final framing and duration, the audio when present, and the subtitle timing. Disclose gaps in playback review or workflows that could only be partly shown.
- Treat uploading and changing visibility as separate from local delivery. Follow the user's publishing authorization and requested visibility. If Studio blocks the upload, report the exact blocker and which files were completed.

## Connected workflows

Before production use the [shared demo preparation workflow](../../operations.md#demo-preparation). Link each claim to the current verified feature inventory. Reuse the same fictional records and role names across the brochure, walkthrough and Shorts. Verify the final export against the manifest.

## Viyaga channel artwork

On every authorized Viyaga upload, automatically generate the branded Shorts cover, upload it in YouTube Studio and verify the saved thumbnail for each video ID. Follow the [artwork guide](../website-youtube-client-demo/assets/viyaga/README.md) and use its render.mjs and bundled logo.png. This is part of publishing even when the user does not mention artwork. Check desktop Upload file first, including for Shorts. Respect explicit overrides and use the corresponding client identity for other channels. For local-only requests generate the artwork without publishing.
