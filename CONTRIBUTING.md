# Contributing to Thread Spool

## Before you start

Read [AGENTS.md](AGENTS.md) and the relevant document under `docs/`. Thread
Spool is pre-release and is undergoing a staged extraction from a host
application, so source changes must preserve the approved package boundary.

## Workflow

1. Choose a change that fits the current scope in
   [docs/roadmap/refactor-roadmap.md](docs/roadmap/refactor-roadmap.md).
2. Read the controlling decision or architecture document before changing
   public types, integration seams, or package layering.
3. Make the smallest coherent change.
4. Run the relevant command from the table below.
5. Update docs in the same change when behavior, commands, or architecture
   changes.

| Command | Use |
| --- | --- |
| `pnpm install --frozen-lockfile` | Install exact locked dependencies. |
| `pnpm build` | Type-check and produce the library bundle. |
| `pnpm test` | Run the deterministic Vitest regression suite. |
| `pnpm exec eslint src` | Lint source files. |

## Known limitation

`pnpm build` currently fails because the partially extracted library retains
imports of host-only modules and has unresolved TypeScript errors. The Vitest
suite is available through `pnpm test`, but no CI workflow exists. Report these
conditions accurately; do not paper over them with generated stubs or exclude
production source from validation without an approved architecture decision.

## Documentation rule

Use the following authority order when documents disagree:

1. `docs/decisions/`
2. `docs/architecture/`
3. `docs/roadmap/`
4. `docs/research/`

Research records evidence; it cannot override approved decisions or normative
architecture. If a conflict blocks work, resolve and document it before
implementation.
