# Contributing to Thread Spool

## Before you start

Read [AGENTS.md](AGENTS.md) and the relevant document under `docs/`. Thread
Spool is pre-release and is undergoing a staged extraction from a host
application, so source changes must preserve the approved package boundary.

## Workflow

1. Choose a change that fits the current scope in
   [docs/plans/package-extraction/plan.md](docs/plans/package-extraction/plan.md).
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
| `pnpm exec eslint src` | Lint source files (19 pre-existing errors, 2 warnings). |

## Known baseline

`pnpm build` and `pnpm test` pass as of refactor phase 3. `pnpm exec eslint src`
has 19 pre-existing errors and 2 warnings. No CI workflow exists yet; do not
claim CI success until a workflow is added.

## Documentation rule

Use the following authority order when documents disagree:

1. `docs/decisions/`
2. `docs/architecture/`
3. `docs/plans/`
4. `docs/research/`

Research records evidence; it cannot override approved decisions or normative
architecture. If a conflict blocks work, resolve and document it before
implementation.
