---
title: Numbered pagination, first-reply batching and mutation refresh
type: decision
id: ADR-0004
status: superseded
date: "2026-10-24"
supersedes:
  - ADR-0001
superseded_by:
  - ADR-0013
---

# Decision 0004: Numbered pagination, first-reply batching and mutation refresh

## Status and scope

Superseded on 2026-11-03 by
[ADR-0013](0013-comment-collections-and-mutation-consistency.md).
The original decision and rationale below are preserved as history.

Approved on 2026-10-24. This
replaces [ADR-0001](0001-comment-model-v2.md)'s read shape, reply batching and
mutation consistency decisions without changing them.
[ADR-0002](0002-comment-domain-and-content.md) and
[ADR-0003](0003-viewer-policy-and-authority.md) replace its other areas. The
full behavior is specified in the living
[model contract](../reference/comment-model.md#bounded-collections-and-navigation).

## Context

The interface supports arbitrary numbered root-page navigation and incremental
reply loading. Several root threads can request their first reply page together.
Model migration needs canonical persisted values without temporary list rows.

## Decision

- Root and reply reads return `CommentPage`: readonly `CommentView` entries,
  a one-based `page` and `totalPages`. Each page belongs to its ordered query,
  including parent and sort. Pagination belongs to the read contract rather
  than the persisted comment entity.
- Retain numbered pagination because arbitrary page navigation is part of the
  numbered-navigation interface. Introduce a distinct cursor endpoint only when measured
  scale/performance needs justify a corresponding interaction change.
- Batch simultaneous first-reply-page requests in the client layer to avoid
  N+1 reads. The adapter bulk operation returns a page for every requested
  parent, including empty pages, within its maximum supported batch size.
  Later reply pages use the ordinary single-parent read.
- Caches contain canonical `CommentView` data, not legacy DTOs or incomplete
  persisted rows. Create/update return server values; mutations invalidate and
  refetch affected root/reply query families rather than inserting optimistic
  list rows or introducing client-id correlation.
- An eventual optimistic-row design remains React-only under the inherited
  v2 decision and must not make persisted `Comment` fields optional. Extending
  that design to other frameworks would require an explicit subsequent decision.

## Alternatives and consequences

Cursor-only navigation could support different scale requirements but does not
preserve arbitrary page selection. Separate initial reply requests are simpler
but multiply reads. Optimistic rows can improve perceived latency but require
correlation, rollback and list reconciliation; those are deliberately deferred.

Refetching favors consistent server state over immediate list insertion and
incurs additional reads. Batch scheduling stays a client implementation detail;
transport routes such as legacy `parent_ids` stay inside adapters.

## Evidence

- [Original pagination, mutation and batching rationale](0001-comment-model-v2.md#pagination)
- [Read and mutation integration contract](../reference/integration.md#thread-spool-adapter)
- [Query implementation](https://github.com/icouldbreathe/thread-spool/blob/b114de05473f4c5824239a5af3ad9e16b061c461/packages/thread-spool/src/react/client/hooks/useCommentsQuery.ts)
- [Reply batcher](https://github.com/icouldbreathe/thread-spool/blob/b114de05473f4c5824239a5af3ad9e16b061c461/packages/thread-spool/src/react/client/context/ReplyBatcherContext.tsx)
