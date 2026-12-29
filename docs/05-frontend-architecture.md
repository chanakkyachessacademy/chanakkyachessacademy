# 05 — Frontend Architecture

The frontend uses Next.js 15 App Router with Server Components by default. Key patterns:

- Server Components for data fetching when possible (fewer client payloads).
- Client Components only when state or browser APIs are required (use `use client`).
- Tailwind for styling; small utility components in `src/components/`.
- Chess UI: `react-chessboard`, `chess.js` for rules, `stockfish` for analysis.

Data flow:
- CMS-driven pages fetch content via Payload Local API in server components.
- Client components call API routes for dynamic interactions (e.g., solve puzzles).
