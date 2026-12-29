# From tested workflow to verified YouTube release

Apply to each episode separately. For a Short, scope the checks to its one question and the roles affected. For an existing upload or an artwork-only job, perform only the requested steps and preserve everything else.

## Before recording anything, including a framing sample

1. Record the audience, duration, build, environment, roles, requested languages and release instructions in the episode's status.md. Use isolated fictional accounts. Disable live delivery and payment paths. Never include secrets, real personal details, browser notifications or internal URLs in footage or public copy.
2. Start at Home. Follow the actual menu as each relevant role. Prefer the normal management panel for staff work. Show any necessary CMS handoff honestly. Follow one fictional record across roles and reconcile opening and closing counts, balances and statuses. Test a mistake, correction and retry where relevant. Check for duplicate consequences. Refresh and sign out and back in to verify persistence. Check an unrelated account cannot view or modify private records, including through a direct link.
3. Save fresh redacted screenshots and expected versus observed outcomes. Inspect loading, empty, success and error states at capture size. Resolve visible defects, clipped controls and confusing feedback within scope. Stop capture for unresolved defects, privacy risks or broken steps. Log the blocker and retest after a fix. Distinguish local fixes from deployed behaviour.
4. Complete two consecutive clean end-to-end rehearsals from equivalent reset fixtures. Log each run separately with time, build, fixture, roles, results and evidence paths. A changed workflow or failed run restarts the pair. Screenshots and test logs suffice for rehearsal evidence.
5. Review each scene against evidence using this row format. Ask the likely client question when the control appears and answer it while showing the result. Explain who can act, recovery, practical value and limits where relevant. Never infer delivery from a queued message or collection from a raised fee.

| Scene and role | Client question | Visible action and outcome | Evidence path | Narration and translated answer | Review |
|---|---|---|---|---|---|
| Example only, owner | Has the parent paid? | Compare outstanding and collected totals before and after creating the fee | Replace with actual screenshots | Write only what the figures prove | Pending |

Approve capture only after logging evidence for all seven checks in SKILL.md, including both rehearsals and the script and translation review. Keep the same build and equivalent clean fixtures. If interrupted, check for previous writes, reset safely and retake from Home. Resume upload work separately.

## Capture and export

- Test a short sample, keep it out of the export, then record one continuous normal-speed take from the public homepage through the result. Treat scenes as timestamps only. Leave space for two lines of captions and hold results long enough to read. Explain each visible control before activation. Rehearse speech and pauses around real page loads. Never trim waits, pause capture or join clips.
- Use natural Indian English narration and separate English and Tamil SRTs for every Viyaga demo and Short. Preserve UI names, figures, negation and client questions in both. Translate by meaning. Check pronunciation and Tamil readability. Keep one shared cue timeline for paired translations.
- Probe the final file for runtime, dimensions, aspect, codecs and audio. For landscape use 1080p H.264/AAC MP4 unless otherwise specified. Play the export, listen to speech, inspect every scene and test each caption track at the start, middle, end and role changes. Check for drift, obscured buttons and leaked data. Verify the first frame shows Home and replay the entire route against the logged clicks and timestamps. Block upload for missing navigation or discontinuities. Derive chapters from the verified export.
- Run `node scripts/check-captions.mjs 576.96 en.srt ta.srt` from the client-demo skill with actual duration in seconds and absolute subtitle paths. Supply both tracks for bilingual releases. The check compares exact cue boundaries for paired tracks. Separately review translation quality and video sync. Keep clean UTF-8 SRT files with blank lines between cues. For import errors retry LF endings and one text line per cue, preserving words and times.
- Save MP4, SRTs, timestamped script, artwork, metadata and QA evidence together. Record export approval before upload. Embedded or burned captions alone do not verify selectable YouTube tracks.

## Upload and resume in Studio

1. Require upload authorization. Honour standing series instructions for channel, playlist, timing and visibility. If authorized to publish after completion, continue in the same run. Keep local-only work offline. Never carry one client's approval into another project.
2. Check the channel identity, saved IDs, channel uploads, drafts, scheduled entries and playlist. Compare title, runtime, thumbnail and content. Resume a matching ID. Resolve ambiguous matches before uploading. Immediately log any assigned ID and URL, even for a draft or partial failure. Never reupload to fix captions or artwork.
3. Write a unique searchable feature and benefit title. Open the description with the client's question and a verified answer. Include useful steps, accurate long-form chapters starting at 00:00, public playlist link, relevant hashtags and a concise call to action. Disclose fictional data, simulated services, editing and synthetic narration as applicable. Exclude local paths. Use high-contrast branded 16:9 artwork for long videos and the Shorts cover workflow for portrait. Check at mobile size.
4. Select the exact playlist and verify its ID, especially where language editions share a name. Set the spoken video language, accurate audience and applicable AI disclosures using the current Studio prompts. After closing a dialog, confirm the selected values persisted before continuing.
5. For new uploads stage privately when needed for verification. Import the original SRT with timing in Video elements or Languages. Open the exact video's Languages page. If routed to channel Languages, select the matching video ID. Add each translation under manual subtitles with timing. Confirm first and last cues and publish each track, including the original if still a draft. Verify published status per language. Avoid overwriting unrelated tracks.
6. Check processing and Studio checks separately. Investigate any notices. Reopen Details and compare saved title, description, chapters, language, playlist and uploaded thumbnail. Apply the authorized visibility or schedule only after required checks pass. Default to private if unspecified. Verify the saved playlist row, ID, visibility and actual publication or scheduled time with timezone. Keep existing schedules intact. Distinguish scheduled from public.
7. For a thumbnail quota, retain the file and retry only the artwork on that ID after reset when authorized. For sign-in, permission or processing issues save the precise pending step and continue independent work. On interruption reconcile Studio before retrying. Never mark the series complete based on playlist count alone.

Append an evidence entry after each transition to status.md. Exclude credentials.

| Time and episode | Build or export | Channel and playlist ID | Video ID and URL | Checks and notices | Saved metadata and artwork | Published caption languages | Visibility and release time | Evidence and next step |
|---|---|---|---|---|---|---|---|---|
