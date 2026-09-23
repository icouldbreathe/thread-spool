# Thread Spool Copilot instructions

Read `AGENTS.md` before planning or changing code. It is the canonical
repository operating guide.

## Required context

- This is a pre-release React comments-library extraction.
- The source of truth is versioned in `docs/`; authority is `decisions/`,
  `architecture/`, `roadmap/`, then `research/`.
- `pnpm build` passes as of strategic refactor 3. Run `pnpm build` and
  `pnpm test` for relevant changes. There is no CI workflow, so never imply
  that CI ran.

## Boundaries

- Keep `src/core/` independent of React, browser APIs, Supabase, Nano Stores,
  routing, and host aliases.
- Do not add host-specific dependencies to published package source. Use the
  documented `CommentApi`, session key, and host callback seams instead.
- Keep authorization and content sanitization server-authoritative.
- Make intentional breaking public API changes only when the controlling
  documentation permits them.

## Pacing and decision-making

- Clarify ambiguity: when documentation is ambiguous, incomplete, or requires
  architectural or feature trade-offs, pause and ask the user to confirm the
  approach before implementing.
- Phase large tasks: avoid monolithic, long-running sessions. Break large
  refactors into small, reviewable milestones, ask whether to continue or split
  the work, and check in between phases so the user has time to review and steer.

## Required completion evidence

For each change, state:

1. The controlling documentation and roadmap stage.
2. The exact validation command run and result.
3. Any known-baseline failure that prevented complete validation.
4. Documentation updated for API, boundary, command, or roadmap changes.
