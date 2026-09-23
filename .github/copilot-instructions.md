# Thread Spool Copilot instructions

Read `AGENTS.md` before planning or changing code. It is the canonical
repository operating guide.

## Required context

- This is a pre-release React comments-library extraction.
- The source of truth is versioned in `docs/`; authority is `decisions/`,
  `architecture/`, `roadmap/`, then `research/`.
- The current production build is intentionally **not green**. Run `pnpm build`
  for relevant changes, but report its existing failures separately.
- Run `pnpm test` for relevant behavior changes. There is no CI workflow, so
  never imply that CI ran.

## Boundaries

- Keep `src/core/` independent of React, browser APIs, Supabase, Nano Stores,
  routing, and host aliases.
- Do not add host-specific dependencies to published package source. Use the
  documented `CommentApi`, session key, and host callback seams instead.
- Keep authorization and content sanitization server-authoritative.
- Make intentional breaking public API changes only when the controlling
  documentation permits them.

## Required completion evidence

For each change, state:

1. The controlling documentation and roadmap stage.
2. The exact validation command run and result.
3. Any known-baseline failure that prevented complete validation.
4. Documentation updated for API, boundary, command, or roadmap changes.
