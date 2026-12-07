# AGENTS.md

This is a Next.js app for a water-sort puzzle game and related tooling.

- Package manager: pnpm
- Build: `pnpm build`
- Typecheck: `pnpm typecheck`
- Tests: `pnpm test:unit`
- Lint: `pnpm lint`

For conventions and implementation details:

- [Frontend conventions](docs/AGENTS/FRONTEND.md)
- [TypeScript conventions](docs/AGENTS/TYPESCRIPT.md)
- [Architecture & state](docs/AGENTS/ARCHITECTURE.md)
- [Legacy Cursor rules (condensed)](docs/AGENTS/CURSOR_RULES.md)
- [ESLint policy and context contracts](docs/AGENTS/ESLINT.md)

## Pull request authoring

Before planning, creating, updating, or declaring a pull request ready for review,
read and follow `.github/pull_request_template.md` in full, including its HTML
comments. It is the canonical PR-description protocol, not merely a UI scaffold.
This applies to PRs created using any CLI, API, connector, or graphical interface.

Use change-specific nested implementation, verification, documentation, rollout
and rollback checklists; commit and embed meaningful SVG diagrams or visual
before/after evidence where applicable; and mark completion only when verified
against actual evidence. Keep the description synchronized with the current head
revision and disclose pending checks, scope, limitations, and trade-offs.
Do not add routine CI work solely to satisfy the template. Do not replace existing
repository-specific instructions or quality gates with this protocol.
