# Chanakkya Chess Academy – Project Documentation

## Overview

**Chanakkya Chess Academy** is a **Next.js 16 + Payload CMS 3** based web platform designed to manage and deliver **chess-related educational content**. The system supports daily puzzles, video lessons, blog posts, achievements, premium content gating, and a modern CMS-driven frontend.

This project is built with **type safety, scalability, and performance** as first-class goals.

---

## Key Features
- Collections change

- CMS-driven pages & blogs
- Daily chess puzzles (FEN-based)
- Video classes with premium access control
- Student achievements showcase
✅ End of Documentation
```

## Contributing

- **Branching & PRs**: Fork, create a feature branch from `main`, open a PR with a descriptive title and link related issues.
- **Commit messages**: Keep short, imperative, and reference issue IDs when applicable.
- **Local checks**: Run linting, type checks and tests before opening a PR:

```bash
pnpm lint
pnpm tsc --noEmit
pnpm test:unit
pnpm test:int
```

---

## Adding or Modifying a Collection

1. Add a new file under `src/collections/` exporting a `CollectionConfig`.
2. Follow Payload rules from the project AGENTS.md (typescript-first, pass `req` in hooks, `overrideAccess: false` when using a user).
3. Generate types and import maps:

```bash
pnpm payload generate:types
pnpm payload generate:importmap
```

4. Run `pnpm dev` and visit `/admin` to inspect the admin UI and fields.

---

## Hooks & Transaction Safety

- Always pass `req` to nested `payload` calls inside hooks to keep operations atomic.
- Use `context` flags to prevent infinite hook loops (e.g., `context.skipHooks`).
- Avoid side-effecting `afterChange` hooks without careful loop-prevention and tests.

Example pattern:

```ts
await req.payload.create({
	collection: 'audit-log',
	data: { action: 'created-post', ref: doc.id },
	req, // preserves transaction context
})
```

---

## Local API Usage (Secure Patterns)

- Enforce access control when calling the local API with a `user`:

```ts
await payload.find({
	collection: 'posts',
	user: someUser,
	overrideAccess: false, // must be explicit to enforce access
})
```

- Administrative operations (intentional bypass) should omit `user`.

---

## Seeding & Development Utilities

- Seed endpoints live under `src/endpoints/seed`.
- Protect seeds behind env guards or disable in production.
- Typical seed command (project-specific):

```bash
pnpm run seed
```

If no script exists, run the endpoint locally or call the seeding script directly.

---

## CI / Testing

- Unit & integration: `pnpm test:unit` / `pnpm test:int` (Vitest).
- E2E: `pnpm test:e2e` (Playwright) — run in CI with a headless browser.
- Include `pnpm payload generate:types` in CI to ensure types stay current.

---

## Troubleshooting

- Types out of sync: run `pnpm payload generate:types` and `pnpm tsc --noEmit`.
- Admin 404 or login issues: confirm `NEXT_PUBLIC_SERVER_URL` and `PAYLOAD_SECRET` are set.
- Mongo connection errors: verify `DATABASE_URL` and that Mongo is reachable (replica set for transactions).

---

## Contacts & Maintainers

- Primary: Chanakkya Chess Academy maintainers (check CONTRIBUTORS file or repo owners).
- For urgent infra issues: contact the team responsible for the deployment platform (Vercel/hosting).

---

✅ End of Documentation
```
- Role-based authentication
- SEO-friendly content
- Fully typed Payload API

---

## Tech Stack

### Core

- **Node.js**: >= 18.20.2
- **Framework**: Next.js 15 (App Router)
- **CMS**: Payload CMS 3.69
- **Database**: MongoDB
- **Language**: TypeScript 5.7

### Frontend

- React 19
- Tailwind CSS
- Radix UI
- Framer Motion
- Lucide Icons

### Chess & Media

- chess.js
- stockfish
- react-chessboard
- sharp (image processing)

### Tooling & Testing

- pnpm (v9 / v10)
- Vitest (unit & integration tests)
- Playwright (E2E tests)
- ESLint + Prettier

