---
title: Rendering and browser lifecycle
type: reference
---

# Rendering and browser lifecycle

This reference describes SSR, hydration, browser effects, accessibility and unfinished input.
See [integration](integration.md) for provider/config inputs and [styling](styling.md)
for appearance, layout and reduced motion. Related decisions are
[ADR-0014](../decisions/0014-host-integration-and-layering.md),
[ADR-0011](../decisions/0011-internal-cache-and-browser-loading.md),
[ADR-0023](../decisions/0023-theme-tokens-colour-schemes-and-avatar-shades.md) and
[ADR-0012](../decisions/0012-in-memory-comment-input.md).

## Key source modules

- [Cache definitions](../../../packages/thread-spool/src/react/client/queries.ts): internal query keys and root/viewer options.
- [Provider](../../../packages/thread-spool/src/react/ThreadSpoolProvider.tsx), [root queries](../../../packages/thread-spool/src/react/client/hooks/useRootComments.ts), [reply collections](../../../packages/thread-spool/src/react/client/hooks/useReplies.ts) and [public SSR tests](../../../apps/consumer/tests/package-ssr.mjs): skeleton SSR in both provider modes.
- [Discussion assembly](../../../packages/thread-spool/src/react/ui/discussion/Discussion.tsx), [form layout](../../../packages/thread-spool/src/react/ui/forms/layout/CommentFormLayout.tsx), [root comment view](../../../packages/thread-spool/src/react/ui/forms/create/RootCommentFormView.tsx), [reply view](../../../packages/thread-spool/src/react/ui/forms/create/ReplyFormView.tsx), [edit view](../../../packages/thread-spool/src/react/ui/forms/edit/EditFormView.tsx): `useId` and accessibility wiring.
- [Presentation context](../../../packages/thread-spool/src/react/ui/context/PresentationContext.tsx): overrides.
- [Comment card](../../../packages/thread-spool/src/react/ui/comments/card/CommentCard.tsx), [reply form](../../../packages/thread-spool/src/react/ui/forms/create/ReplyForm.tsx) and [edit form](../../../packages/thread-spool/src/react/ui/forms/edit/EditForm.tsx): per-card form selection and instance identity, with focus on mount in their [reply view](../../../packages/thread-spool/src/react/ui/forms/create/ReplyFormView.tsx) and [edit view](../../../packages/thread-spool/src/react/ui/forms/edit/EditFormView.tsx).
- [Reset hook](../../../packages/thread-spool/src/react/client/hooks/useDiscussionReset.ts): explicit query-family refetch.
- [Submit hook](../../../packages/thread-spool/src/react/client/hooks/useSubmitComment.ts): create submissions and query invalidation.
- [Input hook](../../../packages/thread-spool/src/react/ui/forms/layout/useCommentInput.ts), [form hook](../../../packages/thread-spool/src/react/ui/forms/create/useCreateForm.ts) and [edit hook](../../../packages/thread-spool/src/react/ui/forms/edit/useEditForm.ts): local input, validation and form feedback.
- [Thread node](../../../packages/thread-spool/src/react/ui/comments/thread/ThreadNode.tsx): per-node render-error boundary.
- [Reply list](../../../packages/thread-spool/src/react/ui/comments/thread/Replies.tsx) and [browser checks](../../../apps/consumer/tests/browser/discussion.spec.ts): incremental replies and interactions.

## SSR safety

The built ESM entry imports and renders through `react-dom/server` without DOM
globals or a CSS loader. Focus and animation work run in effects or event handlers,
rather than module evaluation or server render. The library performs no layout
measurement. Thread lines are CSS drawn from server markup, so a server-rendered
discussion shows them without a mount pass; their pointer corridors are inert
until hydration. Forms do not use browser storage.
The stylesheet is a [separate consumer import](package-delivery.md).
Sign-in redirects and post-login scrolling remain host concerns.

The server renders loading markup and the client fetches on mount.
Matching server/client inputs preserve that path.
Replies use plain markup with incremental loading. Keeping reply cards mounted
avoids the unfinished-form loss caused by remounting virtualized cards.
Once at least one reply is loaded, reply threads expose a native toggle button
in both expanded and collapsed states, with `aria-expanded` reporting their
current state. An unread branch with no preview items initially exposes only
Load more replies.

## Server rendering and hydration

```tsx
import { ThreadSpool } from "@icouldbreathe/thread-spool";
import "@icouldbreathe/thread-spool/style.css";

<ThreadSpool adapter={adapter} discussionId={slug} session={session} />
```

