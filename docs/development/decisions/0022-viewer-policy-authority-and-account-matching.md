---
title: Session-scoped viewer policy, backend authority and account matching
type: decision
id: ADR-0022
status: superseded
date: "2026-12-07"
supersedes:
  - ADR-0003
superseded_by:
  - ADR-0027
---

# Decision 0022: Session-scoped viewer policy, backend authority and account matching

Superseded on 2026-12-12 by
[ADR-0027](0027-session-user-and-backend-viewer-permissions.md).
The original decision and rationale below are preserved as history.

## Status and scope

Approved on 2026-12-07. Carries forward
[ADR-0003](0003-viewer-policy-and-authority.md) and changes how the policy names
the viewer. The author model and what comment headers can show are decided in
[ADR-0021](0021-comment-domain-content-and-author-accounts.md).

## Context

Embedding viewer permissions on each comment makes otherwise public comment
data session-dependent. Authentication changes would require replacing comment
pages, and permission flags can become stale while a page stays open.

ADR-0003 matched the viewer to an author by a `(provider, id)` pair and expected a
readable id for display. ADR-0021 identifies an account by one `id` and takes
display values from elsewhere.

## Decision

Fetch `ViewerCommentPolicy` separately from comments and cache it by session
key with configurable freshness. It contains a nullable `viewerId`, global
moderation capability and the edit window in seconds. `viewerId` is the account
`id` that the backend puts on this viewer's comments, and is null for an
unauthenticated viewer. Authentication or capability changes select the host's new
session key without refetching viewer-independent comments. A still-fresh key can
reuse policy; stale policy may refetch within the same session, and explicit error
recovery refetches it. The host supplies a new key when fresh session policy is
required.

Compute edit/delete affordances from policy, the author's account `id` and
creation time. Moderators may edit/delete; authenticated owners may do so
within the edit window. Missing/loading policy produces no affordances. The UI
must refresh at the next relevant expiry so controls disappear without an
unrelated render.

These computations only control visible UI. The backend revalidates identity,
ownership, moderation, edit windows, thread state, anonymous submissions and
rate limits for each mutation. Reply is not gated by the edit/delete affordance
calculation; the mutation endpoint rejects unavailable or locked discussions.

Host identity providers, tokens and authentication flows stay outside the
library. Backend content-sanitization authority is recorded with
[content representation](0021-comment-domain-content-and-author-accounts.md#content-and-transport).

## Alternatives and consequences

Per-comment permission flags simplify rendering but make cached data specific
to a viewer and still need expiry handling. Client-authoritative permissions
cannot enforce backend rules. Separate policy preserves public cache reuse and
reduces authentication refresh work, at the cost of policy loading, expiry
scheduling and handling authoritative server rejections after optimistic UI hints.

## Evidence

- [Previous policy decision](0003-viewer-policy-and-authority.md)
- [Policy calculation](../../../packages/thread-spool/src/core/policy.ts)
- [Affordance expiry handling](../../../packages/thread-spool/src/react/client/hooks/useCommentAffordances.ts)
- [Session integration](../reference/integration.md#provider-and-section-props)
