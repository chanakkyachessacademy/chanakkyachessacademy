---
name: website-client-brochure
description: Create or update a client-facing marketing brochure PDF for a website, dashboard, or web app, using an existing brochure as a layout and content reference. Use for sales handouts, product feature brochures, client demo guides, and onboarding overviews.
---

# Website Client Brochure

Make a brochure that tells a prospective client what the product does, what they can try, and how to take the next step. Write for a decision-maker who may be unfamiliar with the website.

## Start from the reference and the real product

- Use the PDF supplied by the user first. In the chess platform workspace, use the existing `marketing/Chess-Platform-Client-Brochure.pdf` when no other reference is named. Read [the brochure reference](references/marketing-brochure-pattern.md) for its structure and a reusable way to adapt it.
- If the brochure is being updated, preserve the author's copy, page order, and layout where they still serve the requested change. Inspect the source files, if available, before rebuilding a PDF. Keep the existing brochure available unless the user wants it replaced.
- Inspect the website, approved product material, and any available demo. For each claim, identify the real feature, who uses it, the task it helps with, and a result or screenshot that demonstrates it. Confirm pricing, integrations, plan access, and support details before showing them. Describe simulated or sandbox actions as such.
- When the build supplies verified workflow results, use their roles, routes, fictional records and observed outcomes for the claims and demo steps. Confirm those steps in the demo the reader can access.
- Identify the intended audience, distribution, and call to action. Use the site's typography, colors, and approved visuals. Follow the supplied design reference where the user asks to retain it. Adapt headings and examples to the product being sold.

## Write and lay out the brochure

- Lead with what the client can accomplish. Then explain the main problems it solves, the workflows available to each relevant role, and what the client can do next. Give screenshots space and short captions that identify the visible result.
- When the client can try a demo, give each entry link a purpose and offer a short role-based walkthrough. Include the starting menu or URL path, one action to try, and what the client should see. Use viewer-accessible links for shareable PDFs. Include loopback or internal links only for a handoff where the reader can use them, and label them as local or internal.
- Keep sign-in instructions appropriate for the audience. Include credential material only when the user explicitly approves the specific disposable account and the distribution. Keep private records, real credentials, and sensitive screenshots out of the output. If demo data needs work, verify the authorized environment before making changes.
- Deliver a PDF. Preserve or provide an editable source when requested or when it is part of the existing workflow. Use the existing page size unless the user wants a different format. Keep claims and demo instructions as selectable text and insert actual PDF link annotations for meaningful destinations.

## Review and deliver

- Render every exported page and check text, contrast, margins, page numbers, screenshots, and PDF links. At ordinary reading size, the reader should be able to find the product benefit, demo entry, and next step quickly.
- Verify that the brochure has the intended roles, live links, and real demonstration outcomes. Report any unavailable feature or link whose feasibility remains unverified. Share externally only when authorized.

## Connected workflows

Before production use the [shared demo preparation workflow](../../operations.md#demo-preparation). Link each claim to the current verified feature inventory. Reuse the same fictional records and role names across the brochure, walkthrough and Shorts. Verify the final export against the manifest.
