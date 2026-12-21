---
title: Comment collections, write results and new-comment placement
type: decision
id: ADR-0026
status: approved
date: "2026-12-12"
supersedes:
  - ADR-0024
superseded_by: null
---

# Decision 0026: Comment collections, write results and new-comment placement

## Status and scope

Approved on 2026-12-12. Carries forward
[ADR-0024](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0024-comment-collections-mutation-consistency-and-write-results.md)
and changes three things: what a create or update returns, where a newly posted
comment appears, and which root sorts an adapter must support.

## Context

Thread Spool complements an article rather than occupying a dedicated discussion
page. Root navigation should keep the section bounded, while readers can open
individual conversations. Separate initial reply requests multiply reads;
client batching reduces that overhead but adds scheduling and coordination.
Backends also differ in their pagination and consistency guarantees.

ADR-0013 had create and update return canonical persisted values. A backend
nevertheless had to build a complete comment view after each write, with its
author and reply count. Where that took a second read which failed, a saved
comment was reported as not posted, and posting it again duplicated it.
ADR-0024 therefore returned only the new comment's ID and let the discussion read
the saved comment from its refreshed collections.

That left a gap. A refresh shows a new comment only where it lies inside what the
reader is shown. A reader sees a few replies of the many a parent may hold, because
the interface keeps surplus replies in the cache and reveals them on request, so
a long thread does not overload the discussion. A new reply can therefore be
saved, refetched and still hidden. This happens for a reply to a comment with more
replies than are shown, and for a first reply to a reply, whose parent has nothing
loaded to reveal. The reader is told nothing: confirmation does not depend on
visibility, so the reply is not announced either
([issue 76](https://github.com/icouldbreathe/thread-spool/issues/76)).

Comment systems the decision drew on return the created comment from a create:
YouTube, Mastodon, Disqus, Remark42, Isso, GitHub and Slack. The libraries that
update a list after a write, such as Relay and TanStack Query, insert that
returned item and leave its position to the developer. None of the sources found
described a case where the item falls outside the loaded part of a long list.

## Decision

### Collections

The adapter exposes bounded root pages with small direct-reply previews, and
separate reads for a parent's direct replies. Roots use numbered positions,
with numbered navigation when a root count is available and Previous/Next
otherwise. Further reply reads follow reader interaction, removing the need for
client first-reply batching.

Every adapter supports two root sorts, `newest` and `oldest`. `newest` is latest
first, `oldest` is its exact reverse, ties included, and ties are deterministic.
The library defines no other order and never sorts comments itself: the backend
alone decides order, and the library only passes the sort's name. A host may add
further sorts, which its adapter implements or rejects. The sort list must
contain `newest`, which is selected to begin with. Replies follow oldest-first
conversation order.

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
and synchronization. Fetched coverage is shared; reveal intent, forms and
just-posted replies remain local to each section.

### Writes

Create and update resolve with an object holding the saved `Comment`, required.
Delete resolves with nothing. No reply count is returned: a new comment has no
replies, and an edited one keeps the count the interface already holds.

The adapter builds the comment from the write's own response, such as an insert
or update that returns the row, never from a second read that can fail on its
own. A backend that cannot return the stored row assembles the comment from the
draft, the new ID, its own time and the signed-in user. A comment that cannot be
built is an adapter error. A write whose confirmation is lost can still be
repeated by the reader and stored twice.

A new comment keeps the parent its draft names. A backend that cannot accept that
parent rejects the write instead of placing the comment elsewhere.

Writes succeed when persistence is confirmed and invalidate the original
discussion's collections; active collections refresh in the background and
inactive collections defer reads. Refresh preserves the loaded reply extent using
fresh continuations. A comment form completes its submission once the active
collections' refresh settles, so it does not clear or close before the
discussion shows the result. A failed refresh completes the persisted write
rather than failing the submission.

The returned comment is a stand-in and never a source of truth. A refetch or a
reveal that supplies the comment always replaces it.

### Placing a new comment

A new root comment selects page one and the `newest` sort, whichever sort and page
the reader was on, and the refreshed collection supplies the comment where it
belongs. The sort control shows Newest. Roots are not pinned.

A new reply is shown at once with its parent's replies. The discussion keeps the
returned comment for that parent and shows it after the parent's visible replies
and after their "Load more replies" button, until the visible replies include its
ID. The button then stands for the replies between. The button does not appear
when the only reply not shown is the new one, and the reply count includes it. The
reply is highlighted and announced when its card renders, as any new comment is.
An update replaces the kept comment with the one it returns, and a delete removes
it. It lasts as long as the mounted discussion, and a reload shows only what the
backend returns.

This is not an optimistic row. A reply is kept only after persistence is
confirmed, and the model has neither rows shown before confirmation nor automatic
write retries. Any future optimistic model remains React-only unless extended by
another decision, and preserves complete persisted comment fields.

### Held comments

Nothing here models a comment held for approval. A held comment is returned but
absent from every collection: a held root appears nowhere, and a held reply shows
until reload. Support would add a flag to the write result and show the root
pinned at the top of page one under `newest`; nothing in this decision blocks
that, and it waits until a backend needs it.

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
means a successfully posted reply may not yet be in the replies shown.

Keeping the ID-only result and revealing the new reply from the reveal count
would need no contract change, but works only up to one fetch of replies, loads
the parent's replies first where none are loaded, and treats each state of the
list differently. Showing every loaded reply removes the count, but the count is
what lets a backend return many replies while the reader sees few. A gap row in
place of the button would add a row type and break the thread line, and the button
already says more replies exist. An optional returned comment would give ID-only
backends today's behavior but leave two behaviors to document and test, and
backends without the comment would lack the fix. Returning a `CommentView` would
ask every update for a reply count the write does not produce.

Newest-first replies would show the new reply in most cases, but a dialogue read
newest first runs backwards and a first reply to a reply would still start with
nothing loaded. Replies stay oldest-first. A pinned root for every sort would
need no knowledge of what a sort name means, but a refetch of page one under
`newest` already supplies the root without local state. Jumping to `newest`
discards the reader's chosen sort and page on every new root, the cost accepted
for showing the comment where it belongs. A function shared between backend and
library would let the library place a comment among loaded ones but cannot see
unloaded ones, and a second copy of the order disagrees with the backend over ties
and rounding. The order is specified instead.

Every adapter changes: create and update return the comment, and the backend
supplies it from its write. Kept comments are local copies that can go stale, so
edit and delete maintain them, and a held comment shows only for a session.
Requiring `newest` and `oldest` costs an adapter two orders it may not otherwise
offer. A host may hide `oldest` from the reader but not `newest`.

## Evidence and related decisions

- [Integration reference](../reference/integration.md#thread-spool-adapter) and
  [comment model](../reference/comment-model.md)
- [Adapter contract](../../../packages/thread-spool/src/core/adapter.ts)
- [Issue 76](https://github.com/icouldbreathe/thread-spool/issues/76): a new
  comment outside the loaded results
- Superseded:
  [ADR-0024](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0024-comment-collections-mutation-consistency-and-write-results.md)
- [ADR-0013](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0013-comment-collections-and-mutation-consistency.md): the
  second-read failure that led to returning only an ID
- [Original pagination, mutation and batching rationale](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0001-comment-model-v2.md#pagination)
