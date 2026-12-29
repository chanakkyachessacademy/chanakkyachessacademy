# 17 — Performance & Scaling

Recommendations:
- Use caching and static rendering where possible (ISR / static props) for high-traffic pages.
- Limit `depth` on relationship queries to avoid over-fetching.
- Index Mongo queries for commonly-filtered fields.
- Offload heavy tasks (image processing) to background workers or CDN.

Scale considerations:
- Use Mongo Atlas for managed scaling.
- Add read replicas or caching (Redis) for high-read workloads.
