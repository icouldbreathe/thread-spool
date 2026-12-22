---
title: Comment model and behavior
type: reference
---

# Comment model and behavior

This reference describes comment data, viewer permissions, collections and writes.
[Integration](integration.md) covers the adapter and provider. The governing decisions
are [ADR-0026](../decisions/0026-comment-write-results-and-new-comment-placement.md),
[ADR-0027](../decisions/0027-session-user-and-backend-viewer-permissions.md) and
[ADR-0028](../decisions/0028-one-discriminator-key-guest-name-and-tombstone-entity.md).

## Key source modules

Library tests are in
[packages/thread-spool/test/](../../../packages/thread-spool/test/).

| Subject | Source | Tests |
| --- | --- | --- |
| Data types | [core/models/](../../../packages/thread-spool/src/core/models/) | `rules/schemas` |
| Edit, delete and reply rule | [policy.ts](../../../packages/thread-spool/src/core/policy.ts), [useCommentAffordances.ts](../../../packages/thread-spool/src/react/client/hooks/useCommentAffordances.ts) | `behavior/permissions`, `rules/comment-affordances` |
| Names, profiles and tags | [CommentHeader.tsx](../../../packages/thread-spool/src/react/ui/comments/card/CommentHeader.tsx) | `behavior/appearance`, `internals/comment-card`, `rules/generated-tag` |
| Comment body | [DefaultCommentContent.tsx](../../../packages/thread-spool/src/react/ui/comments/card/DefaultCommentContent.tsx), [CollapsibleBody.tsx](../../../packages/thread-spool/src/react/ui/comments/card/CollapsibleBody.tsx) | `behavior/appearance`, `internals/comment-content`, `internals/comment-collapse` |
| Footer actions and times | [CommentFooter.tsx](../../../packages/thread-spool/src/react/ui/comments/card/CommentFooter.tsx) | `behavior/appearance`, `behavior/permissions`, `rules/time` |
| Cache keys | [queries.ts](../../../packages/thread-spool/src/react/client/queries.ts) | `internals/comments-query`, `internals/viewer-query` |
| Loading replies | [useReplies.ts](../../../packages/thread-spool/src/react/client/hooks/useReplies.ts) | `behavior/replies`, `internals/reply-collections`, `internals/reply-lifecycle` |
| Writes | [useSubmitComment.ts](../../../packages/thread-spool/src/react/client/hooks/useSubmitComment.ts), [useCommentMutations.ts](../../../packages/thread-spool/src/react/client/hooks/useCommentMutations.ts) | `behavior/editing`, `behavior/posting`, `internals/mutations`, `internals/write-results` |
| Sort menu and pager | [FeedNavigation.tsx](../../../packages/thread-spool/src/react/ui/navigation/FeedNavigation.tsx) | `behavior/paging`, `rules/feed-navigation` |
| Placing a new comment | [Discussion.tsx](../../../packages/thread-spool/src/react/ui/discussion/Discussion.tsx), [postedReplies.ts](../../../packages/thread-spool/src/react/ui/discussion/postedReplies.ts) | `behavior/posting`, `rules/posted-reply` |

## Core model

| Type | Meaning |
| --- | --- |
| `Comment` | A saved comment: its place, author, body and timestamps |
| `CommentView` | A `Comment` and its `directReplyCount` |
| `Tombstone`, `TombstoneView` | What is left of a removed comment that still has replies: its place, and the same count |
| `CommentCreateDraft`, `CommentUpdateDraft` | Unsaved input for a write, never a stand-in for a saved comment |
| `Viewer` | The backend's answer to who is looking and what they can do |

- Comment data holds nothing about the viewer. It can be cached and shared between
  viewers.
- `directReplyCount` counts immediate children only, and the server is authoritative for
  it.
- Providers and MIME types are open strings, so a host can add values without a package
  release.

### Comment body

`body.source` is the text that the writer edits. `body.rendered` is optional HTML that
is ready to display. Without it, the UI shows the source as plain text and keeps its
line breaks.

The library injects `rendered` as HTML and does not sanitize it. The backend must:

- sanitize the HTML before it returns the comment
- remove `data-thread-*` attributes, because the thread lines and their click targets
  match on them

An empty `rendered` value breaks the model. The UI then says that the comment has no
visible content. It does not fall back to the source, because the host chose not to show
it.

## Authors and accounts

An author is a guest, with a name and optional picture, or a signed-in person with an
account.

The UI matches people only by the account `id`. It never compares names, handles or
profile URLs, and never shows the `id`. The backend must send an `id` that:

- is unique across every user system that the backend uses
- stays the same when the person is renamed or links another sign-in provider
- is safe to publish, so never an email address

`profiles` lists public accounts elsewhere, such as a GitHub handle, in the order to
show them. `tag` is optional text that tells accounts apart where no profile shows.

- Take profiles from the provider's account records, never from the request or from data
  that the user can edit.
- Never use an email address as a handle. A sign-in without a public name gives no
  profile.
- Tell authors that linked usernames are public, or send only those that they chose.
- Keep these details with the account. Send the current details with every comment,
  including old comments. Do not store a copy with each comment.

The user documentation explains [what each part of a header tells a
reader](../../../apps/site/src/content/docs/concepts/authors-and-permissions.md).

## Drafts

A draft names no author. The backend takes the author from its verified session and does
not trust author details in a request.

- `guestName` applies only without a session. If there is a session, the backend ignores
  `guestName`.
- An update carries only the new body. The backend finds the author and parent from the
  comment ID.
