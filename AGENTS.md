# Working on Thread Spool

## Read first

1. Read `README.md` for the package status and verified commands.
2. Read the relevant file under `docs/` before changing public APIs,
   architecture boundaries, models, or refactor sequencing.
3. Resolve documentation conflicts before implementing behavior. Authority is:
   `docs/decisions/` > `docs/architecture/` > `docs/roadmap/` >
   `docs/research/`.

## Current baseline

- The package is pre-release and is being extracted from a host application.
- `pnpm build` passes as of strategic refactor 3 (host integration
  extraction). There are no Supabase or Nano Stores imports left in
  `src/core/` or `src/react/`; a temporary `src/adapters/fetch/` adapter
  targets the legacy `/api/comments` route to keep existing backend behavior
  measurable until refactor 4 (v2 read model).
- `pnpm test` runs the current deterministic Vitest regression suite.
- No CI workflow or enforced required check exists in this repository.
- Do not claim build, lint, test, or CI success unless you executed the exact
  command and report its result.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm exec eslint src
```

Run the smallest relevant command after a change. If a future known baseline
blocks validation, distinguish pre-existing failures from failures introduced
by the change.

## Architecture boundaries

- `src/core/` owns framework-neutral types, validation, defaults, and errors.
  It must not depend on React, DOM APIs, Supabase, Nano Stores, routes, or
  host aliases.
- `src/react/` owns React rendering and current client behavior.
  `src/react/client/` owns contexts, hooks, query keys, mutations, and
  first-page reply batching. `src/react/ui/` owns components, forms, layout
  utilities, and CSS, and must consume `src/react/client/` contexts and hooks
  rather than calling TanStack Query or transport helpers directly.
- The published package must not retain direct dependencies on host-specific
  Supabase clients, Nano Stores, `/api/comments`, or application configuration.
  Those belong behind a host-provided `CommentApi` and session integration
  boundary described in `docs/architecture.md`.
- The backend is authoritative for authentication, authorization, mutations,
  rate limiting, and rendered-content sanitization.
- Do not use display names as authorization or stable identity values.

## Change rules

- Keep changes scoped to the active refactor stage in
  `docs/roadmap/active-refactor.md` and the sequencing in
  `docs/roadmap/refactor-roadmap.md`.
- Update `README.md`, `docs/`, and this file when a command, architecture
  boundary, public API, or known-baseline status changes.
- Do not add credentials, tokens, environment files, production data, or
  generated dependency directories.
- Do not introduce a compatibility shim for an unapproved public API. This
  package is pre-release; make intentional breaking changes only when the
  controlling decision or roadmap permits them.
- Preserve local formatting and TypeScript type safety. Avoid `any` and
  unchecked casts at public or transport boundaries.

## Collaboration and pacing

- **Clarify ambiguity**: When documentation leaves choices open, or when
  trade-offs, scope changes, or breaking shifts arise, pause and ask the user
  to confirm before proceeding. Do not assume or silently make significant
  design decisions.
- **Phase large tasks**: Avoid monolithic, long-running sessions. When a task
  or refactor stage is large, propose a breakdown into discrete, reviewable
  milestones. Ask the user whether to continue or split the work, and check in
  between phases so the user has time to review and steer.

## Pull request checklist

1. State the relevant decision, architecture rule, or roadmap stage.
2. List commands run and their exact outcome.
3. Identify known-baseline failures separately from new failures.
4. Include documentation updates for externally visible or architectural
   changes.
