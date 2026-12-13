---
title: Comment model and behavior
type: reference
---

# Comment model and behavior

This reference describes comment values, viewer permissions, pagination and mutation behavior.
[Integration](integration.md) covers transport and provider inputs. The governing
choices are [ADR-0021](../decisions/0021-comment-domain-content-and-author-accounts.md),
[ADR-0027](../decisions/0027-session-user-and-backend-viewer-permissions.md) and
[ADR-0024](../decisions/0024-comment-collections-mutation-consistency-and-write-results.md).

## Key source modules

- [Core types](../../../packages/thread-spool/src/core/types/index.ts): public type export index.
- [Models](../../../packages/thread-spool/src/core/models/): authoritative schemas and inferred canonical data types.
- [Draft models](../../../packages/thread-spool/src/core/models/commentDraft.ts): creation/update input schemas and inferred types.
- [Adapter contracts](../../../packages/thread-spool/src/core/adapter.ts): operation parameters and ordering.
- [Policy calculations](../../../packages/thread-spool/src/core/policy.ts): edit, delete and reply affordances.
- [Public exports](../../../packages/thread-spool/src/index.ts): root type exports. Helper shapes shown below are structural definitions, not extra root exports; `AuthorProfile`, `CommentBodyRepresentation`, `CommentMimeType` and `CommentAffordances` are internal types.
- [Policy calculation](../../../packages/thread-spool/src/core/policy.ts): internal `getCommentAffordances`.
- [Expiry hook](../../../packages/thread-spool/src/react/client/hooks/useCommentAffordances.ts): owner timer.
- [Comment card](../../../packages/thread-spool/src/react/ui/comments/card/CommentCard.tsx): affordances and discussion context for the header.
- [Comment header](../../../packages/thread-spool/src/react/ui/comments/card/CommentHeader.tsx): discussion-owner matching, signed-in mark, profiles and tag.
- [Generated tag](../../../packages/thread-spool/src/react/ui/comments/card/generatedTag.ts): word lists and how an account id picks from them.
- [Content renderer](../../../packages/thread-spool/src/react/ui/comments/card/DefaultCommentContent.tsx): sanitized HTML or literal source.
- [Cache definitions](../../../packages/thread-spool/src/react/client/queries.ts): shared query keys, root/viewer query options and comment freshness.
- [Root queries](../../../packages/thread-spool/src/react/client/hooks/useRootComments.ts), [reply collections](../../../packages/thread-spool/src/react/client/hooks/useReplies.ts), [viewer query](../../../packages/thread-spool/src/react/client/hooks/useViewer.ts), [create](../../../packages/thread-spool/src/react/client/hooks/useSubmitComment.ts) and [edit/delete](../../../packages/thread-spool/src/react/client/hooks/useCommentMutations.ts): collection caching and mutation refresh.

## Design boundaries

- `Comment` is the persisted, stable, cacheable domain entity.
- `CommentCreateDraft` and `CommentUpdateDraft` are unpersisted composition
  input. They never masquerade as persisted comments.
- `CommentView` is a `Comment` plus public, viewer-independent discussion
  facts only. It is safe to cache and share across viewers.
- `Tombstone` is what is left of a removed comment that still has replies: its
  place in the thread, and nothing else. `TombstoneView` adds the same reply count
  a `CommentView` has.
- The viewer's account id, permissions and time limits are cached by session key and
  discussion as `Viewer`, separately from comments. Changing session keys selects
  the viewer for that key; comment query keys are viewer-independent.
- Per-comment edit, delete and reply affordances are computed client-side from the
  viewer, the author's account id, and timestamps. The API re-validates every
  mutation; client affordances only determine which controls are shown.
- There is no moderator or supporter author-role concept. The only author
  distinction the UI renders is discussion author, determined by comparing the
  author's account id with a host-supplied `discussionOwnerId`.
- Ordinary read nodes contain canonical `CommentView` values. A tombstone node
  contains a `TombstoneView`: the structural placeholder left by a deleted
  comment. It carries identity, reply counts and reply availability, without
  content, author or timestamps. Transport models remain adapter-owned.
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
      kind: "guest";
      displayName: string;
      avatarUrl?: string;
    }
  | {
      kind: "authenticated";
      id: string;
      displayName: string;
      avatarUrl?: string;
      profiles?: readonly AuthorProfile[];
      tag?: string;
    };