- Guest email is not part of a draft. It belongs to host authentication or to an
  adapter's own request.

## Viewer permissions and affordances

The `Viewer` comes from the adapter's `getViewer`. It is separate from `session.user`,
which is who the identity provider says is signed in and only sets the displayed sign-in
state. The two can have different ids.

| Control | Offered when |
| --- | --- |
| Edit | The viewer has `canEditAny`. Or the comment is theirs, they have `canEditOwn`, and any time limit has not passed |
| Delete | As for Edit, with the delete permissions and limit |
| Reply | The viewer has `canReply`, the discussion is not locked, `maxReplyDepth` is not reached, and the reader is signed in or guests are allowed |
| Comment form | Always drawn. It is shut if the discussion is locked, guests are not allowed, or the viewer lacks `canComment` |

- While the viewer loads, or if that read fails, the UI offers the form and Reply, and
  hides Edit and Delete. Readers do not wait for a second request, and the backend
  refuses what they cannot do.
- If the viewer can no longer comment or reply, an open form shuts and keeps its text.
- A new `sessionKey` hides Edit and Delete until its viewer is read. A form that is
  already open for either stays usable meanwhile for a signed-in reader, so renewing a
  session interrupts nothing. Signing out shuts it at once.
- Limits compare the server's timestamp with the browser's clock, so a skewed clock can
  show or hide a control wrongly.
- The model has no state for a comment held for approval or for a single locked thread.

These controls are a convenience. The backend must check every write again. Servers can
reuse the same rule, [`getCommentAffordances`](integration.md#server-checks).

The cache holds one viewer for each session key and discussion. The host must change
`sessionKey` when authentication or permissions change. That selects another viewer, but
does not refetch comments or clear the old entry. If an earlier key returns while its
entry is fresh, the library reuses that entry.

## Locked discussions

`locked` stops new comments and replies in the UI: the form is shut and Reply is hidden.
Text already written stays. Editing, deleting and signing in are unchanged.

The adapter does not receive the prop. The backend must refuse the writes itself. The
host must keep the prop and the backend state the same.

## Discussion owner

`discussionOwnerId` is the account `id` of whoever owns the page, such as an article's
author. Their comments get the "Author" mark. The mark grants no permissions, and there
is no role for moderators or supporters. A host can add any other badge from its own
data.

## Bounded collections and navigation

```ts
type CommentNode =
  | { kind: "comment"; view: CommentView; replies: ReplySlice | null }
  | { kind: "tombstone"; view: TombstoneView; replies: ReplySlice | null };
interface ReplySlice {
  items: readonly CommentNode[];
  continuation: string | null;
}
interface RootPage {
  items: readonly CommentNode[];
  totalRootCount?: number;
  hasNextPage: boolean;
}
```

- `replies: null` means unread. An empty slice with a null `continuation` means read and
  complete.
- Only a null `continuation` marks the end. The library never infers it from counts or
  short slices.
- Cached responses are immutable.

### Root pages

- Every adapter supports `newest` and its exact reverse, `oldest`, with a stable order
  for ties. The library never sorts.
- A page carries one level of reply previews, and the replies of those replies are
  unread. Nothing enforces this, so adapters must bound their previews.
- `totalRootCount` includes tombstones and excludes replies. With it, the pager shows
  numbered pages. Without it, the pager uses `hasNextPage` and shows no total.

### Reply collections

Replies are oldest first. A preview and a parent read are independent sources:

- Replies start open and show only the preview. The parent read starts when the reader
  presses "Load more replies", and it starts from the first reply.
- The preview stays until the read covers it, then the read replaces it. The library
  does not merge the two.
- Each press shows up to `replyRevealIncrement` more replies. It uses cached replies first,
  then requests at most one slice. A `replyFetchSize` below the increment or the preview
  size makes a press show fewer, or none.
- Sections under one provider share the data, but each keeps its own reveal count, forms
  and feedback.
- A refresh replays the loaded slices in sequence with fresh continuations. Three loaded
  slices can take three reads.
- A continuation that the adapter rejects as unusable restarts the parent read once for
  each press. After that, the reader gets an ordinary retry.

## Nesting and deletion

`maxReplyDepth` limits how deep readers can read and reply, and is unlimited by default.
Descendants beyond the limit are hidden, not flattened, and the library logs a
diagnostic. `maxIndentationDepth` only limits indentation.

The backend chooses whether a delete removes the comment, leaves a tombstone or is
refused. A tombstone has no actions, but its descendants still accept replies. After a
delete, the library draws what the refetch returns. If that refetch fails, the comments
already loaded stay on screen, the deleted one included, until a read succeeds.

## Mutations and refresh

A write succeeds when the backend saves it. The write then follows these steps:

1. The adapter returns the saved comment. A delete returns nothing.
2. The client invalidates the discussion's comments, but not the viewer.
3. The form completes when the refetch settles. A failed refetch does not turn the write
   into a failure.

The library uses the returned comment only until the refetch. If the refetch includes
the comment, that version replaces the returned one. There are no optimistic rows and no
automatic write retries, because a failed write can already have reached the server.

### Where a new comment appears

- **A root comment** returns the reader to `newest`, page 1, where the refetch shows it.
- **A reply** keeps the reader's place. If the visible replies do not include the new
  reply yet, the discussion shows it after the "Load more replies" row until they do.
  When the discussion unmounts, it discards that copy. If the reader had hidden the
  replies, they open.

A comment held for approval is a known limitation: the library shows it as if readers
could see it. See
[ADR-0026](../decisions/0026-comment-write-results-and-new-comment-placement.md#held-comments).
