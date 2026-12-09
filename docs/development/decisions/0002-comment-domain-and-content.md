---
title: Comment domain and content representation
type: decision
id: ADR-0002
status: superseded
date: "2026-10-24"
supersedes:
  - ADR-0001
superseded_by:
  - ADR-0021
---

# Decision 0002: Comment domain and content representation

## Status and scope

Superseded on 2026-12-07 by
[ADR-0021](0021-comment-domain-content-and-author-accounts.md).
The original decision and rationale below are preserved as history.

Approved on 2026-10-24. This replaces [ADR-0001](0001-comment-model-v2.md)'s
decisions on persisted comments, composition input, public author identity and
content representation. [ADR-0003](0003-viewer-policy-and-authority.md) replaces
its policy decisions; [ADR-0004](0004-pagination-replies-and-mutations.md)
replaces its read/mutation decisions. The complete interfaces and behavior are
specified in the living [model contract](../reference/comment-model.md).

## Context

The legacy payload mixed persisted content, viewer-specific permissions and
transport conventions. Such objects cannot safely serve as viewer-independent
cache entries, and composing a comment should not require invented persisted
fields. The original v2 decision separated these concerns before extraction.

## Decision

- `Comment` is a persisted domain entity with required `id`, nullable `parentId`,
  author, body, and creation timestamp; the update timestamp is optional.
- `CommentView` wraps a `Comment` with public discussion facts. Its
  `directReplyCount` is the server-authoritative count of immediate children.
  Neither type contains viewer permissions or moderator/supporter author roles.
- `CommentCreateDraft` contains parent placement, draft author and source body.
  `CommentUpdateDraft` contains only the source body. Neither impersonates a
  persisted comment, and there is no compatibility `CommentDraft` alias.
- Authenticated draft authors identify their authentication state, not an
  asserted identity. The backend derives identity from the verified session.
  Guest creation supplies a display name; guest email remains host or
  adapter-specific private input, outside the public comment/draft model.
- Authenticated authors have a stable `(provider, id)` identity, a display name,
  and optional avatar/profile URLs. Guests have a display name without an
  authenticated identity. Ownership and discussion-author matching use only
  `(provider, id)`, never display names or URLs.
- The host may supply `DiscussionAuthorIdentity` for any discussion resource.
  Matching authors receive the discussion-author distinction; omission means
  no such badge. Discussion authorship does not imply moderation capability.
  The package models no additional author-role badges.
- Body source and optional rendered content carry MIME types. Source remains
  editable; rendered content is backend-sanitized HTML. If rendered content is
  absent, display source as literal text. The backend owns sanitization, and
  presentation replacement does not transfer that responsibility to the library.
- Identity providers and MIME types are extensible strings. Draft submission
  MIME type is host-configurable, defaulting to `text/markdown`.
- Adapters normalize legacy transport before values enter caches or UI. The
  legacy `total_replies` maps to `directReplyCount`; legacy `is_author` does not
  define discussion authorship. The incomplete legacy payload must not weaken
  required v2 data or become the public model.

## Alternatives and consequences

A single transport-shaped comment would reduce mapping but mix incompatible
lifecycles and viewer-specific data. Optional persisted fields on drafts would
hide invalid states. The separate types require explicit adapter mapping but
make persistence, composition and shared caching unambiguous.

Keep the domain independent of React, other framework clients, backend DTOs
and caching implementations. Changes to these model choices require a new
decision; the [model reference](../reference/comment-model.md) describes concrete interfaces.

## Evidence

- [Original model and rationale](0001-comment-model-v2.md)
- [Domain types](../../../packages/thread-spool/src/core/types/index.ts)
- [Content rendering](../../../packages/thread-spool/src/react/ui/comments/card/DefaultCommentContent.tsx)
- [Integration contract](../reference/integration.md)
