---
title: Session-scoped viewer policy and backend authority
type: decision
id: ADR-0003
status: approved
date: "2026-10-24"
supersedes:
  - ADR-0001
superseded_by: null
---

# Decision 0003: Session-scoped viewer policy and backend authority

## Status and scope

Approved on 2026-10-24 as a retrospective record of existing behavior. This
replaces [ADR-0001](0001-comment-model-v2.md)'s policy and authorization
decisions without changing them. [ADR-0002](0002-comment-domain-and-content.md)
and [ADR-0004](0004-pagination-replies-and-mutations.md) replace its other areas.
The full policy contract is in the living
[model specification](../architecture/comment-model.md#viewer-policy-and-affordances).

## Context

Embedding viewer permissions on each comment makes otherwise public comment
data session-dependent. Authentication changes would require replacing comment
pages, and permission flags can become stale while a page stays open.

## Decision

Fetch `ViewerCommentPolicy` once per session, separately from comments. It
contains nullable authenticated identity, global moderation capability and the
edit window in seconds. Authentication/session changes refresh policy without
refetching viewer-independent comments. Other policy changes follow the host's
session-policy refresh strategy.

Compute edit/delete affordances from policy, stable public author identity and
creation time. Moderators may edit/delete; authenticated owners may do so
within the edit window. Missing/loading policy produces no affordances. The UI
must refresh at the next relevant expiry so controls disappear without an
unrelated render. Display handles use the public identity id, so adapters should
supply a human-readable id under the current contract.

These computations only control visible UI. The backend revalidates identity,
ownership, moderation, edit windows, thread state, anonymous submissions and
rate limits for each mutation. Reply is not gated by the edit/delete affordance
calculation; the mutation endpoint rejects unavailable or locked discussions.

Host identity providers, tokens and authentication flows stay outside the
library. Backend content-sanitization authority is recorded with
[content representation](0002-comment-domain-and-content.md).

## Alternatives and consequences

Per-comment permission flags simplify rendering but make cached data specific
to a viewer and still need expiry handling. Client-authoritative permissions
cannot enforce backend rules. Separate policy preserves public cache reuse and
reduces authentication refresh work, at the cost of policy loading, expiry
scheduling and handling authoritative server rejections after optimistic UI hints.

## Evidence

- [Original policy decision](0001-comment-model-v2.md#viewer-policy-and-affordances)
- [Policy calculation](../../packages/thread-spool/src/core/policy.ts)
- [Affordance expiry handling](../../packages/thread-spool/src/react/client/hooks/useCommentAffordances.ts)
- [Session integration](../architecture/integration-contract.md#provider-and-section-props)
