# Working on Thread Spool

## Read first

1. **Commands & Setup**: Read [DEVELOPMENT.md](DEVELOPMENT.md) for verified commands (`pnpm build`, `pnpm test`, `pnpm check`, `pnpm check:package`) and local environment setup.
2. **Initiatives & Plans**: If the task relates to an active roadmap or refactor initiative, consult the relevant plan under `docs/plans/`.
3. **Architecture & Decisions**: Read the relevant file under `docs/` before changing public APIs, architecture boundaries, models, or refactor sequencing.
4. **Authority Order**: Resolve documentation conflicts before implementing behavior:
   `docs/decisions/` > `docs/architecture/` > `docs/plans/` > `docs/research/`.
   A contradiction between an approved `docs/decisions/` record and shipped
   behavior is a red alert: stop and escalate to the maintainer. Never resolve
   it on your own initiative — corrections to approved decision records are
   made or authorized by the maintainer only.
5. **Documentation Standards**: Any changes to documentation files within `docs/` topical directories (`architecture/`, `decisions/`, `plans/`, `research/`) must adhere to the frontmatter schema in [docs/schema.md](docs/schema.md) and maintain valid relative Markdown links.

All `src/` paths below are relative to `packages/thread-spool/`. The private
`apps/consumer/` app consumes built public exports and owns integration checks.

## Architecture boundaries

- **`src/core/` (Domain layer)**: Framework-neutral TypeScript types, validation, defaults, and contracts. It must not import React, DOM APIs, or network transport logic.
- **`src/react/client/` (Client state layer)**: Owns `ThreadSpoolAdapter` integration, React Query hooks, mutations, and reply batching. It must not import UI components.
- **`src/react/ui/` (Presentation layer)**: Owns components, forms, layout, and styles. It must consume client hooks and contexts rather than interacting with data fetching or transport directly.
- **Host Agnostic**: The library must not couple to specific host runtimes, external auth providers, or fixed API endpoints. All host integrations are mediated through the `ThreadSpoolAdapter` and session props defined in `docs/architecture/`.
- **Authority**: The backend is authoritative for authentication, mutations, rate limiting, and content sanitization. Client-side checks are purely UI affordances, not security boundaries.

## Contribution and governance

- Follow [CONTRIBUTING.md](CONTRIBUTING.md) for contribution workflow, coding standards, and the pull request checklist.
