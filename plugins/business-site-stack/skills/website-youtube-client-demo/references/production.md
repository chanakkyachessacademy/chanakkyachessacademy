# Long-form website demo production

## Coverage and fixture preparation

Build a small coverage sheet with the chapter, feature, role, route, record, intended action, expected visible result, and outcome. Use outcomes such as Verified, Partial, or Blocked until capture checks are complete. A role-switch workflow should demonstrate the same connected record from both roles when the audience needs to see that handoff.

- Find the existing seed entry point and environment boundary before running it. Use an explicitly authorized demo, sandbox, or disposable database. Keep unrelated records intact. Prefer stable fixture keys and upserts, or scope a reset to records created for the selected run. Verify fixture links, access, and date-sensitive states before recording.
- Seed enough examples to give relevant screens context. For example, a staff user can open a submitted service request, change its status, and confirm that the same request appears in the customer's portal. Use representative statuses only where the actual product supports them.
- Use seeded identities and safe test channels for workflow actions. Keep passwords, tokens, personal contact records, and payment data out of the recording. Distinguish a sandbox checkout, a pending request, a manual ledger entry, and a successful payment in the voiceover and on screen.
- A public-site chapter can show real navigation, filtering, details, and form entry with fictional data. Submit only when authorized. If submission is unavailable, show through the last verified step and name the limitation. Give the viewer a menu path they can reproduce on their own site.

## Set up laptop framing

- Treat **browser viewport**, **raw recording size**, and **export size** as separate settings. Start with a 1440 × 810 desktop content viewport at 100% browser zoom and record at 1440 × 810. Configure an automated recorder's explicit viewport and video size to match. For native browser capture, measure the page's content area and use matching capture bounds. Record the webpage edge to edge.
- Use 1600 × 900 if the narrower viewport hides a desktop menu, changes the layout needed for a workflow, or removes an important control. Honor dimensions the user specifies. If the intended export is 1920 × 1080, scale the entire 16:9 capture uniformly. Keep the scale fixed between scenes, without stretching or cutting off navigation.
- Record a 5–10 second test clip of a representative form or dashboard table. Inspect a raw frame and an exported frame at normal playback size. Check that the page fills the canvas and that the smallest important label is readable. If the page sits in a corner or has padding, fix the capture bounds or viewport-to-recorder mismatch and retake the clip. If it already fills the frame but the controls are small, choose a narrower desktop viewport that retains the required controls and retest.
- Log the verified viewport, recording size, and export size. Recheck framing after changing roles, browser sessions, or capture sources so later scenes keep the same scale and layout.

## Capture and align the timeline

1. Use the reference clip to confirm responsive layout, scroll behavior, and label placement. Capture clean footage when possible so captions and labels can be placed after capture. Avoid baking browser credentials or a private address into overlays or descriptions.
2. Capture the complete route from the public homepage in one continuous take. Narrate each visible label before clicking it. Show the full role handoff and every menu. Wait for each page to render and hold the result. If a step is missed, retake the whole walkthrough from Home.
3. Build timestamps from the uninterrupted recording. Track scene start and end, displayed control or result, narration text, and any chapter title. Write short spoken lines with room for pauses. Verify that each line fits the scene and that features, names, acronyms, times, and currency sound correct for the requested audience.
4. Time captions to the final audio. Use speech or word timing data where available, and check that captions are ordered, legible, and within the video duration. If a scene changes length, update the affected narration, caption cues, and chapter starts together.

## Package and YouTube handoff

- Provide a MP4 with a compatible video and audio stream, a UTF-8 timed SRT, and a plain-text timestamped script. Use a landscape thumbnail by default with site-matched typography and colors and a title legible at small size. Use frames or approved brand assets from the demonstrated site.
- Write a specific, searchable title and a description that gives the viewer the outcome first. Follow with chapters from the exported video and short menu directions for the most useful workflows. Separate the demo entry links from instructions for a client's own site. Localhost links belong in a local handoff, and viewer-facing links must point to a usable destination. Keep tags, a suggested pinned comment, and extra upload fields optional when they add value.
- Validate video resolution, duration, and audio stream with an available media probe. Review the entire route from Home through every role change and result at the intended viewing size. Confirm that the chapter markers land on the correct frames and correspond to the supplied script and subtitle file.
- When authorized to upload, use the signed-in channel and confirm the channel name. Set title, description, visibility, video language, and the truthful audience designation required by Studio. Attach the thumbnail and the timed SRT through the subtitle upload. Check the resulting video entry and visibility after saving.
- When Studio reports a quota, authentication, processing, or file error, keep the finished local package, record the exact blocker, and distinguish which videos are saved from which are still pending. Verify current YouTube chapter or upload requirements through Studio or official help when those requirements affect delivery.
