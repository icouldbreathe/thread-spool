---
title: Comment Model v2
type: decision
id: ADR-0001
status: superseded
date: 2026-09-29
supersedes: null
superseded_by:
  - ADR-0002
  - ADR-0003
  - ADR-0004
---

# Decision 0001: Comment Model v2

## Supersession

Superseded on 2026-10-24 with maintainer approval by
[ADR-0002](0002-comment-domain-and-content.md) (domain and content),
[ADR-0003](0003-viewer-policy-and-authority.md) (viewer policy), and
[ADR-0004](0004-pagination-replies-and-mutations.md). The complete definitions
and behavioral specification now live in the
[comment model contract](../architecture/comment-model.md).

The original record below is preserved as historical rationale. Its statements
of approval and current behavior describe the original decision, not a separate
current authority. Existing historical links and section anchors remain valid.

## Status

Approved v2 model contract. It supersedes v1 and removes per-comment viewer
and author-role data in favor of a session-scoped viewer policy and
host-supplied discussion-author identity. Permission affordances are computed
client-side from public data plus this policy; the API remains authoritative
at mutation time. Legacy API payloads are adapter concerns and are not part of
this contract.

## Authority

This decision defines the v2 persisted, view, draft, policy, pagination, and
reply-batching model. Architecture and roadmap documents implement this
decision but do not alter its model boundaries.

## Design boundaries

- `Comment` is the persisted, stable, cacheable domain entity.
- `CommentDraft` is unpersisted composition input. It never masquerades as a
  persisted comment.
- `CommentView` is a `Comment` plus public, viewer-independent discussion
  facts only. It is safe to cache and share across viewers.
- Viewer identity, moderation capability, and the edit window are fetched
  once per session as `ViewerCommentPolicy`, not embedded per comment.
  Logging in or out refetches this policy only; it does not refetch comments.
- Per-comment edit and delete affordances are computed client-side from the
  policy, public author identity, and timestamps. The API re-validates every
  mutation; client affordances only determine which controls are shown.
- There is no moderator or supporter author-role concept. The only author
  distinction the UI renders is discussion author, determined by stable
  identity against a host-supplied `DiscussionAuthorIdentity`.
- API and query caches contain `CommentView`, never a legacy transport model
  or a bare `Comment` where view data is required.
- Providers and MIME types use extensible string types so a host or server can
  introduce new values without a package release.
- `CommentBody.rendered` is optional. Backends that only store plain text omit
  it; the UI displays `source.value` as plain text. When present, the backend
  is responsible for sanitization before the library renders it as HTML.
- The MIME type used for draft submission is a host configuration value
  (`inputMimeType` in `ThreadSpoolConfig`, default `"text/markdown"`), not
  hardcoded in the library.

## Core model

```ts
export interface Comment {
  id: string;
  parentId: string | null;
  author: CommentAuthor;
  body: CommentBody;
  timestamps: CommentTimestamps;
}

export type CommentAuthor =
  | {
      type: "guest";
      displayName: string;
    }
  | {
      type: "authenticated";
      displayName: string;
      avatarUrl?: string;
      identity: CommentAuthorIdentity;
    };

export interface CommentAuthorIdentity {
  provider: IdentityProvider;
  id: string;
  profileUrl?: string;
}

export type IdentityProvider = "github" | (string & {});

export interface CommentBody {
  source: CommentBodyRepresentation;
  /**
   * Sanitized, display-ready representation. The library renders this as HTML
   * using `dangerouslySetInnerHTML`; the backend is responsible for sanitization.
   * Omit for plain-text backends: the UI falls back to displaying `source.value`
   * as plain text without HTML injection.
   */
  rendered?: CommentBodyRepresentation;
}

export interface CommentBodyRepresentation {
  value: string;
  mimeType: CommentMimeType;
}

export type CommentMimeType =
  | "text/markdown"
  | "text/html"
  | "text/plain"
  | (string & {});

export interface CommentTimestamps {
  createdAt: string;
  updatedAt?: string;
}
```

