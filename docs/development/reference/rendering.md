---
title: Rendering and browser lifecycle
type: reference
---

# Rendering and browser lifecycle

This reference describes server rendering, state lifetimes, writes in progress, recovery
and forms. See [integration](integration.md) for provider inputs and
[styling](styling.md) for appearance. Related decisions are
[ADR-0011](../decisions/0011-internal-cache-and-browser-loading.md),
[ADR-0012](../decisions/0012-in-memory-comment-input.md),
[ADR-0014](../decisions/0014-host-integration-and-layering.md) and
[ADR-0019](../decisions/0019-inline-forms-footer-actions-and-dismissal.md).

The user documentation describes [what readers with a keyboard or screen reader
get](../../../apps/site/src/content/docs/reference/accessibility.md). This page covers
the rules behind it.

## Key source modules

Library tests are in
[packages/thread-spool/test/](../../../packages/thread-spool/test/).

| Subject | Source | Tests |
| --- | --- | --- |
| Server render and hydration | [ThreadSpool.tsx](../../../packages/thread-spool/src/react/ThreadSpool.tsx) | `internals/ssr`, `internals/hydration`, [package SSR](../../../apps/consumer/tests/package-ssr.mjs) |
| Discussion state and reset | [Discussion.tsx](../../../packages/thread-spool/src/react/ui/discussion/Discussion.tsx), [useDiscussionReset.ts](../../../packages/thread-spool/src/react/client/hooks/useDiscussionReset.ts) | `behavior/session`, `internals/discussion-lifecycle` |
| Writes that outlive their form | [useSubmitComment.ts](../../../packages/thread-spool/src/react/client/hooks/useSubmitComment.ts) | `internals/discussion-operations` |
| Shared replies and expiry | [useReplies.ts](../../../packages/thread-spool/src/react/client/hooks/useReplies.ts) | `internals/reply-lifecycle` |
| Comments that cannot be drawn | [ThreadNode.tsx](../../../packages/thread-spool/src/react/ui/comments/thread/ThreadNode.tsx) | `internals/node-error-boundary` |
| Focus after a load or retry | [Replies.tsx](../../../packages/thread-spool/src/react/ui/comments/thread/Replies.tsx), [CommentFeed.tsx](../../../packages/thread-spool/src/react/ui/comments/CommentFeed.tsx) | `behavior/forms` |
| Which form is open | [CommentCard.tsx](../../../packages/thread-spool/src/react/ui/comments/card/CommentCard.tsx) | `behavior/editing`, `behavior/posting` |
| Form input and submission | [forms/](../../../packages/thread-spool/src/react/ui/forms/) | `behavior/forms`, `behavior/posting`, `internals/forms` |

## Server rendering and hydration

The server renders a loading skeleton and does not call the adapter. Comments and the
viewer load in the browser. A client without JavaScript keeps the skeleton. There is no
API for prefetch, initial data or cache hydration.

- The built entry imports and renders without DOM globals or a CSS loader. Keep focus,
  animation and measurement in effects or event handlers.
- Give the server and the first browser render the same inputs. If the inputs differ,
  hydration does not match.
- A host with several React roots on one page must set matching `useId` prefixes for the
  server and the client.

## Discussion identity

`Discussion` is keyed by `discussionId`, below the providers. A new ID, or a return to
an earlier one, starts with fresh forms, page, sort order and expansion. The provider's
cache survives.

The host owns whether the whole discussion is visible. An unmount ends its local state.
If the host hides the subtree without an unmount, such as with a React `Activity`, the
state stays. The library adds no `Activity` boundary of its own.

Reply cards are never virtualized, because a card that remounts loses its unfinished
form.

## Reply visibility and shared reads

A collapsed branch keeps its cards and forms in a hidden subtree, but drops its query
subscriptions, nested ones included. Hidden branches therefore start no background
reads. When the branch opens again, normal freshness rules apply. Collapsing a branch
cancels its load, unless another section needs it, and the reader presses again.

When nothing subscribes to a parent's replies, they stay cached for React Query's
default time, then expire. The next opening then starts from the first slice.

One section that leaves must not cancel a read that another still needs. TanStack
cancels a read when its last observer leaves.

## Pending operations and local effects

A write keeps the discussion, comment, input and adapter that it started with. It can
finish after the reader navigates away, with these limits:

- It refreshes only its original discussion.
- It changes only the component instances that started it. A replacement, even for the
  same discussion, is a different instance and sees no effect.
- It is never cancelled or replayed automatically.

