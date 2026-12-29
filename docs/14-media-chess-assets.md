# 14 — Media & Chess Assets

Media management covers images, videos, and chess-related assets (FEN, PGNs, engine binaries).

Recommendations:
- Store images in Payload `media` collection and use `sharp` for processing.
- Keep large engines (stockfish) in `public/stockfish` and load them lazily in the client.
- Validate FEN strings server-side before saving to `daily-puzzles`.