export interface AuthorProfile {
  provider: string;
  handle: string;
  url?: string;
}

export interface CommentBody {
  source: CommentBodyRepresentation;
  /**
   * Sanitized, display-ready representation. The library renders this as HTML
   * using `dangerouslySetInnerHTML`; the backend is responsible for sanitization.
   * Sanitization must also drop `data-thread-*` attributes: the thread-line
   * drawing finds its rows, strokes and pointer corridors by attribute, so
   * markup that carried one would be drawn or made clickable as part of a line.
   * Omit for plain-text backends: the UI falls back to displaying `source.value`
   * as plain text without HTML injection.
   */
  rendered?: CommentBodyRepresentation;
}

export interface CommentBodyRepresentation {
  value: string;
  mimeType: CommentMimeType;
}

export type CommentMimeType = "text/markdown" | "text/html" | "text/plain" | (string & {});

export interface CommentTimestamps {
  createdAt: string;
  updatedAt?: string;
}
```

`body.source` preserves the editable comment body, normally `text/markdown`.
`body.rendered` is the optional display-ready representation, normally sanitized
`text/html`, generated when the comment is persisted. When absent, the UI
displays `body.source.value` as plain text without HTML injection, keeping its
line breaks. A rendered `value` that is empty or only whitespace breaks the model,
which wants text in every `value`. The default content then shows a note that the
comment has no visible content, and not the source: a host that rendered a body to
nothing chose not to show it. The backend remains responsible for sanitizing
rendered HTML.

## Authors and accounts

`type` distinguishes guests from signed-in authors. A signed-in author has an
account, used for matching, and details shown to readers.

The author's `id` names the account in the backend that serves the adapter.
Ownership and discussion-owner matching compare it and nothing else: never a
display name, handle, provider or profile URL. A backend sends an `id` that:

- is unique among its accounts on its own. A backend that draws accounts from
  several user systems has to qualify them itself;
- stays the same when the account links another sign-in provider or is renamed;
- is safe to publish, since it is part of public comment data: never an email
  address. It is not displayed, so it can be opaque, such as a UUID.

`profiles` lists the public accounts the author holds with providers, in the order
to show them. How the author signed in has no field and does not matter: send the
same profiles on every comment.

- `provider` names the provider, such as `github`, not the backend that serves the
  adapter.
- `handle` is the public name there. A sign-in without one, such as an email
  address, gives no profile, and the address must not be used as a handle.
- `url` is the public profile, if there is one. The header links the handle to it.

`tag` is optional text that tells this account apart from others, shown as sent
where no profile shows. Leave it out and the library makes one.

The backend takes profiles from the provider's account records, not from the
client request or from data the user can edit. It sends the account's current
display name, picture, profiles and tag with every one of its comments, earlier
ones included, so keep them with the account instead of copying them onto each
comment. Comments a browser already holds keep the old values until they are
fetched again. A profile linked today therefore appears on old comments too: tell
authors that linked usernames are public, or send only the profiles they chose.

### What readers can tell from a header

| Shown                  | What it tells a reader                                           |
| ---------------------- | ---------------------------------------------------------------- |
| Display name, picture  | What the person chose. Anyone can copy them.                     |
| Signed-in mark         | They signed in. Nobody checked who they are.                     |
| Profile                | The account is connected to that account at that provider.       |
| Tag, such as `#cozy-otter` | Helps tell accounts apart. Two can share one; it proves nothing. |