A form closes when the refetch settles, so the reader sees the result with no gap. A
write that finishes while the discussion is hidden completes when it shows again.

A write that is paused offline does not resume if its provider has unmounted.

The highlight on a new comment is a CSS animation that starts when the card renders, not
when the write completes. A page change before that does not end the animation early.

## Feedback while the reader waits

The control that the reader used shows the progress. There is no separate progress
message on screen.

| Reader's action | What shows |
| --- | --- |
| Opens the discussion | Skeleton cards in place of the comments |
| Changes the page or sort order | The previous comments stay, dimmed. The page number or sort icon turns into the busy mark |
| Presses "Load more replies" or "Try again" | The busy mark joins the button's words |
| Posts, saves or deletes | The busy mark joins the button, and its label names the action, such as "Posting" |

- A page or sort change shows nothing until `--_thread-spool-pending-delay` in
  [theme.css](../../../packages/thread-spool/src/react/ui/styles/theme.css) has passed, so
  a quick load does not flash. The other actions show at once.
- A finished write shows no success message. The changed discussion is the
  confirmation, and a new comment is also announced to screen readers.

## Error recovery

### Requests

Failures stay beside the list, form or action that they belong to, and input is kept.
Each kind of failure has one logger, and rendering a message never logs. See [operation
failures](integration.md#operation-failures) for wording and retries.

### Comments that cannot be drawn

Each comment has its own error boundary. If a comment cannot be drawn, a box replaces
the comment and its replies. The rest of the discussion keeps working. New data for the
comment draws it again.

### Focus and retries

A load or retry button must keep focus while it runs, so it uses `aria-disabled` and not
`disabled`. If the button disappears, focus moves to its replacement or to the first
reply that the load showed. The library moves focus only when the button had it. [Focus
tests](../../../packages/thread-spool/test/behavior/forms.test.tsx) cover these cases.

Loaded comments and unfinished forms stay mounted through a failed refresh. If a page or
sort order that the reader picked fails to load, the comments go, because they belong to
another page. The sort menu and pager stay, so that the reader can pick again.

### Discussion reset

An error outside a single comment reaches the boundary around the discussion. Its reset
refetches the comments and the viewer directly. Invalidation is not enough there,
because the fallback has unmounted the observers that would start the reads.

## Unfinished input

Forms keep their input in React state only. An unmount or reload discards it. The
library does not read or write drafts in browser storage.

- A failed submission or a failed refresh keeps the input.
- A successful submission clears only its own form.
- After a guest posts, the discussion's other forms start from the name that they used.

## Form feedback and submission

### Form selection

Each comment card has at most one open form, and owns which one it is. Forms on
different comments stay open independently. While a form is open, the card's footer
hides Reply, Edit and Delete.

Each opened form is a new instance with fresh input. A form that finishes clears the
card's selection only if it is still the selected instance, so a slow delete cannot
close a newer form.

### Dismissal and focus

- Escape closes a form only when that loses nothing. Otherwise the key reaches the host.
- When Escape closes a form, the form consumes the key, so that a dialog around the
  discussion stays open.
- Cancel discards the input. Nothing can dismiss a form while its write runs.
- A form that closes returns focus to the button that opened it. The footer draws that
  button again, so find the button after the render.
- A completed delete places no focus, because its button can be gone. The host decides
  what follows.
- A failed submission returns focus to the text field, unless the reader has moved it.

A form unmounts in the commit that closes it. Do not leave a hidden, focusable copy, and
do not use a timer to remove one. Reduced motion changes none of these paths.

### The composer at rest

The composer rests as one line unless it has focus, text, a message or open help. When a
press takes the focus, it [stays open until the
release](../../../packages/thread-spool/src/react/ui/forms/layout/useHeldOpen.ts).
Otherwise the comments would move under the pointer and the click would miss.

### Help popover

[`formHelp`](integration.md#configuration) opens in a native `popover`. The browser
supplies its light dismissal and, where supported, opening on hover or focus through
`interestfor`. The library adds no script for browsers without that support. Escape in
the form closes the help first and leaves the form open.

## IDs and accessibility

- A comment card is a `div` with `role="article"`. A real `<article>` would get the
  host's own styles.
- The author's name labels the card and describes its buttons, so that a screen reader
  can tell them apart.
- The card calculates relative times when it renders, and does not update them on a
  timer. Dates are in English and in the reader's time zone.
- A comment counts as edited only when `updatedAt` is a different time from
  `createdAt`, because many databases set both when they create a row.
- A date that cannot be read is shown as the adapter sent it, and the `time` element
  then has no `datetime`.
