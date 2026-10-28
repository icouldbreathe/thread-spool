---
title: Optional discussion-scoped browser draft persistence
type: decision
id: ADR-0010
status: superseded
date: "2026-10-24"
supersedes: null
superseded_by:
  - ADR-0012
---

# Decision 0010: Optional discussion-scoped browser draft persistence

## Status and scope

Approved on 2026-10-24; superseded in full by
[ADR-0012](0012-in-memory-comment-input.md). This concerns saving unfinished form input, not the
submission draft domain types
defined by [ADR-0002](0002-comment-domain-and-content.md).

## Context

A single global draft key restores unrelated input across discussions. Losing
unfinished input when a tab closes, a browser crashes or the viewer signs in
undermines the usefulness of persistence. Browser storage may also be unavailable
or throw errors, and must not prevent SSR or ordinary form use.

## Decision

Persist supported unfinished form input in `localStorage`, scoped by discussion.
Enable persistence by default and expose the host opt-out `draftsEnabled`.
Centralize reads/writes/removal and storage guards in an internal client helper;
expose no public storage adapter or general browser-services facade.

Touch storage only through browser-safe effects/handlers, never module evaluation
or server rendering. Disabled, absent, blocked, quota-failing or corrupt storage
must degrade to ordinary in-memory form use. Clear the saved draft after a
successful submission. Discussion scoping does not provide user isolation:
persisted input can survive sign-in and remains in that browser until cleared.
Hosts needing different retention behavior can disable persistence.

## Alternatives and consequences

`sessionStorage` loses input when the tab closes. Pure in-memory state loses it
on navigation or reload. A public storage adapter would support more retention
strategies but add an interface without a demonstrated consumer requirement.

Local storage survives accidental closure and sign-in with minimal setup. Stale
input may remain and browser storage is best-effort, not guaranteed durable
storage. Revisit the public seam when a real host needs a different mechanism.

## Evidence

- [Original alternatives and rationale](https://github.com/icouldbreathe/thread-spool/blob/cd68e8f831b8e4cbaeac8157f07d55dd8dd0731f/docs/plans/package-extraction/phase-05-ssr-browser-service-hardening.md#implementation-decisions)
- [Configuration reference](../reference/integration.md#configuration)
- [Internal storage helper](https://github.com/icouldbreathe/thread-spool/blob/f2c091800a1ed3ddffbc19950d74d16f085d4775/packages/thread-spool/src/react/client/drafts.ts)
