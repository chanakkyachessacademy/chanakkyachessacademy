# 07 — Collections & Schemas

Collections represent domain entities (Posts, Pages, Users, DailyPuzzles, VideoClasses, Achievements, Media, Categories, Contact).

Best practices:
- Use `admin.useAsTitle` for human-friendly list views.
- Index frequently queried fields (e.g., slug, publish date).
- Keep relationships explicit and set `depth` when fetching.

Schema changes workflow:
1. Add/update collection file in `src/collections/`.
2. Run `pnpm payload generate:types`.
3. Test changes in local admin UI.
