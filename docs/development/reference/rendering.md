---
title: Rendering and browser lifecycle
type: reference
---

# Rendering and browser lifecycle

This reference describes SSR, hydration, browser effects, portal lifecycle and draft persistence.
See [integration](integration.md) for provider/config inputs and [styling](styling.md)
for overlay appearance, layout and reduced motion. Related decisions are
[ADR-0005](../decisions/0005-host-integration-and-layering.md),
[ADR-0011](../decisions/0011-internal-cache-and-browser-loading.md),
[ADR-0007](../decisions/0007-styling-and-customization.md) and
[ADR-0010](../decisions/0010-draft-persistence.md).

## Key source modules

- [Cache definitions](../../../packages/thread-spool/src/react/client/queries.ts): internal query keys and root/policy options.
- [Provider](../../../packages/thread-spool/src/react/client/context/ThreadSpoolContext.tsx), [queries](../../../packages/thread-spool/src/react/client/hooks/useCommentsQuery.ts) and [public SSR tests](../../../apps/consumer/tests/package-ssr.mjs): skeleton SSR in both provider modes.
- [DiscussionView](../../../packages/thread-spool/src/react/ui/discussion/DiscussionView.tsx), [form input](../../../packages/thread-spool/src/react/ui/forms/CommentFormInput.tsx), [reply form](../../../packages/thread-spool/src/react/ui/forms/CommentInlineReplyForm.tsx), [edit form](../../../packages/thread-spool/src/react/ui/forms/CommentEditForm.tsx): `useId` and accessibility wiring.
- [Presentation context](../../../packages/thread-spool/src/react/ui/context/PresentationContext.tsx), [InfoButton](../../../packages/thread-spool/src/react/ui/primitives/InfoButton.tsx) and [SlideExpand](../../../packages/thread-spool/src/react/ui/primitives/SlideExpand.tsx): root registration, portals, focus and collapse.
- [Reset hook](../../../packages/thread-spool/src/react/client/hooks/useDiscussionReset.ts): explicit query-family refetch.
- [Submit hook](../../../packages/thread-spool/src/react/client/hooks/useSubmitComment.ts): saved-draft clearing after create.
- [Draft storage](../../../packages/thread-spool/src/react/client/drafts.ts), [input hook](../../../packages/thread-spool/src/react/client/hooks/useCommentInput.ts) and [main form](../../../packages/thread-spool/src/react/ui/forms/CommentForm.tsx): storage and opt-in.
- [Reply list](../../../packages/thread-spool/src/react/ui/comments/thread/CommentReplies.tsx) and [browser checks](../../../apps/consumer/tests/browser/consumer.spec.ts): incremental replies and interactions.

## SSR safety

The built ESM entry imports and renders through `react-dom/server` without DOM
globals or a CSS loader. Browser storage, focus, measurements and animation work
run in effects or event handlers, rather than module evaluation or server render.
The stylesheet is a [separate consumer import](package-delivery.md).
Sign-in redirects and post-login scrolling remain host concerns.

The server renders loading markup and the client fetches on mount.
Matching server/client inputs preserve that path.
Replies use plain markup with incremental loading. Keeping reply cards mounted
avoids the unfinished-form loss caused by remounting virtualized cards.
Reply threads expose a native toggle button in both expanded and collapsed
states, with `aria-expanded` reporting their current state.

## Server rendering and hydration

```tsx
import { ThreadSpool } from "@icouldbreathe/thread-spool";
import "@icouldbreathe/thread-spool/style.css";

<ThreadSpool adapter={adapter} discussionId={slug} sessionKey={sessionKey} />
```

Both [provider modes](integration.md#provider-modes) render a loading skeleton
on the server without invoking the adapter. Comments and viewer policy load
through the adapter in the browser; replies use the existing first-page batcher
and later-page reads. The library owns its cache throughout subsequent mutations,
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

## Portals, IDs and accessibility

`DiscussionView` registers its attached root through presentation context.
`InfoButton` mounts a Floating UI portal only when open and that root exists;
an empty root never falls back to `body`. An observer dismisses an open tooltip
when its trigger gains an inert or `aria-hidden` ancestor. Styling within the
instance is described in [overlay styling](styling.md#overlays-and-layout).

Headings and form/field/description/status relationships use React `useId`.
[Styling checks](../../../packages/thread-spool/test/styling-contract.test.tsx)
exercise distinct IDs and local label/description targets in both provider modes.
When a host renders multiple independent React roots, it owns React's matching
server/client identifier-prefix setup. Collapse marks content `aria-hidden` and
inert, blurs focus inside closing content, and uses React Activity to hide it
after the lifecycle delay. Visual [reduced motion](styling.md#reduced-motion)
does not remove cleanup, focus or mount/unmount paths.

## Error recovery

Comment/reply requests explicitly keep failures in local feedback; mutation
failures keep input intact and display beside their form/action. UI resolves safe
overrides or standard kind messages, with generic contextual text for unknowns.
Client terminal-error effects (including viewer policy) and mutation callbacks log original diagnostics;
message selection and rendering do not log. TanStack manages requested query
cancellation through its supplied signal and restores query state. UI and mutation
handlers do not classify cancellation by error name: an adapter independently
rejecting with `AbortError` is an ordinary failure with generic feedback and
original diagnostics. Mutation hooks do not initiate cancellation.
See [operation failures](integration.md#operation-failures).

Reply errors include a local retry button. Initial-load and refresh failures
refetch the reply query; failed incremental loads retry the missing next page.
Previously loaded replies remain mounted, and retry is disabled while fetching.

After a successful inline reply, the submitted input is cleared and further
input/submission stays disabled during the brief success message. Cancelling or
unmounting the form cancels its delayed success callback.
Hiding and reopening a discussion resumes the success state without leaving the
reply form disabled indefinitely.

`DiscussionView` handles actual render exceptions with generic feedback, logs
the original exception and delegates reset to the client hook
`useDiscussionReset`. Reset directly refetches comments/replies for the discussion
and viewer policy for the session. Fallback content has unmounted the observers;
observer-dependent invalidation alone would not start the needed fetch.

## Draft persistence

The main comment form opts into saving input and guest display name in browser
`localStorage`. Reply/edit forms do not opt in. The host's `draftsEnabled`
configuration defaults to true and can disable persistence. Keys are
`thread-spool:draft:<discussionId>`, scoped by discussion rather than user.
Input can survive sign-in and remains until cleared in that browser.

The input hook restores in an effect before enabling writes. Saved text is
bounded by `maxCommentLength` when written; successful create submissions
(including inline replies) clear the discussion's saved draft through the shared
submit hook.
Disabled storage, SSR, missing browser globals, blocked/quota-failing access and
corrupt records degrade to ordinary in-memory form use. These helpers are
internal; there is no public storage adapter.
