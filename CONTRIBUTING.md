# Contributing

Thanks for wanting to contribute. Please follow these guidelines.

1. Fork the repo and create a branch per-issue.
2. Run `pnpm install` and ensure tests pass locally before opening a PR.
3. Keep PRs focused and include a short description and testing steps.
4. Use `pnpm lint` and `pnpm test` before pushing.

Code style
- TypeScript project conventions. Run `pnpm lint:fix` and `pnpm format` if available.

Security
- Do not commit secrets. Use environment variables and the `.env.example` template.