Both [provider modes](integration.md#provider-modes) render a loading skeleton
on the server without invoking the adapter. Comments and the viewer load
through the adapter in the browser; direct previews arrive with roots and
parent reads follow explicit interest. The library owns its cache throughout subsequent mutations,
refresh and error recovery.

Use matching discussion, session/viewer, configuration and presentation inputs
for the server and initial browser render. Hydrate the server markup through
the host framework's normal React integration. There is no package prefetch,
initial-state, cache-injection or cache-hydration API. Content SSR is deferred;
clients that do not run JavaScript receive the skeleton rather than comments.

The [hydration checks](../../../packages/thread-spool/test/hydration.test.tsx)
hydrate both provider modes with pending browser reads, verify matching skeleton
markup and no recoverable hydration errors, then verify loaded roots and replies.
The [public SSR check](../../../apps/consumer/tests/package-ssr.mjs) additionally
checks the built package without browser globals or a CSS loader.

## IDs and accessibility

The internal `Discussion` component labels its section “Comments”. Form/field/description/status
relationships use React `useId`.
[Styling checks](../../../packages/thread-spool/test/styling-contract.test.tsx)
exercise distinct IDs and local label/description targets in both provider modes.
When a host renders multiple independent React roots, it owns React's matching
server/client identifier-prefix setup. Inline forms and status messages render
conditionally: closing one unmounts it in the same commit, so nothing stays
`aria-hidden`, inert or focusable behind a closed surface, and no timer decides
when it goes. Visual [reduced motion](styling.md#reduced-motion) does not change
cleanup, focus or mount/unmount paths.

Each comment card has `role="article"`, named by its author's name, rather than
an `<article>` element, so host styles for articles don't reach it. Its Reply, Edit
and Delete buttons are described by that name too. The footer gives the comment's
time in a `<time datetime>` element. Under a minute it reads "a moment ago", then
whole minutes and hours. From a day on it shows a short date, with the year when
that isn't the current one. Times ahead of the reader's clock read as "a moment
ago". The displayed time is the edit time for an edited comment, and the tooltip
gives the edit and posting times in full. Relative times are worked out when the
card renders and do not tick on their own. Dates and the tooltip are always in
English, like the rest of the interface, while the reader's time zone still
applies. Short dates reuse formatters made on first use, so a changed time zone
reaches them on reload.

## Error recovery

Comment/reply requests explicitly keep failures in local feedback; mutation
failures keep input intact and display beside their form/action. UI resolves safe
overrides or standard error-code messages, with generic contextual text for unknowns.
Root/reply terminal-error effects and mutation callbacks log original diagnostics.
The provider's internal query cache reports each terminal viewer request
failure once, after retries, regardless of observer count. New observers do not
report cached failures again; a subsequent failed request produces a new diagnostic.
Independent providers report their own requests. Message selection and rendering
do not log. TanStack manages requested query
cancellation through its supplied signal and restores query state. UI and mutation
handlers do not classify cancellation by error name: an adapter independently
rejecting with `AbortError` is an ordinary failure with generic feedback and
original diagnostics. Mutation hooks do not initiate cancellation.
See [operation failures](integration.md#operation-failures).

Each thread node has its own render-error boundary. A comment that cannot be
drawn, such as one an unvalidated adapter sent malformed, is replaced by a box in
its row, and the thread's lines continue past it. The node's replies go with it.
The rest of the discussion keeps working, the error is logged, and new data for
the node, as from a refetch, draws it again. Errors outside a node still reach the
discussion's boundary.

Reply failures retain previews/loaded siblings and expose a local retry button.
While a load or retry runs, its button is marked `aria-disabled` rather than
natively disabled, so it keeps focus. When the focused button is replaced, focus
moves to the load-more or retry button now in the row; when the last load removes
the row, it moves to the first reply that load showed, which is focusable only
until focus leaves it. A load started without focus on its button places none.
Over a root list already shown, a failed refresh's Try again keeps focus while it
runs and if it fails again. Retrying a first load or a picked page that failed
shows the skeleton or the previous page in place of the button; if it fails again,
the new Try again takes the focus the old one held, unless the reader has moved
focus elsewhere. A successful root retry places none.
Retry preserves the unfulfilled reveal target. A known unusable continuation
permits one automatic restart/resume before ordinary local failure feedback.
Loaded cards and unfinished forms remain mounted during background failures;
a confirmed removal still removes its branch. Stable IDs, component types and
parent paths preserve surviving forms through preview/query handoff and edits.

After a successful inline reply, the submitted input is cleared and the form
closes in the same commit as the write: the reply in place is the confirmation,
so no success message dwells and no callback outlives the form. A write that
resolves while the discussion is hidden still completes when it is shown again.

The internal `Discussion` component handles actual render exceptions with generic feedback, logs
the original exception and delegates reset to the client hook
`useDiscussionReset(discussionId)`. The reset hook consumes session and query
context independently of the discussion identity and interaction providers. Reset directly refetches comments/replies for the discussion
and the viewer for the session and discussion. Fallback content has unmounted the observers;
observer-dependent invalidation alone would not start the needed fetch.

## Discussion identity

`ThreadSpool` keys its state-owning `Discussion` component by discussionId, below
its stable presentation and client providers. Presentation supplies configuration;
the keyed discussion owns all local UI state and the render-error boundary. Changing A to B and back to A creates fresh forms, page/sort,
actions, reply expansion and error-boundary state. A same-ID host remount also
starts fresh; ordinary same-ID rerenders and host hiding that preserves the
subtree keep state. Host unmounting ends it.

The host owns whole-discussion hiding, including any explicit Activity boundary.
The library renders the comment form and threads without a whole-discussion
collapse control. Reply toggles and form/status rendering remain local; no
component adds an implicit Activity boundary.

Replacement unsubscribes that section's query observers without clearing the
provider cache or broadly cancelling reads. Compatible reads continue for other
observers. TanStack owns cancellation when the final observer leaves. Parent reads belong to their query collection rather than a per-section batcher.
One section leaving cannot cancel a compatible read still needed by another.

## Reply visibility and shared reads

Each parent uses an infinite query scoped by discussion, parent and fetch size.
Root previews remain in their containing response. They never seed the parent
query, and their continuation never starts it. Expansion starts from the
beginning, retains fallback while coverage is insufficient, then replaces the
preview with the independent query prefix. Every slice uses the configured
fetch limit. A reveal action shows cached coverage or requests one slice;
short/empty progressing slices need not fill its target.

Fetched data can be shared while each hook instance owns visible count, pending
target and feedback. A sibling read does not reveal its suffix here. Satisfied
shared coverage clears obsolete local failure feedback without changing reveal
intent. Collapse keeps cards/forms in a hidden subtree and disconnects branch
subscriptions, including descendants, to defer background reads. Reopening
uses normal freshness rules. Rendering a preview or unopened nested branch
never starts a parent read.

After the final subscription leaves, normal five-minute browser retention
applies. Active collections do not fetch merely because time passes. A host
Activity can disconnect effects/subscriptions while preserving reveal intent;
if cache expires, reopening starts a new first slice without reconstructing
later slices automatically. Retention and freshness are distinct.

Refresh replays the loaded prefix sequentially using fresh continuations.
Joining an existing refresh does not prove a requested next slice was appended;
reveal rechecks coverage. Local cancellation does not broadly clear or cancel
provider data. Comment invalidation spans the original discussion and leaves
the viewer and other discussions alone.

## Pending operations and local effects

Each provider fixes its adapter for its lifetime. Create, edit and delete
submissions capture discussion, parent/comment IDs, submitted input and original
callbacks. TanStack supplies the original mutation client to the success handler,
which invalidates the original discussion and awaits the active collections'
refresh before local completion, so a form completes once the discussion shows
the write rather than leaving a silent gap. Invalidation settles without
throwing, so a failed refresh still completes a persisted write. No submission carries a cache
or adapter, and no completion reads a replacement provider. A started write can
finish after navigation or unmount. Success invalidates all comment collections of the original discussion; it cannot target a
replacement provider or a newly selected discussion. Other observers of the
original data can receive refreshed canonical content.

Offline-paused writes on a fully unmounted provider's client do not automatically
resume on reconnect: TanStack disconnects that client's online subscription.
Original ownership when resumed is preserved; automatic recovery after provider
removal is not provided.

Local completion updates only its originating React state owners. A keyed
replacement has different setters, so old completion cannot clear its input,
close its action, navigate, highlight or show feedback there—even if the new
section uses the same discussion ID. Hidden Activity state still receives its
own completion and shows the outcome on reopening. Mutation observer subscription
is not used as a lifecycle test.

Success timers run in React effects with cleanup; mutation callbacks
do not start timers or manipulate DOM. A new comment's highlight is a CSS
animation on its card, which starts when the card renders, not when the write
completes, so a page change on the way to it does not use up the highlight. The
card reports the animation's end or cancellation and the highlight is removed
then; under reduced motion the animation is not declared and there is no
highlight. Hidden effects resume on reopening, while
unmounted owners cannot start new local work. Write failures keep original
input/diagnostics without adding feedback to a replacement. Writes remain
uncancelled and are never automatically replayed.

## Unfinished input

Main-comment, reply and edit forms keep unfinished input in local React state.
Actual unmounting or browser reload discards unfinished changes. Edit forms start
from the comment's source and author display name; fresh main/reply forms start
with empty text. Guest names are local form input, not saved browser preferences.
Once a guest has posted, the discussion remembers that name and the main and reply
forms show it until the guest types another; typing in one form changes no other.
The remembered name lasts as long as the discussion is shown.

There are no browser draft reads, writes or submission-time deletions, and no
persistence configuration. Legacy saved entries are left untouched and ignored.
`CommentCreateDraft` and `CommentUpdateDraft` still describe adapter submission
payloads; they are unrelated to browser persistence.

Recoverable submission failures retain current input. Successful main/reply
submission clears the submitted text, and replying does not clear independently
typed main-form input. Existing guest-name and viewer validation remains in use.

Local identity reset and original-operation completion are described above.
Cached-content recovery now preserves surviving forms during root/reply refresh
failures. The historical problem and rationale are in
[issue #28](https://github.com/icouldbreathe/thread-spool/issues/28).

## Form feedback and submission

Each comment card owns its inline reply/edit/delete selection in local React state, independently
of the root comment form. Forms on different comments stay open at once and keep their own
input; a card has at most one open. While it is open the card's footer shows only the
time, without Reply, Edit or Delete, so moving to another form on that comment goes
through Cancel or a commit first ([ADR-0019](../decisions/0019-inline-forms-footer-actions-and-dismissal.md)).
The edit form stands where the comment's text was; reply and delete forms follow the
footer. Closing or submitting one
comment's form does not close another comment's form, and selection changes reach no other
card, so the discussion interaction context carries only highlights,
`onCommentCreated`, `onHighlightShown` and `onHighlightEnd`. That context coordinates highlights and returning newest-first root
submissions to page one. Discussion identity is provided separately to client
queries/mutations.

Closing supplies the captured selection, and the card clears it only when it is still the
same form instance, so an older delete completion cannot close a newer form on that
comment.

With [`formHelp`](integration.md#configuration), a form with a writing line
carries a button that opens a native `popover`. A press opens it, and a second
press leaves it open; Escape or a press elsewhere closes it. While it is open,
Escape pressed in its form closes only the help: the form stays, and neither the
host nor a dialog around the discussion gets the key. The help also closes when
focus moves out of its form. Pressing the button leaves focus where it was, and
the composer stays open while its help does. The open help is next in the tab
order after its button, so a keyboard can reach it and scroll it.

The button also names the popover in `interestfor`. Where the browser supports
interest invokers, resting a pointer on the button or reaching it by keyboard
opens the help, which closes again once the pointer or focus has left, unless the
button was pressed. Other browsers open it by a press alone; no script stands in.

Delete asks before it writes: it opens a form headed by the question "Delete this
comment?" and holding only Cancel and the commit button, with focus on Cancel. The adapter
is called on confirmation alone. A failure shows under the question and the same button
retries; Cancel or Escape drops it with the form. While the delete runs, both buttons are
disabled and Escape is ignored.

Cancel discards what the form holds. Escape closes a form only when that loses
nothing: a reply with no text and no name in its name field, an edit whose text still
matches the comment, or the delete confirmation. A signed-in viewer's reply has no name
field, so a name typed before sign-in does not keep it open. A form that closes this way
consumes the key, so a dialog around the discussion stays open. Otherwise, and while a
submit or delete is in flight, Escape does nothing to the form and the key reaches the
host; a host that unmounts the discussion on it discards unfinished writing. In a writing
line, Ctrl+Enter (Cmd+Enter on macOS) submits through the commit button, and only while
that button is enabled.

A failed submit returns focus to the writing line, which lost it when the form's
controls were disabled; focus the reader has since moved elsewhere stays there. The
root comment form places no focus after a successful submit.

Cancel, Escape and a completed edit or reply close the form and return focus to the Reply,
Edit or Delete button the footer renders again, which is a new node rather than the one that
opened the form. A completed deletion places no focus itself: that button may no longer
exist, so the host decides what follows.

Each explicitly opened reply/edit form has its own instance identity and keyed
subtree, mounted only while it is selected. Reopening or switching away and back
creates fresh input and submission feedback. A previous instance's completion
cannot clear, disable or close the new form. Ordinary rerenders and Activity
hiding preserve the same form instance and its work.

The composer places session-driven auth controls beside the root comment form,
separately from draft/submission handling. The form hook reads the viewer for
author/guest validation, while the root comment view accepts a header slot and
guest-field flag without auth callbacks. Auth flows and session updates remain
host-owned. The reply form uses the same hook, and the root comment, reply and edit
forms each draw from a props-only view that needs no providers.

Main, reply and edit forms share the comment-text field; main and reply forms also
share the guest-name field. Each retains separate input and submission state. Labels and optional count/status descriptions
remain local to each form. A value at the configured maximum length is valid;
length counters do not mark it invalid. Submission failures remain form feedback.

Each form blocks submission and disables editable fields while a write is pending,
marks itself busy for assistive technology, and carries the pending state in its
commit button, whose label becomes the verb in progress (Post/Posting,
Reply/Replying, Save/Saving). Only failures occupy a message row; they stay until
the reader edits the field. A completed write closes a reply or edit form on the
tick its promise resolves, and runs the close callback the parent last rendered,
so a rerender during the write cannot run a stale handler.