Guests have a display name and picture only. [Header
settings](integration.md#comment-headers) change what is shown.

## Draft model

```ts
export interface CommentCreateDraft {
  parentId: string | null;
  /** The name for a guest comment. Used only when nobody is signed in. */
  guestName?: string;
  body: {
    source: CommentBodyRepresentation;
  };
}

export interface CommentUpdateDraft {
  body: {
    source: CommentBodyRepresentation;
  };
}
```

A draft names no author and carries no picture: the backend takes the author from
the verified session, and the host supplies `avatarUrl` on the comments it returns
(see [avatars](integration.md#avatars)).

`CommentCreateDraft` is the input for creating a new comment. It carries
`parentId`, which places the comment in the thread, and `guestName`, which the form
sends only when nobody is signed in and the host allows guests. With a session the
backend ignores `guestName`. Without one it accepts a guest comment named
`guestName` when guests are allowed and the name is valid, and refuses the write
otherwise. The host's `maxDisplayNameLength` limits the name, and the backend
enforces it too.

`CommentUpdateDraft` is the input for editing an existing comment. It
contains only the revised body: the server derives ownership from the session and
the comment ID supplied by the adapter, so `parentId` and a guest name are absent
from the update payload.

Guest email is not part of either draft type: it is sensitive contact or
authentication input, not comment body or public author data. It belongs
to host authentication/form state or an adapter-specific submission request.
The backend derives the signed-in author from the verified session and does not
trust author details supplied by a client request.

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

A removed comment with replies is a `Tombstone` in a `TombstoneView`, the same
shape with less in it:

```ts
export interface Tombstone {
  id: string;
  parentId: string | null;
}

export interface TombstoneView {
  tombstone: Tombstone;

  /** Server-authoritative count of direct child comments. */
  directReplyCount: number;
}
```

`Comment` and `Tombstone` are separate types that both carry `id` and `parentId`;
the schemas define those two fields once. The reply count is read the same way
from either view.

## Viewer permissions and affordances

```ts
export interface Viewer {
  /** The account id the backend puts on this person's comments; null when not signed in. */
  id: string | null;
  permissions: {
    canComment: boolean; // start a root comment
    canReply: boolean;
    canEditOwn: boolean;
    canEditAny: boolean;
    canDeleteOwn: boolean;
    canDeleteAny: boolean;
  };
  /** Time limits on the own permissions, in seconds after posting. Omitted means no limit. */
  limits?: {
    editOwnWithinSeconds?: number;
    deleteOwnWithinSeconds?: number;
  };
}

export interface CommentAffordances {
  canEdit: boolean;
  canDelete: boolean;
  canReply: boolean;
}

// Exported from the `./schema` entry, for server use.
function getCommentAffordances(
  comment: {
    author: { kind: "guest" } | { kind: "authenticated"; id: string };
    timestamps: { createdAt: string };
  },
  viewer: Viewer | undefined,
  now: Date = new Date(),
): CommentAffordances {
  if (viewer == null) {
    // Viewer is loading or unavailable: reply is offered, edit and delete are not yet.
    return { canEdit: false, canDelete: false, canReply: true };
  }

  const isOwn = comment.author.kind === "authenticated" && comment.author.id === viewer.id;
  const age = (now.getTime() - Date.parse(comment.timestamps.createdAt)) / 1000;
  const within = (limit?: number) => limit === undefined || age <= limit;

  return {
    canEdit:
      viewer.permissions.canEditAny ||
      (isOwn && viewer.permissions.canEditOwn && within(viewer.limits?.editOwnWithinSeconds)),
    canDelete:
      viewer.permissions.canDeleteAny ||
      (isOwn && viewer.permissions.canDeleteOwn && within(viewer.limits?.deleteOwnWithinSeconds)),
    canReply: viewer.permissions.canReply,
  };
}
```

The `Viewer` is the comment backend's answer, from the adapter's `getViewer`. It is
separate from `session.user`, which is who the host's identity provider says is
signed in and drives only the displayed sign-in state. The backend's `id` is what
compares with comment authors' ids; it can differ from the provider's. A limit is
ignored while its own permission is false.

The viewer uses the query key `["viewer", sessionKey, discussionId]` and
`viewerCacheTimeMs` as its stale time (default five minutes). Changing the key
selects another viewer cache entry; it does not explicitly invalidate the old
entry. Returning to a still-fresh key can reuse its cached viewer. A stale entry
can refetch within the same session under the internal client's query lifecycle.
The internal client disables refetch on window focus. Each discussion on a page
reads its own viewer, anonymous visitors included.

The host must change `sessionKey` when authentication or capabilities change,
using a new key when a fresh viewer is required. Comment queries do not include
that key, so selecting the session's viewer does not itself refetch comments.

Affordances are optimistic UI only. Mutation endpoints independently
re-validate ownership, limits, moderation status, and thread state. A
stale client computation can show a control that the server rejects, but
cannot authorize a mutation.

What the interface offers follows the viewer:

- **Edit and Delete** follow `canEdit` and `canDelete`. They are hidden while the
  viewer loads or when it failed to load.
- **Reply** follows `permissions.canReply`. A viewer who may not reply is offered no
  Reply, and a reply form already open shuts with "You can’t reply in this
  discussion", keeping its text.
- **The comment form** follows `permissions.canComment`. A viewer who may not comment
  gets the form shut with "You can’t comment in this discussion", and the session
  line says they are signed in rather than commenting.
- **While the viewer loads, or if it fails**, the comment form and Reply are offered:
  they would otherwise wait on a second request, and the backend refuses what the
  viewer may not do.

A discussion the host marks as [locked](#locked-discussions) offers neither,
whatever the viewer's permissions say.

The client hook schedules a rerender one millisecond after the earliest own limit
that still allows the viewer, including when mounted at the exact expiry boundary.
This preserves the core rule's inclusive deadline and removes each control once its
deadline has passed. A control the viewer holds through `canEditAny` or
`canDeleteAny` needs no expiry timer. This uses a browser timer; scheduling for
unusually long limits is not guaranteed. Limits compare the server's timestamp with
the browser's clock, so a skewed clock can show or hide a control wrongly; the
backend decides.

A comment's own state, such as a locked thread or one held for approval, is a
separate matter from the viewer's permissions and is not modeled. See
[ADR-0027](../decisions/0027-session-user-and-backend-viewer-permissions.md).

## Locked discussions

```tsx
<ThreadSpool discussionId={article.id} locked={article.commentsClosed} />
```

A locked discussion takes no new comments or replies. The comment form is shut
and reads "This discussion is locked", no Reply is offered, and an empty
discussion does not invite a first comment. A reply form already open, and text
already written, are kept and shut. Changing the prop applies at once.

Locking changes nothing else: comments are read as before, and editing and
deleting still follow the viewer's permissions, as does signing in and out. A host
that lets moderators post anyway passes `locked={false}` to them.

The prop only decides what the interface offers. The backend must refuse the
writes itself, and keeping its own record of the lock in step with the host's is
the host's job. The adapter is not told about the prop.

## Host integration: discussion owner

```tsx
<ThreadSpool
  discussionId={...}
  discussionOwnerId="3f9a1c2e-5b7d-4e10-9c44-0a1b2c3d4e5f"
/>
```

The discussion owner is the author of the host resource the discussion belongs
to, such as an article. The host supplies that person's account `id` at mount, as
the backend puts it on their comments; a provider handle does not match. This
identifies authorship and does not grant moderation permissions. `discussionId`
and `discussionOwnerId` are deliberately not named after posts: discussions may
belong to pages, projects, or another URL-scoped resource. The id is optional;
when omitted, no discussion-author badge is rendered.

```ts
// How the comment header decides; not exported from the package API.
const isDiscussionAuthor =
  comment.author.kind === "authenticated" && comment.author.id === discussionOwnerId;
```

A discussion author is not necessarily a moderator, and a moderator is not
necessarily the discussion author. The library does not model additional
author badges; hosts that need them compute them from their own data.

## Bounded collections and navigation

```ts
type CommentNode =
  | { kind: "comment"; view: CommentView; replies: ReplySlice | null }
  | { kind: "tombstone"; view: TombstoneView; replies: ReplySlice | null };
interface ReplySlice {
  items: readonly CommentNode[];
  continuation: string | null;
}
interface RootCommentPage {
  items: readonly CommentNode[];
  totalRootCount?: number;
  hasNextPage: boolean;
}
```

Both kinds of node are a `kind`, a `view` and `replies`, so
`node.view.directReplyCount` needs no narrowing. The id is in the entity,
`view.comment.id` or `view.tombstone.id`.

`replies: null` is unread, while a slice with no items and a null continuation
is fetched and complete. Counts describe direct replies; after a read,
continuations determine further pagination. Short or empty slices can still
have a progressing continuation. Cached response values are treated immutably.

The standard adapter shape for `getRootComments` is a numbered root page with
one direct-reply preview level; previewed replies have their own collections
unread. With this shape, defaults bound an initial result to ten roots and three
previews per root (at most forty nodes). Recursive schemas and rendering also
accept supplied nested collections; they do not enforce preview depth or that
initial node budget. Adapters remain responsible for bounded previews.
Roots default to newest first. Every adapter must support `newest` and `oldest`;
`oldest` is the exact reverse of `newest`, ties included, and both are
deterministic. Adapters deliberately support any additional sort modes. The
library never sorts: order is the adapter's.
Root pages replace one another. With a known count, navigation calculates
`Math.ceil(totalRootCount / commentsPerPage)` and corrects an out-of-range page,
retaining page one for a known empty discussion. The count includes retained
root markers and excludes replies. Without a count, Previous/Next uses the
current page and required `hasNextPage`; no total or last page is guessed.
An empty unknown-count page beyond page one retains Previous. Page one with no
further page draws no pager. The navigation repeats under a list taller than the window
(measured, so page size, long comments and opened replies all count), and under a
shorter page picked from there, so the control just pressed stays. An arrow at either end is marked `aria-disabled` and does nothing; it keeps
focus and its place in the tab order.

`getReplies` starts a parent's oldest-first collection when continuation is
omitted, then follows opaque adapter-owned continuations. Preview-only rendering
starts no parent reads. First expansion starts independently from the beginning,
including previously previewed replies; every parent read uses the configured
fetch size (default fifteen). The query replaces its preview once its prefix
covers the shown preview or confirms completion. Until then the preview stays
visible. Sources are not seeded, merged or deduplicated into each other.

Each section reveals five more replies per action by default, using cached
coverage first and otherwise requesting one next slice. Short slices need not
fill that increment. Retry retains the target. Compatible sections share data
but keep reveal counts, forms and feedback local. Refresh replays loaded slices
sequentially from the start using fresh continuations; three loaded fifteen-item
slices can require three logical reads. Logical reads may compose several
backend calls. Hidden branches disconnect their subscriptions and defer reads.

## Nesting and deletion

The [thread renderer](../../../packages/thread-spool/src/react/ui/comments/thread/ThreadNode.tsx)
renders available nodes recursively without a fetch cascade. Structural depth
is unlimited by default; visual indentation caps at three, and stops sooner in a
[narrow container](styling.md#narrow-containers). A configured finite
depth limits reading and reply creation. Known excess availability produces a
developer diagnostic and hides out-of-limit descendants/controls, without
flattening relationships or fetching to audit depth.

The backend chooses removal, rejection or a tombstone with descendants.
Tombstones have no Reply/Edit/Delete actions or fabricated body/author/timestamps.
Surviving ordinary descendants remain replyable under normal depth and backend
rules. Authoritative removal unmounts that branch; cached-content retention does
not keep confirmed removed comments on screen.

Leaf comments do not mount a reply collection or create an empty reply query. A
positive direct reply count, preview items or continuation mounts the collection.
Collapsing a branch preserves its local reveal state. Refreshed parent data with
no reply evidence unmounts the collection and clears that local state; existing
query data remains subject to normal cache retention.

## Mutations and refresh

`create` and `update` return the saved `Comment` as `{ comment }`; `delete`
returns nothing. The returned comment is a stand-in, never a source of truth:
the refreshed collections win wherever they include it. A write succeeds once it
is persisted and then invalidates all comment collections of its discussion,
separate from the session's viewer. Enabled active reads refresh and inactive reads
defer; the submitting form completes once that refresh settles. Read failure
after persistence is reported with content, not as a failed write. There are no
optimistic rows or automatic write retries.
Operations retain their original adapter/client/discussion/parent and callbacks.

A new root comment selects `newest` and page one, whatever order and page the
reader was on, whether or not a total is available. The refetch of that page
shows it, so roots are not pinned or kept locally. Replies leave sort and page
alone.

A new reply is kept in the discussion, by parent, because a refetch does not bring
it into view when its parent shows only some of its replies. It shows after the
parent's visible replies and after the "Load more replies" row, until the replies
shown include its ID; the row then stands for the replies between. The row hides
when the kept reply is the only one not yet shown, and the toggle's reply count
includes it. An edit replaces the kept comment with the one the update returned;
a delete removes it. It is kept only once persistence is confirmed, so it is not
an optimistic row, and it lasts as long as the mounted discussion. Highlighting
and the "Reply posted" announcement apply when the comment is rendered.

A comment held for approval is a known limitation: the library shows a saved
comment as if readers could see it. A pinned root at the top of page one under
`newest` is the path if held comments are added. See
[ADR-0026](../decisions/0026-comment-write-results-and-new-comment-placement.md).

Error-boundary recovery directly refetches the discussion's comment/reply queries
and the current session's viewer for the discussion, including eligible inactive queries
whose content observers are unmounted. Mutation success uses invalidation instead.
See [render recovery](rendering.md#error-recovery). A known unusable
continuation gets at most one automatic parent restart/resume per reveal action;
repeated failure retains content and the target with ordinary branch retry.
Other transient retries follow the [operation failure policy](integration.md#operation-failures).
