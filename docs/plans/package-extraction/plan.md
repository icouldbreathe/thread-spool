---
title: Package Extraction and Release Hardening
type: plan
initiative: package-extraction
status: in-progress
active_phase: null
total_phases: 7
issue: null
---

# Package extraction and release hardening

## Current state

Extraction phases 1–6 are complete: the library has framework-neutral models and
an adapter seam, separate React client/UI layers, session policy, SSR support,
and package-owned styling. UI organization, ESM packaging and workspace/consumer
consolidation are also complete. Current behavior and ownership live in the
[architecture contracts](../../README.md#architecture-contracts) and
[approved decisions](../../decisions/README.md).

Phase 7 has not started; no phase is currently active. Historical execution
records are available in Git history. They do not define remaining work.

## Authority and scope

This roadmap governs the remaining example and first-release work. It does not
change approved models, adapter/session behavior, styling or delivery contracts:

- [Comment model and behavior](../../architecture/comment-model.md)
- [Integration contract](../../architecture/integration-contract.md)
- [Library architecture](../../architecture/target-library.md)
- [Development and verification commands](../../../DEVELOPMENT.md)

Keep one published React package. The planned `examples/astro-supabase/` host
integration consumes built public exports; it must not introduce host-specific
code into the library or another published package.

## Phase 7: Example and release hardening

- Build a real Astro/Supabase example adapter and reference backend using the
  current public adapter, viewer policy, identity, content and pagination
  contracts. Keep authentication, authorization, sanitization and route details
  host/backend-owned.
- Document the host integration and exercise the actual backend beyond the
  existing mock consumer. Preserve the core/client/UI dependency rules.
- Add the remaining accessibility and integration checks for release. Include
  keyboard/focus behavior, multiple discussions, guest/authenticated actions,
  error recovery and SSR. Investigate expiry scheduling with unusually long
  owner edit windows.
- Align manifest license metadata with the shipped LICENSE, and prepare
  versioning/changelog and release material. The existing packed-license file
  does not itself supply the manifest's missing `license` field.
- Run the current package, consumer and browser gates from DEVELOPMENT.md.
  Acceptance requires a working real host example, preserved public contracts,
  and release metadata ready for publication.

## Related approved work

[ADR-0006](../../decisions/0006-prefetch-and-initial-state.md) approves a
framework-neutral prefetch/initial-state interface and internal cache ownership.
Implementation remains pending and needs a scoped implementation plan. It is
separate from this seven-phase extraction roadmap, not an implicit eighth phase
or a completed feature. If that interface changes before the example lands,
coordinate the example and public docs with the implemented contract.

Do not infer commitments to a Svelte client, nested replies, optimistic rows,
realtime subscriptions, plugin registries or separate packages from historical
exploration. Such work needs a demonstrated requirement and its own design.
