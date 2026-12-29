---
name: website-youtube-client-demo
description: Handle Viyaga YouTube video thumbnail creation, upload and verification with the company logo on every authorized upload. Use for continuous homepage-to-feature navigation, rehearsal QA, English and Tamil SRT production, YouTube Studio publishing, upload recovery and caption or playlist corrections. Produce long-form YouTube client walkthroughs of websites, dashboards, and web apps. Use when a client demo needs realistic seeded data, role-based feature coverage, smooth screen recordings, Indian English narration, timed subtitles and chapters, or a YouTube upload package.
---

# Website YouTube Client Demo

Create a walkthrough that shows clients how the product works from start to finish. Explain each feature in terms of the task the client wants to accomplish, then show the action and its visible result.

## Recording and publishing checks

Read the [shared release workflow](./references/release.md) before testing or uploading. For each new video, record a pass or failure with fresh evidence for every item in status.md. Do not capture even a framing sample until all seven pass.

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

## Map and prepare the demo

- Inspect the product, existing demo environments, seed commands, and user roles. Make a coverage sheet before recording. For each feature, record the role, page or menu, fixture, action, expected result, and client benefit. Group chapters by customer journey or role, and record coverage gaps as you encounter them.
- When the build hands off verified workflow results, use their roles, routes, fictional records and observed outcomes to populate the coverage sheet. Check them in the recording environment.
- Seed realistic fictional data before capture when the project supports it and the environment is authorized. Reuse existing seed tools and fixtures where practical. Give lists enough variety to make filters, totals, and empty states meaningful. Link records across roles when the walkthrough depends on them. Make seeding safe to repeat and verify the records through the same accounts used to record.
- On a public site without a writable demo, use existing public content and demonstrate read-only workflows. Identify the missing prerequisite for any feature that needs a test account or data. Use sandbox payments and simulated messaging when available, and show their actual outcomes.

## Record and tell the story

- For a laptop-style demo, default to a **1440 × 810 desktop browser viewport at 100% browser zoom** and match the recorder size to the viewport. Export the whole frame at **1920 × 1080 landscape**. Use 1600 × 900 if the narrower viewport hides a desktop control needed for the demo. Follow the user's requested dimensions and format when specified.
- Before the full recording, capture a **5–10 second test clip** of a representative form or dashboard. Inspect both the raw and exported frames. The webpage should fill the frame and the smallest important label should be readable at normal playback size. Fix the capture bounds if the page occupies only a corner or has padding. Use a narrower desktop viewport if the page fills the frame but the controls look small.
- Use a fixed framing scale, smooth scrolling, and enough dwell time to read controls and results. Match the site's typography and colors in added cards and labels, and keep overlays away from the interaction.
- Open with what the client will learn, show the real workflows in chapter order, and make role changes clear. Cover every verified feature in scope. Explain repeated navigation and wait for each page to settle. Show the actual result after each consequential action.
- Write friendly Indian English narration in short sentences with natural pauses. Keep the website's feature names recognizable. Rehearse against measured speech and align the narration to the unbroken recording. Generate timed captions from the final narration or its word timings. Export the timestamped script used for the voiceover.
- Read [the production reference](references/production.md) for demo fixtures, laptop capture and framing checks, timing, and Studio handoff.

## Deliver and verify

- Deliver the narrated MP4, separate SRTs for all target languages, timestamped narration script, thumbnail, and copy-ready title and description. Include chapters from the final export, useful menu directions or page paths, and one relevant client call to action. Include viewer-usable demo links when approved.
- Review the exported footage, audible narration, caption alignment, and chapter starts. Give the user the deliverables and identify any feature that could not be shown or verified.
- Upload only with authorization. Verify the destination channel before file selection. Use the requested visibility, or Private if upload is authorized and visibility is unspecified. Verify Studio's upload, processing, visibility, and caption status. Report the video link and any concrete blocker.

## Connected workflows

Before production use the [shared demo preparation workflow](../../operations.md#demo-preparation). Link each claim to the current verified feature inventory. Reuse the same fictional records and role names across the brochure, walkthrough and Shorts. Verify the final export against the manifest.

## Viyaga channel artwork

On every authorized Viyaga upload, automatically generate the branded video thumbnail, upload it in YouTube Studio and verify the saved thumbnail for each video ID. Follow the [artwork guide](./assets/viyaga/README.md) and use its render.mjs and bundled logo.png. This is part of publishing even when the user does not mention artwork. Check desktop Upload file first, including for Shorts. Respect explicit overrides and use the corresponding client identity for other channels. For local-only requests generate the artwork without publishing.
