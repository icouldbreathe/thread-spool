---
title: Best-effort display and adapter validation during development
type: decision
id: ADR-0029
status: approved
date: "2026-12-15"
---

# Decision 0029: Best-effort display and adapter validation during development

## Status and scope

Approved on 2026-12-15. Covers what the discussion does with adapter data it was
not given in the contract's shape, and what `validateThreadSpoolAdapter` is for.
Write results keep the rules of
[ADR-0026](0026-comment-write-results-and-new-comment-placement.md): a persisted
write is never reported as failed.

## Context

The default entry promises not to load Zod, but the discussion checked the comment
a create or update returned against the comment schema, which brought Zod into
that entry. Copying the schema by hand would remove Zod but leave two descriptions
of a comment to keep in step.

The check guarded one case. A comment the card cannot draw broke the whole
discussion through its single render-error boundary, and retrying could not help
while the same data remained. Reads were never checked by default either: only an
adapter wrapped with `validateThreadSpoolAdapter` had its reads validated, and the
wrapper let writes through unchecked.

## Decision

By default the discussion takes adapter results as typed and shows what it can.
It does not check them at runtime.

- A create or update result without a `comment` does not fail the write; the
  discussion shows the comment once its collections refetch.
- Each thread node has its own render-error boundary. A node that cannot be drawn
  becomes a box in its row, its error is logged, and the rest of the discussion
  keeps working. New data for the node draws it again.

`validateThreadSpoolAdapter` is the tool for building and testing an adapter. It
reports what is malformed, loudly.

- A malformed read rejects with an `Error` whose `cause` is the schema error.
- A malformed create or update result is logged with `console.error` and passed
  on unchanged, since the write is already saved.
- Hosts wrap in development, so production bundles leave out the wrapper and Zod.

## Alternatives and consequences

A hand-written check that mirrors the comment schema keeps the default entry free
of Zod, but has to be kept in step with the schema by tests. A smaller check of
only what the card reads drifts less, yet still guards only the write path.

Failing loudly in production, by letting a bad comment reach the discussion's
boundary, breaks the discussion for a reader right after a saved post, and the
developer sees no more than a console error.

Running the checks automatically in development, through a `development` export
condition or a `process.env.NODE_ENV` branch, would not depend on the host
wrapping the adapter. Either adds a second build or a runtime branch, so it is
left for later.

An unwrapped adapter's malformed data that does not throw, such as an unparseable
time, shows oddly instead of failing. A node with no data at all breaks its
parent's list, which the next boundary up catches. The wrapper reports both.

## Evidence and related decisions

- [Write results](../reference/integration.md#thread-spool-adapter) and [runtime validation](../reference/integration.md#runtime-response-validation)
- [Error recovery](../reference/rendering.md#error-recovery)
- [Package dependencies](../reference/package-delivery.md#dependencies)
- [ADR-0024](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0024-comment-collections-mutation-consistency-and-write-results.md)
  and [ADR-0026](0026-comment-write-results-and-new-comment-placement.md): write
  results and persisted writes
