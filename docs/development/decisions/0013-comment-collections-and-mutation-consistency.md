---
title: Comment collections and mutation consistency
type: decision
id: ADR-0013
status: superseded
date: "2026-11-03"
supersedes:
  - ADR-0004
superseded_by:
  - ADR-0024
---

# Decision 0013: Comment collections and mutation consistency

Superseded on 2026-12-09 by
[ADR-0024](0024-comment-collections-mutation-consistency-and-write-results.md).
The original decision and rationale below are preserved as history.

Approved on 2026-11-03. Supersedes
[ADR-0004](0004-pagination-replies-and-mutations.md).

## Context

Thread Spool complements an article rather than occupying a dedicated discussion
page. Root navigation should keep the section bounded, while readers can open
individual conversations. Separate initial reply requests multiply reads;
client batching reduces that overhead but adds scheduling and coordination.
Backends also differ in their pagination and consistency guarantees.

## Decision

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

Create and update return canonical persisted values. Writes succeed when
persistence is confirmed and invalidate the original discussion's collections;
active collections refresh in the background and inactive collections defer
reads. Refresh preserves the loaded reply extent using fresh continuations.
Read failures do not turn persisted writes into failed submissions. The model
uses neither optimistic rows nor automatic write retries. Any future optimistic
model remains React-only unless extended by another decision, and preserves
complete persisted comment fields.

## Consequences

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
means a successfully posted comment may not yet be visible; posting confirmation
is independent of its appearance in the current collection.

## Notes

2026-12-01: added after approval; the decision above is unchanged. A comment
form now completes its submission once the active collections' refresh settles,
so it does not clear or close before the discussion shows the result. The write
still succeeds when persistence is confirmed, and a failed refresh completes the
persisted write rather than failing the submission. The refresh itself remains
background work for the discussion. Posting confirmation still does not depend
on the comment appearing in the current collection.
