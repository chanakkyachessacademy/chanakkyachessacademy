# Viyaga channel artwork

Run in a project with Playwright Chromium, React, react-dom and lucide-react installed. Use Impact and Segoe UI. The renderer resolves packages from the working directory.

    node plugins/business-site-stack/skills/website-youtube-client-demo/assets/viyaga/render.mjs channel-brand

In the output directory create videos.txt and shorts.txt as UTF-8, one entry per line. Leave unused lists empty. Fields are video ID or safe slug, first line, second line, label and installed Lucide icon name.

    swiss-demo|Swiss chess|Tournament|Tamil • In person|Trophy

Use two short lines under 16 characters each. Verify topic, language and role against the video. Inspect the logo, font fit and mobile crop before upload. Use a separate folder per batch as matching files are replaced.

## Default for every authorized Viyaga upload

Confirm @viyaga_enterprises and the requested visibility. Use the actual subject and language to write two concise headline lines and a label. Run the bundled script from the working project with its absolute script path when installed. Examples for one asset at a time

    node plugins/business-site-stack/skills/website-youtube-client-demo/assets/viyaga/render.mjs channel-brand videos swiss-en "Swiss chess" "Tournament" "English demo" Trophy
    node plugins/business-site-stack/skills/website-youtube-client-demo/assets/viyaga/render.mjs channel-brand shorts review "Review a" "Chess game" "Coach view" Search

Single mode needs no lists and leaves the banner untouched. Use videos for 1600 × 900 and shorts for 1080 × 1920. Batch mode also produces a centred 2560 × 1440 banner. Use the original bundled logo.png on every asset. Keep the video footage unchanged. If the working project lacks dependencies, run from a prepared rendering workspace. Inspect the result before selecting it.

1. Match each output folder and slug to the exact Studio video ID, title, language and format. Record this mapping when the video gets its ID. Preserve any existing unsaved user edits.
2. In Studio Details → Thumbnail, try Upload file for BOTH regular videos and Shorts. If absent during upload, reopen that video's Details after processing. For an existing thumbnail use its Options → Change or Upload file. Attach the matching JPEG using the browser file chooser.
3. Wait for upload completion and check the preview. Save or finish the authorized publishing flow. Check Changes saved, then reopen the same ID and verify Uploaded thumbnail. A local file, disabled Save button or temporary filename alone is insufficient. Check each item separately and retry failed artwork on the original ID.
4. If Studio blocks a cover, report the specific ID and reason and retain the artwork. If only frame selection is available, explain the mobile option. Never delete or repost, change audience or visibility to bypass a blocker, or assume mobile-only editing. Complete independent items and report verified saves separately from outstanding artwork. Do not publish unrelated channel branding.
