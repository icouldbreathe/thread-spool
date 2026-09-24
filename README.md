# Thread Spool

Thread Spool is a React library for rendering and managing threaded comment
discussions. It is being extracted from a host application into a reusable,
backend-agnostic package with an explicit host integration boundary.

## Project status

This package is in an active pre-release refactor. Strategic refactors 1–3
are complete: the package now depends only on an injected `CommentApi`,
session, and sign-in seam (see
[docs/architecture/target-library.md](docs/architecture/target-library.md)
and [docs/architecture/integration-contract.md](docs/architecture/integration-contract.md)).
There are no Supabase or Nano Stores imports anywhere in `src/core/` or
`src/react/`; a temporary `src/adapters/fetch/` adapter targets the legacy
`/api/comments` route so existing backend behavior stays measurable until the
v2 read model (refactor 4) lands. `pnpm build` passes.

Before making a change, read [AGENTS.md](AGENTS.md). It contains the
project-specific operating rules for people and coding agents.

## Repository layout

```text
src/core/          Domain types, validation, defaults, and error types
src/adapters/fetch/ Temporary CommentApi adapter for the legacy /api/comments route
src/react/         CommentSection composition root
src/react/client/   Contexts, hooks, query keys, mutations, and reply batching
src/react/ui/       Components, forms, layout utilities, and CSS
docs/              Versioned architecture, decisions, roadmap, and research
.github/           Copilot instructions and future CI workflows
```

`src/react/ui/` consumes `src/react/client/` contexts and hooks; it does not
call `CommentApi`/TanStack Query directly. See
[Target Library Architecture](docs/architecture/target-library.md) for the
full layer contract.

## Commands

| Command | Purpose | Current status |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | Install the locked dependency graph. | Supported |
| `pnpm dev` | Start the local interactive playground dev server. | Supported |
| `pnpm build` | Run TypeScript project builds and produce the Vite library bundle. | Supported |
| `pnpm test` | Run the deterministic Vitest regression suite. | Supported |
| `pnpm test:watch` | Run Vitest in watch mode during test development. | Supported |
| `pnpm exec eslint src` | Lint source files. | Available, but not yet a package script |

There is no CI workflow yet. Do not claim CI verification until a workflow is
added and executed.

## Documentation

The documentation under `docs/` is the repository-local source of truth:

- [Target Library Architecture](docs/architecture/target-library.md) defines
  package boundaries.
- [Integration Contract](docs/architecture/integration-contract.md) defines the
  host-to-library seam.
- [Decision 0001](docs/decisions/0001-comment-model-v2.md) records the approved
  domain-model direction.
- [Strategic Refactor Roadmap](docs/roadmap/refactor-roadmap.md) describes the
  staged extraction.
- [Codebase Baseline](docs/research/codebase-baseline.md) records historical
  observations and known gaps.

When documents conflict, use this order: decisions, architecture, roadmap,
then research. Update the relevant documentation in the same pull request when
a change alters a public API, architecture boundary, command, or roadmap state.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the contribution workflow. Changes
to package boundaries or host integration must preserve the documented
separation between package-owned UI and host-owned backend/authentication code.
