# 19 — Contributing & Standards

Follow the repository's contribution guidelines:

- Create a feature branch off `main`.
- Keep PRs concise and link issues.
- Run linters and tests locally:

```bash
pnpm lint
pnpm tsc --noEmit
pnpm test:unit
```

Coding standards:
- TypeScript-first — prefer strong types and generated `payload-types.ts`.
- Keep components small and focused.