`body.source` preserves the editable comment body, normally `text/markdown`.
`body.rendered` is the optional display-ready representation, normally sanitized
`text/html`, generated when the comment is persisted. When absent, the UI
displays `body.source.value` as plain text without HTML injection. The backend
remains responsible for sanitizing rendered HTML.

`CommentAuthorIdentity.id` is a stable public identity key. Identity
comparisons use the `(provider, id)` pair exclusively; they never compare a
display name, handle, or profile URL. `profileUrl` is display data and may be
omitted for an authenticated identity without preventing ownership or
discussion-author matching. `type` distinguishes guests from authenticated
authors even when no public profile link exists.

## Draft model

```ts
export interface CommentCreateDraft {
  parentId: string | null;
  author: CommentDraftAuthor;
  body: {
    source: CommentBodyRepresentation;
  };
}

export interface CommentUpdateDraft {
  body: {
    source: CommentBodyRepresentation;
  };
}

export type CommentDraftAuthor =
  | {
      type: "authenticated";
    }
  | {
      type: "guest";
      displayName: string;
    };
```

`CommentCreateDraft` is the input for creating a new comment. It carries
`parentId` (required to place the comment in the thread) and `author`
(required for guest submissions, where the server cannot derive a display
name from the session). For authenticated submissions, `author.type` is
`"authenticated"` and the server derives identity from the verified session.

`CommentUpdateDraft` is the input for editing an existing comment. It
contains only the revised body: the server derives ownership from the
session and the comment ID supplied by the adapter, making `parentId` and
`author` redundant and therefore absent from the update payload.

Guest email is not part of either draft type: it is sensitive contact or
authentication input, not comment body or public author data. It belongs
to host authentication/form state or an adapter-specific submission request.
The backend derives authenticated author identity from the verified session
and does not trust author identity supplied by a client request.

There is no `CommentDraft` alias. This package is pre-release with no
external consumers; the split names are used directly throughout the library.

## Display model

```ts
export interface CommentView {
  comment: Comment;

  /** Server-authoritative count of direct child comments. */
  directReplyCount: number;
}
```

`directReplyCount` counts immediate children only. It drives lazy reply
loading and remains server-authoritative. `CommentView` holds no
session-specific or role data. Consumers that require only a persisted
comment use `Comment` directly rather than fabricating a reply count.

## Viewer policy and affordances

```ts
export interface ViewerCommentPolicy {
  /** Null when the viewer is unauthenticated. */
  identity: { provider: IdentityProvider; id: string } | null;

  /** Server-provided global moderation capability. */
  canModerate: boolean;

  /** Duration after creation in which an owner may edit or delete. */
  editWindowSeconds: number;
}

export interface CommentAffordances {
  canEdit: boolean;
  canDelete: boolean;
}

export function getCommentAffordances(
  comment: Comment,
  policy: ViewerCommentPolicy | undefined,
  now: Date = new Date()
): CommentAffordances {
  if (policy == null) {
    // Policy is loading or unavailable: no affordances yet.
    return { canEdit: false, canDelete: false };
  }

  const isOwn =
    policy.identity != null &&
    comment.author.type === "authenticated" &&
    comment.author.identity.provider === policy.identity.provider &&
    comment.author.identity.id === policy.identity.id;

  const withinEditWindow =
    (now.getTime() - Date.parse(comment.timestamps.createdAt)) / 1000 <=
    policy.editWindowSeconds;

  return {
    canEdit: policy.canModerate || (isOwn && withinEditWindow),
    canDelete: policy.canModerate || (isOwn && withinEditWindow),
  };
}
```

`ViewerCommentPolicy` is fetched once per session. Authentication changes
invalidate and refetch this object only. Policy changes outside an
authentication change follow the host's session-policy refresh strategy.

