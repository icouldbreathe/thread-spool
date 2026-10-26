---
title: Comment model and behavior
type: reference
---

# Comment model and behavior

This reference describes comment values, viewer policy, pagination and mutation behavior.
[Integration](integration.md) covers transport and provider inputs. The governing
choices are [ADR-0002](../decisions/0002-comment-domain-and-content.md),
[ADR-0003](../decisions/0003-viewer-policy-and-authority.md) and
[ADR-0004](../decisions/0004-pagination-replies-and-mutations.md).

## Key source modules

- [Core types](../../../packages/thread-spool/src/core/types/index.ts): model, draft, page and policy definitions.
- [Public exports](../../../packages/thread-spool/src/index.ts): root type exports. Helper shapes shown below are structural definitions, not extra root exports; `CommentAuthorIdentity`, `CommentBodyRepresentation`, `CommentMimeType`, `CommentDraftAuthor` and `CommentAffordances` are internal types.
- [Policy calculation](../../../packages/thread-spool/src/core/policy.ts): internal `getCommentAffordances`.
- [Expiry hook](../../../packages/thread-spool/src/react/client/hooks/useCommentAffordances.ts): owner timer.
- [Comment card](../../../packages/thread-spool/src/react/ui/comments/card/CommentCard.tsx): identity comparison and display handles.
- [Content renderer](../../../packages/thread-spool/src/react/ui/comments/card/DefaultCommentContent.tsx): sanitized HTML or literal source.
- [Cache definitions](../../../packages/thread-spool/src/react/client/queries.ts): shared query keys, root/policy query options and comment freshness.
- [Queries](../../../packages/thread-spool/src/react/client/hooks/useCommentsQuery.ts), [policy query](../../../packages/thread-spool/src/react/client/hooks/useViewerCommentPolicy.ts), [reply batcher](../../../packages/thread-spool/src/react/client/context/ReplyBatcherContext.tsx), [create](../../../packages/thread-spool/src/react/client/hooks/useSubmitComment.ts) and [edit/delete](../../../packages/thread-spool/src/react/client/hooks/useCommentMutations.ts): caching, batching and mutation refresh.

## Design boundaries

- `Comment` is the persisted, stable, cacheable domain entity.
- `CommentCreateDraft` and `CommentUpdateDraft` are unpersisted composition
  input. They never masquerade as persisted comments.
- `CommentView` is a `Comment` plus public, viewer-independent discussion
  facts only. It is safe to cache and share across viewers.
- Viewer identity, moderation capability and the edit window are cached by
  session key as `ViewerCommentPolicy`, separately from comments. Changing
  session keys selects policy for that key; comment query keys are viewer-independent.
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
  provider: string;
  id: string;
  profileUrl?: string;
}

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

There is no `CommentDraft` alias; create and update use the separate types above.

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
  identity: { provider: string; id: string } | null;

  /** Server-provided global moderation capability. */
  canModerate: boolean;

  /** Duration after creation in which an owner may edit or delete. */
  editWindowSeconds: number;
}

export interface CommentAffordances {
  canEdit: boolean;
  canDelete: boolean;
}

// Internal core helper; not a package root export.
function getCommentAffordances(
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

`ViewerCommentPolicy` uses the query key `["viewerPolicy", sessionKey]` and
`policyCacheTimeMs` as its stale time (default five minutes). Changing the key
selects another policy cache entry; it does not explicitly invalidate the old
entry. Returning to a still-fresh key can reuse its cached policy. A stale entry
can refetch within the same session under the QueryClient's query lifecycle.
The package-owned client disables refetch on window focus; host-supplied clients
can have different defaults.

The host must change `sessionKey` when authentication or capabilities change,
using a new key when fresh policy is required. Comment queries do not include
that key, so selecting session policy does not itself refetch comments.

Affordances are optimistic UI only. Mutation endpoints independently
re-validate ownership, edit window, moderation status, and thread state. A
stale client computation can show a control that the server rejects, but
cannot authorize a mutation. Reply is not gated by this check; a locked or
otherwise unavailable thread is handled by cache invalidation and the
mutation endpoint's rejection.

The client hook schedules a rerender one millisecond after owner expiry,
including when mounted at the exact expiry boundary. This preserves the core
policy's inclusive deadline and removes controls once that deadline has passed.
Moderators need no expiry timer. This uses a browser timer; scheduling for
unusually long windows is not guaranteed.

A missing viewer policy yields no affordances (`canEdit` and `canDelete` are
false) while policy loads; a policy parameter is optional by design. The
comment card derives its display handle from `CommentAuthorIdentity.id`, so
adapters should supply a human-readable identity id (the legacy adapter
supplies the provider login).

## Host integration: discussion-author identity

```ts
export interface DiscussionAuthorIdentity {
  provider: string;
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
The UI uses numbered root-page navigation and incremental reply loading. It
returns to the last valid root page when a successful response reports that the
selected page no longer exists, such as after deleting its final comment. It
displays roots and one level of replies; reply cards do not recursively render
children. The nullable `parentId` data shape itself does not impose that UI limit.
See [thread assembly](../../../packages/thread-spool/src/react/ui/comments/thread/CommentThread.tsx)
and [reply cards](../../../packages/thread-spool/src/react/ui/comments/thread/CommentReplies.tsx).

## Mutations

Mutations invalidate and refetch affected comment and reply queries rather than
inserting optimistic list rows. Create/update return canonical server values.

## Reply batching

The existing reply batcher remains a client-layer performance capability. When
multiple root threads request their first reply page within its batching
window, it combines their parent IDs into one bulk read. This prevents an N+1
request pattern when several reply threads load together.

The bulk operation returns a first `CommentPage` for every requested parent
ID, including empty pages. It is limited to first pages; later pages use the
normal single-parent reply request. Transport translation is described in [integration](integration.md#adapter-boundary).
