# Working on Thread Spool

## Read first

1. Read `README.md` for the package status and verified commands.
2. Read the relevant file under `docs/` before changing public APIs,
   architecture boundaries, models, or refactor sequencing.
3. Resolve documentation conflicts before implementing behavior. Authority is:
   `docs/decisions/` > `docs/architecture/` > `docs/plans/` >
   `docs/research/`.
4. Any changes to documentation must adhere to the frontmatter schema in
   `docs/schema.json` and maintain valid relative Markdown links.

## Current baseline

- The package is pre-release and is being extracted from a host application.
- `pnpm build` passes as of strategic refactor 3 (host integration
  extraction). There are no Supabase or Nano Stores imports left in
  `src/core/` or `src/react/`; a temporary `src/adapters/fetch/` adapter
  targets the legacy `/api/comments` route to keep existing backend behavior
  measurable until refactor 4 (v2 read model).
- `pnpm test` runs the current deterministic Vitest regression suite.
- `pnpm exec eslint src` currently has 19 pre-existing errors and 2 warnings (primarily `@typescript-eslint/no-explicit-any` and React hooks rules); distinguish these from new failures introduced by changes.
- A GitHub Actions documentation validation workflow (`.github/workflows/docs-lint.yml`) verifies documentation frontmatter on push and pull requests touching `docs/` and verifies relative link integrity via Lychee. No code build/test CI workflow is configured yet.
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
  boundary described in `docs/architecture/target-library.md` and
  `docs/architecture/integration-contract.md`.
- The backend is authoritative for authentication, authorization, mutations,
  rate limiting, and rendered-content sanitization.
- Do not use display names as authorization or stable identity values.

## Change rules

- Keep changes scoped to the active refactor phase in
  `docs/plans/package-extraction/phase-04-v2-model.md` and the sequencing in
  `docs/plans/package-extraction/plan.md`.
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

Operating governance, approval gates, and the **Hard stop rule** are defined in
[.agents/rules/collaboration.md](.agents/rules/collaboration.md). Platform execution conventions
and sandbox rules are defined in [.agents/rules/antigravity.md](.agents/rules/antigravity.md).

## Pull request checklist

1. State the relevant decision, architecture rule, or roadmap stage.
2. List commands run and their exact outcome.
3. Identify known-baseline failures separately from new failures.
4. Include documentation updates for externally visible or architectural
   changes.