---

## Project Structure

```
chanakkya-chess-academy/
├─ src/
│  ├─ app/                # Next.js App Router
│  ├─ collections/        # Payload collections
│  ├─ components/         # UI & admin components
│  ├─ hooks/              # Payload hooks
│  ├─ endpoints/          # Custom API endpoints (seed, helpers)
│  ├─ payload-types.ts    # Auto-generated Payload types
│
├─ docs/                  # Markdown documentation
├─ scripts/               # Utility scripts
├─ payload.config.ts      # Payload CMS config
├─ next.config.js         # Next.js config
├─ playwright.config.ts   # E2E testing
├─ vitest.config.mts      # Test config
└─ package.json
```

---

## Installation & Setup

### Prerequisites

- Node.js >= 18
- pnpm installed globally

```bash
npm install -g pnpm
```

### Install Dependencies

```bash
pnpm install
```

### Environment Variables

```bash
cp .env.example .env
```

Required variables:

- `PAYLOAD_SECRET`
- `DATABASE_URL`
- `NEXT_PUBLIC_SERVER_URL`

---

## Running the Project

### Development

```bash
pnpm dev
```

- Runs Next.js dev server
- Payload Admin available at `/admin`

### Production Build

```bash
pnpm build
pnpm start
```

### Run Production Locally

```bash
pnpm dev:prod
```

---

## Payload CMS & Type System

### payload-types.ts

`src/payload-types.ts` is **auto-generated** by Payload and represents the complete CMS schema.

```bash
pnpm payload generate:types
```

**Do not edit this file manually.**

It provides:

- Full collection typings
- Relationship unions
- Block definitions
- Select (projection) helpers
- Auth & job schemas

This file acts as:

- API contract
- Documentation source
- Type safety layer

---

## Collections Overview

| Collection | Purpose |
|----------|--------|
| Pages | Static pages with layout builder |
| Posts | Blog posts with SEO & drafts |
| Media | Images & files |
| Categories | Content taxonomy |
| Users | Auth users & roles |
| Achievements | Student achievements |
| Daily Puzzles | Chess puzzles (FEN) |
| Video Classes | Lessons with premium gating |
| Contact | Contact form submissions |

---

## Block-Based Page Builder

Pages support dynamic layouts using blocks:

- Call To Action (CTA)
- Content (Rich Text columns)
- Media
- Archive (Posts listing)
- Form

Blocks are **fully typed** and rendered safely via `blockType` discriminators.

---

## Forms System

Forms support multiple field types:

- Text / Textarea
- Email / Number
- Checkbox / Select
- Country / State

Form submissions are stored in `form-submissions` and typed via Payload.

---

## Authentication & Roles

- Auth handled by Payload
- User roles: `admin`, `user`
- Premium plans supported via `plan` field

Access rules enforced via Payload access control.

---

## Security Best Practices

- Always pass `req` to Payload local API
- Never use `overrideAccess: true` with a user
- Protect admin-only fields via access functions
- Prevent infinite hooks using `context` flags

---

## Testing Strategy

- **Vitest**: Unit & integration tests
- **Playwright**: Full browser E2E tests

```bash
pnpm test:int
pnpm test:e2e
```

---

## Deployment Notes (Vercel)

- Node version: >= 20
- MongoDB Atlas recommended
- Set all env variables in Vercel dashboard
- Disable seed endpoints in production

---

## Architecture Overview

- Next.js App Router serves frontend & APIs
- Payload CMS runs inside Next.js
- MongoDB as primary datastore
- Admin UI exposed at `/admin`

---

## Documentation Strategy

Current docs are Markdown-based.

Recommended future improvements:

- Auto-generate collection docs from `payload-types.ts`
- Add Docusaurus or MkDocs
- Storybook for UI components

---

## Final Notes

This documentation is:

- Beginner-friendly
- Developer-focused
- Production-ready
- Scalable for teams

Update documentation whenever:

- Collections change
- Fields are added/removed
- Access rules are updated

---

✅ End of Documentation