# Working on Thread Spool

## Read first

1. **Commands & Setup**: Read [DEVELOPMENT.md](DEVELOPMENT.md) for verified commands (`pnpm build`, `pnpm test`, `pnpm lint`, `pnpm verify`) and local environment setup.
2. **Local Context**: Check if `.agents/context.local.md` exists in the workspace. If present, read it for local working-tree notes or context.
3. **Initiatives & Plans**: If the task relates to an active roadmap or refactor initiative, consult the relevant plan under `docs/plans/`.
4. **Architecture & Decisions**: Read the relevant file under `docs/` before changing public APIs, architecture boundaries, models, or refactor sequencing.
5. **Authority Order**: Resolve documentation conflicts before implementing behavior:
   `docs/decisions/` > `docs/architecture/` > `docs/plans/` > `docs/research/`.
6. **Documentation Standards**: Any changes to documentation files within `docs/` topical directories (`architecture/`, `decisions/`, `plans/`, `research/`) must adhere to the frontmatter schema in [docs/schema.md](docs/schema.md) and maintain valid relative Markdown links.

## Architecture boundaries

- **`src/core/` (Domain layer)**: Framework-neutral TypeScript types, validation, defaults, and contracts. It must not import React, DOM APIs, or network transport logic.
- **`src/react/client/` (Client state layer)**: Owns `ThreadSpoolAdapter` integration, React Query hooks, mutations, and reply batching. It must not import UI components.
- **`src/react/ui/` (Presentation layer)**: Owns components, forms, layout, and styles. It must consume client hooks and contexts rather than interacting with data fetching or transport directly.
- **Host Agnostic**: The library must not couple to specific host runtimes, external auth providers, or fixed API endpoints. All host integrations are mediated through the `ThreadSpoolAdapter` and session props defined in `docs/architecture/`.
- **Authority**: The backend is authoritative for authentication, mutations, rate limiting, and content sanitization. Client-side checks are purely UI affordances, not security boundaries.

## Contribution and governance

- Follow [CONTRIBUTING.md](CONTRIBUTING.md) for contribution workflow, coding standards, and the pull request checklist.
- Operating governance and collaboration rules are defined in [.agents/rules/collaboration.md](.agents/rules/collaboration.md).
- Antigravity execution conventions and sandbox rules are defined in [.agents/rules/antigravity.md](.agents/rules/antigravity.md).
