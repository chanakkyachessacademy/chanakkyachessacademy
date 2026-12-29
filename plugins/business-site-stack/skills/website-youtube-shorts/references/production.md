# Production reference

## Capture the product as a customer sees it

1. Use a real mobile viewport with a consistent aspect ratio. A 432 × 768 CSS viewport can be rendered to 1080 × 1920 with equal horizontal and vertical scaling. If the recorder adds blank padding or captures only one corner, change the capture setup and verify a test frame before recording the walkthrough.
2. Open directly on the public homepage. Place the question over the live page and explain each tap. Keep the final result visible beneath any closing message.
3. Keep the recording running through every menu, page load, role change and result. Use one normal-speed take without cuts or joins. Retake from Home if the route is unclear.
4. In production demos, choose read-only interactions or an authorized test workflow. Keep passwords masked and private account details, tokens, real customer data, and payment information out of the capture. Use sandbox checkout or show the actual manual workflow and its resulting status. A queued request and a successful payment are different claims.

## Timing and styling

- Rehearse the complete route at reading speed. Fit a 60-second Short by tightening narration and focusing on one outcome. If the full route exceeds a hard limit, flag it before capture. Never skip taps or accelerate the recording.
- Write short lines that a first-time viewer can follow while watching. Say the visible button name, then explain what its result means. Generate captions from a timed recording or speech marks and check them against the final audio. If narration is synthesized, use the requested accent and make sure acronyms, currency, and product terms are pronounced clearly.
- Read the site's styles or inspect its UI for fonts and colors. Reuse permitted local fonts or brand assets. For a role switch, match overlays to the current interface where practical. Use contrast and a compact treatment so labels read at phone size. On a busy screen, move the label to clear space.
- Where duration, eligibility, or a platform limit matters, verify the current official YouTube requirements or the notice shown in Studio. A saved upload and a processing-complete video are distinct states.

## Upload copy and quality checks

Use the real navigation label and a stable path the customer can follow. Prefer a path on their own website for protected dashboards. Only include a full destination if it is correct for the intended audience. For more than one role, list the entry points in order.

~~~text
Where to open this page
Admin → Orders → /admin/orders
Customer → Order History → /account/orders

Add each path after your website address and sign in with the role shown.

1. Open the sample order.
2. Change its status to Fulfilled and save.
3. Check Order History as the customer.

Expected result
The sample order displays Fulfilled.
~~~

- Replay every step from Home through the final result at phone size. Verify that overlays leave the necessary controls visible and that the final result stays readable for about four seconds unless the task needs more time.
- Use an available media probe, such as ffprobe, to verify frame size, aspect ratio, runtime, and audio streams. Verify that the SRT is UTF-8, its cues are ordered and end within the video, and its text follows the final speech and picture. Confirm each video has the intended caption file and upload description.
- When producing a series, keep the local names and numbering aligned across MP4s, caption files, and upload copy. Keep earlier versions until the new version is approved or the user asks to replace them.