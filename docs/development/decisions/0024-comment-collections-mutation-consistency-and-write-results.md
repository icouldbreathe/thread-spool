---
title: Comment collections, mutation consistency and write results
type: decision
id: ADR-0024
status: superseded
date: "2026-12-09"
supersedes:
  - ADR-0013
superseded_by:
  - ADR-0026
---

# Decision 0024: Comment collections, mutation consistency and write results

Superseded on 2026-12-12 by
[ADR-0026](0026-comment-write-results-and-new-comment-placement.md).
The original decision and rationale below are preserved as history.

## Status and scope

Approved on 2026-12-09. Carries forward
[ADR-0013](0013-comment-collections-and-mutation-consistency.md) and changes what
a write returns.

## Context

Thread Spool complements an article rather than occupying a dedicated discussion
page. Root navigation should keep the section bounded, while readers can open
individual conversations. Separate initial reply requests multiply reads;
client batching reduces that overhead but adds scheduling and coordination.
Backends also differ in their pagination and consistency guarantees.

ADR-0013 had create and update return canonical persisted values. The discussion
shows saved comments from its refreshed collections and takes only the new
comment's identity from a create. A backend nevertheless had to build a complete
comment view after each write, with its author and reply count. Where that took a
second read which failed, a saved comment was reported as not posted, and posting
it again duplicated it.

## Decision

### Collections

The adapter exposes bounded root pages with small direct-reply previews, and
separate reads for a parent's direct replies. Roots use numbered positions,
with numbered navigation when a root count is available and Previous/Next
otherwise. Roots default to newest first and also support oldest first;
replies follow oldest-first conversation order. Further reply reads follow
reader interaction, removing the need for client first-reply batching.

Reply pagination uses opaque adapter-owned continuations. An unread collection
is distinct from a fetched collection, whose continuation determines completion.
Native pagination, transport composition and concurrent-change guarantees belong
to the adapter. This accommodates different backends without requiring native
cursors or snapshots; the library cannot promise stronger consistency than its
backend provides.

### Comments and cache

Comments form a nested tree independently of layout. Persisted comments remain
complete canonical values, separate from loading state and deleted-parent
markers. Deletion remains backend-authoritative. Structural depth and visual
indentation are separate configuration choices, allowing nested conversations
within narrow layouts.

TanStack Query owns the React client's server-data cache. Root pages and each
parent's replies are separate collections; viewer policy remains session-scoped.
An expanded reply collection starts independently from the beginning and replaces
its preview. Repeated preview data is an accepted cost of avoiding cache seeding
and synchronization. Fetched coverage is shared; reveal intent and forms remain
local to each section.

### Writes

Create returns the new comment's ID. Update and delete return nothing. The
discussion reads the saved comment from its collections, so an adapter need not
build a comment view after a write.

A new comment keeps the parent its draft names. A backend that cannot accept that
parent rejects the write instead of placing the comment elsewhere.

Writes succeed when persistence is confirmed and invalidate the original
discussion's collections; active collections refresh in the background and
inactive collections defer reads. Refresh preserves the loaded reply extent using
fresh continuations. A comment form completes its submission once the active
collections' refresh settles, so it does not clear or close before the
discussion shows the result. A failed refresh completes the persisted write
rather than failing the submission. Posting confirmation does not depend on the
comment appearing in the current collection.

The model uses neither optimistic rows nor automatic write retries. Any future
optimistic model remains React-only unless extended by another decision, and
preserves complete persisted comment fields.

## Alternatives and consequences

Bounded previews replace a client scheduler, although an adapter may still make
several backend calls per logical read. Full-tree loading would avoid later
reads but make initial cost depend on discussion size. Replacing root pages
avoids the growing section produced by accumulating results; translating numbered
positions may cost traversal on a cursor-only backend.

Collection caching accepts duplicate snapshots in exchange for avoiding a
normalized entity store and its reconciliation rules. Discussion-wide
invalidation avoids tracking ancestry dependencies, but refreshing a heavily
expanded discussion can require many reads. Preserving that reading progress
costs more than resetting replies to their first slice. Background refresh also
means a successfully posted comment may not yet be visible.

Returning complete views from writes would give an optimistic model or a host
callback the saved comment at once, at the cost above. An optional view beside
the ID would be a field the library does not read; it can be added when something
reads it without breaking an adapter. Returning the parent's ID as well would
repeat what the draft already says.

Without a returned view, the saved comment reaches the reader only through a
collection read. A write whose response is lost can still be repeated by the
reader and stored twice.

## Evidence and related decisions

- [Integration reference](../reference/integration.md#thread-spool-adapter) and
  [comment model](../reference/comment-model.md)
- [Adapter contract](../../../packages/thread-spool/src/core/adapter.ts)
- Superseded:
  [ADR-0013](0013-comment-collections-and-mutation-consistency.md)
- [Original pagination, mutation and batching rationale](0001-comment-model-v2.md#pagination)