Affordances are optimistic UI only. Mutation endpoints independently
re-validate ownership, edit window, moderation status, and thread state. A
stale client computation can show a control that the server rejects, but
cannot authorize a mutation. Reply is not gated by this check; a locked or
otherwise unavailable thread is handled by cache invalidation and the
mutation endpoint's rejection.

Because edit windows expire while a comment page can remain open, the UI must
schedule a rerender at the next relevant expiry (or otherwise refresh its
notion of `now`). It must not wait for an unrelated render to remove an
expired affordance.

A missing viewer policy yields no affordances (`canEdit` and `canDelete` are
false) while policy loads; a policy parameter is optional by design. The
comment card derives its display handle from `CommentAuthorIdentity.id`, so
adapters should supply a human-readable identity id (the legacy adapter
supplies the provider login).

## Host integration: discussion-author identity

```ts
export interface DiscussionAuthorIdentity {
  provider: IdentityProvider;
  id: string;
}
```

```tsx
<ThreadSpool
  discussionId={...}
  discussionAuthorIdentity={{ provider: "github", id: "icouldbreathe" }}
/>
```

The library has no inherent knowledge of who authored the resource the
discussion belongs to, so the host supplies that identity at mount.
`discussionId` and `discussionAuthorIdentity` are deliberately not named
`postId` and `postAuthorIdentity`: discussions may belong to pages, projects,
or another URL-scoped resource. The identity is optional; when omitted, no
discussion-author badge is rendered.

```ts
// Internal comment-card helper; not exported from the package API.
function isDiscussionAuthor(
  comment: Comment,
  discussionAuthorIdentity?: DiscussionAuthorIdentity
): boolean {
  return (
    discussionAuthorIdentity != null &&
    comment.author.type === "authenticated" &&
    comment.author.identity.provider === discussionAuthorIdentity.provider &&
    comment.author.identity.id === discussionAuthorIdentity.id
  );
}
```

A discussion author is not necessarily a moderator, and a moderator is not
necessarily the discussion author. The library does not model additional
author badges; hosts that need them compute them from their own data.

## Pagination

```ts
export interface CommentPage {
  comments: readonly CommentView[];
  page: number;
  totalPages: number;
}
```

Root-comment and reply-list requests return `CommentPage`. `page` is
one-based, and `totalPages` allows the client to provide numbered navigation
and determine whether another page exists. Pages are scoped to the ordered
query that produced them, including parent comment and sort order.

Pagination is a transport concern rather than a core comment-model concern.
This contract deliberately retains page-number pagination because the current
comment UI supports arbitrary page navigation.
The server may introduce a distinct cursor-based endpoint later if measured
scale or query-performance requirements justify a corresponding UX change.

## Deferred interaction optimizations

V2 mutations invalidate and refetch the affected comment and reply queries
rather than inserting optimistic list rows. This keeps the initial migration
focused on the stable persisted and view models. A later optimistic UI design
must remain React-only and must not make persisted `Comment` fields optional.

## Reply batching

The existing reply batcher remains a client-layer performance capability. When
multiple root threads request their first reply page within its batching
window, it combines their parent IDs into one bulk read. This prevents an N+1
request pattern when several reply threads load together.

The bulk operation returns a first `CommentPage` for every requested parent
ID, including empty pages. It is limited to first pages; later pages use the
normal single-parent reply request. The adapter may translate the operation to
a legacy `parent_ids` request, but that route detail is not part of the public
model.

## Legacy compatibility

The current `/api/comments` snake_case payload is translated by an adapter at
the transport boundary before data enters React Query or React components.
The adapter maps `total_replies` to `directReplyCount`.

The legacy payload cannot fully produce v2 data: it lacks stable public
per-author identity, rendered/source MIME types, and `ViewerCommentPolicy`.
The legacy `is_author` field has no v2 equivalent; discussion-author status is
computed only from a
host-supplied `DiscussionAuthorIdentity`. The adapter is temporary
compatibility infrastructure and must not define the public library model.
