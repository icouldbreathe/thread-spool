---
title: Host integration
type: reference
---

# Host integration

This reference describes the adapter, host session signals, provider modes and configuration.
See [comment behavior](comment-model.md), [rendering](rendering.md) and
[customization](styling.md). [ADR-0014](../decisions/0014-host-integration-and-layering.md)
records the host boundary.

## Key source modules

- [Adapter types](../../../packages/thread-spool/src/core/adapter.ts): `ThreadSpoolAdapter` and input types.
- [Operation-error normalizer](../../../packages/thread-spool/src/transport/httpErrors.ts): shared status defaults and diagnostic cause preservation.
- [Response schemas](../../../packages/thread-spool/src/schema.ts) and [adapter wrapper](../../../packages/thread-spool/src/core/validateAdapter.ts): optional runtime validation of canonical results.
- [Provider](../../../packages/thread-spool/src/react/ThreadSpoolProvider.tsx), [query provider](../../../packages/thread-spool/src/react/client/context/QueryProvider.tsx) and [ThreadSpool](../../../packages/thread-spool/src/react/ThreadSpool.tsx): props and provider selection.
- [Configuration context](../../../packages/thread-spool/src/react/client/context/ThreadSpoolConfigContext.tsx), [config](../../../packages/thread-spool/src/core/config.ts), [defaults](../../../packages/thread-spool/src/core/defaults.ts) and [session](../../../packages/thread-spool/src/core/session.ts): config and session UI.
- [Session context](../../../packages/thread-spool/src/react/client/context/SessionContext.tsx) and [viewer query](../../../packages/thread-spool/src/react/client/hooks/useViewer.ts): session-key scoping.
- [Composer](../../../packages/thread-spool/src/react/ui/forms/Composer.tsx), [auth controls](../../../packages/thread-spool/src/react/ui/session/SessionControls.tsx), [root comment form](../../../packages/thread-spool/src/react/ui/forms/create/RootCommentForm.tsx), [root comment view](../../../packages/thread-spool/src/react/ui/forms/create/RootCommentFormView.tsx), [reply view](../../../packages/thread-spool/src/react/ui/forms/create/ReplyFormView.tsx), [form hook](../../../packages/thread-spool/src/react/ui/forms/create/useCreateForm.ts) and [input hook](../../../packages/thread-spool/src/react/ui/forms/layout/useCommentInput.ts): authentication UI and validation.
- [Errors](../../../packages/thread-spool/src/core/errors.ts) and [exports](../../../packages/thread-spool/src/index.ts): public failure contract and export surface.

## Thread Spool Adapter

```ts
export interface ThreadSpoolAdapter {
  getRoots(params: RootsParams): Promise<RootPage>;
  getReplies(params: RepliesParams): Promise<ReplySlice>;
  create(params: CreateCommentParams): Promise<CreatedComment>;
  update(params: UpdateCommentParams): Promise<UpdatedComment>;
  delete(params: DeleteCommentParams): Promise<void>;
  getViewer(params: ViewerParams): Promise<Viewer>;
}
```

`getViewer` takes the discussion ID and an abort signal, and answers who the viewer
is to the comment backend and what they may do in that discussion: an account `id`
(`null` when signed out), `permissions` to comment, reply, and edit or delete their
own or any comment, and optional `limits` in seconds on the own permissions. The
discussion ID is there because a person may moderate one discussion and not another.
The adapter is host code, so a host whose session token already carries the answer
can resolve it without a network request. See
[viewer permissions](comment-model.md#viewer-permissions-and-affordances).

`UpdateCommentParams` and `DeleteCommentParams` contain discussion ID and comment
ID, for a backend that stores comments by discussion. Both come from the browser,
so a server checks that the comment belongs to that discussion.

`RootsParams` contains discussion ID, sort, one-based page, root limit,
preview limit and optional abort signal. `RepliesParams` contains discussion
ID, parent ID, limit, optional continuation and optional signal. Root results
contain optional `totalRootCount` and required `hasNextPage`; no `totalPages`
is returned. See [collection behavior](comment-model.md#bounded-collections-and-navigation).

Continuations belong to their discussion, parent and ordering. Omission starts
independently; null in a response means complete. Repeated valid tokens are safe
to read. Changing a logical limit must preserve the position, including any
unreturned native-batch remainder. Adapters own pagination translation, token
lifetime and concurrent-change guarantees and document those guarantees. The
library does not infer completion from counts or short slices, require native
cursors/snapshots, or repair undetected offset shifts. Unsupported sorts must
be rejected, rather than silently mapped to another order.

Each logical read succeeds completely or rejects; required preview-call failures
cannot become intentional empty results. Forward abort signals where supported.
One logical read does not imply one transport/database operation. Writes take
canonical drafts and keep backend authority. `create` resolves with
`CreatedComment` and `update` with `UpdatedComment`; each is `{ comment }`, the
comment as the write saved it, built from the write's own response. It is a
`Comment`, not a `CommentView`, so no reply count or follow-up read is needed.
`delete` resolves with nothing. The comment is a stand-in for what the reader just
did: the discussion shows it only until its collections include the comment, and
what they return wins. A result without a `comment` does not fail the write; the
discussion shows the comment once it refetches. The library does not check the
comment it is given: one it cannot draw is replaced by a box in its place (see
[error recovery](rendering.md#error-recovery)), and `validateThreadSpoolAdapter`
reports a malformed one while the adapter is being built.
Resolve once the write is persisted, so a failed follow-up read is not reported
as a failed write. A comment held for approval is not modeled: the contract has no
way to say a saved comment is not yet visible to readers.

## Runtime response validation

Canonical data models are defined by schemas in `core/models/`; model types are
inferred using `z.output`. Optional schema fields permit omission or explicit
`undefined`, reflected in inferred types even with `exactOptionalPropertyTypes`.
Creation/update drafts and the author variants are also schema-defined models.
Adapter interfaces, operation parameter objects and configuration remain
handwritten contracts in named core modules. Internal
consumers use type-only model imports. The type export index aggregates both
groups without loading the schema implementation into the UI runtime.

Adapters can import optional result validators from
`@icouldbreathe/thread-spool/schema`: `commentViewSchema`, `commentNodeSchema`,
`replySliceSchema`, `rootPageSchema` and `viewerSchema`.
Calling `.parse(unknownResponse)` returns the corresponding public type or throws
on malformed data; `.safeParse(...)` exposes a validation result instead.

The Zod schemas validate nonempty strings, parseable timestamps, nonnegative safe
integer counts, positive page numbers and the required discriminated shapes.
They strip unknown object fields, preserve optional root totals and distinguish
unread (`null`) replies from fetched empty slices. They do not enforce backend
permissions, content-length policy, cursor progression or pagination completeness.

The tree schemas are recursive and impose no fixed nesting-depth policy.
Adapters construct preview size and nesting according to the
[bounded-preview contract](comment-model.md#bounded-collections-and-navigation);
the schemas do not enforce that response budget. `maxReplyDepth`
controls presentation independently of response validation.

```ts
import { rootPageSchema } from "@icouldbreathe/thread-spool/schema";

const page = rootPageSchema.parse(await readBackendPage());
```

`validateThreadSpoolAdapter` from the same entry applies those schemas to a whole
adapter, so its methods need not call them. It is meant for building and testing an
adapter: by default the discussion takes results as typed and shows what it can,
while the wrapper reports anything malformed. Wrapping only in development keeps
Zod out of production bundles:

```ts
import { validateThreadSpoolAdapter } from "@icouldbreathe/thread-spool/schema";

const backend = createBackendAdapter();
const adapter = import.meta.env.DEV ? validateThreadSpoolAdapter(backend) : backend;
```

It validates the results of `getRoots`, `getReplies`, `getViewer`, `create` and
`update`, removing unknown fields from well-formed ones. A malformed read rejects
with an ordinary `Error` whose `cause` is the schema error, so it is not retried
and the discussion logs it with the read's failure. A malformed create or update
result is logged with `console.error` and passed on unchanged: the write is already
saved, and failing it would report a saved comment as not posted. `delete` passes
through. Wrap once and keep the result stable, like any adapter.

## Server checks

A backend with its own server can use the same entry on the writes it receives.
`commentCreateDraftSchema` and `commentUpdateDraftSchema` decode the drafts and
remove unknown fields. They check shape only: length limits, text that is only
whitespace, accepted MIME types and whether guests may post stay the server's
to decide.

`getCommentAffordances(comment, viewer, now?)` is the rule the discussion uses to
show Edit, Delete and Reply. It reads the comment's author type and account ID and its
creation time, so a server can apply it to what it has stored:

```ts
import { commentUpdateDraftSchema, getCommentAffordances } from "@icouldbreathe/thread-spool/schema";

const draft = commentUpdateDraftSchema.parse(await readRequestBody());
if (!getCommentAffordances(storedComment, viewerForRequester).canEdit) {
  return new Response(null, { status: 403 });
}
```

Build the viewer from the server's own session, never from the request.

## Operation failures

Core exports `ThreadSpoolError`, `ThreadSpoolErrorCode`, `ThreadSpoolErrorOptions` and
`isThreadSpoolErrorCode`. The guard narrows unknown values to the recognized shared
failure meanings; it does not translate backend codes or establish that a message
is safe to display.
Adapters map recognized backend failures to these framework-neutral meanings:

| Code                   | Meaning                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------- |
| `unauthenticated`      | Sign-in is required.                                                                   |
| `forbidden`            | The current viewer lacks permission.                                                   |
| `invalid-input`        | The submitted input was rejected.                                                      |
| `not-found`            | The requested comment/discussion could not be found.                                   |
| `rate-limited`         | Too many requests were made.                                                           |
| `unavailable`          | A connection/service failure prevents confirming completion.                           |
| `invalid-continuation` | The adapter knows that a reply position cannot be used; branch recovery restarts once. |

```ts
import { ThreadSpoolError } from "@icouldbreathe/thread-spool";

throw new ThreadSpoolError("invalid-input", {
  userMessage: "Comments cannot exceed 500 characters.",
  cause: backendError,
});
```

`userMessage` is optional, safe display text. Hosts may translate it in their
adapter using the active language; it is a string snapshot, not a reactive
translation callback. Without an override, UI owns standard wording for each
code. Unknown errors receive the display site's generic fallback; raw messages
and causes are never displayed. Original failures are logged to the console by
client handlers and the render boundary. Internal code can use the same meanings;
unexpected failures remain ordinary errors.

`normalizeThreadSpoolError(cause, { code?, status?, userMessage? })` is an optional
shared adapter helper. It preserves an existing `ThreadSpoolError` unchanged;
otherwise an explicit recognized code takes precedence over HTTP defaults.
Statuses 400/422 map to `invalid-input`, 401 to `unauthenticated`, 403 to
`forbidden`, 404 to `not-found`, 429 to `rate-limited`, and 500–599 to
`unavailable`. An adapter can explicitly pass status zero when no response was
received. The helper does not infer connectivity failures from `TypeError` or
inspect backend payloads.

For unrecognized failures, an existing `Error` is returned unchanged; other
causes are wrapped in an ordinary `Error`. Newly created errors preserve the
original cause. Display text is used only when explicitly supplied through
`userMessage`; a raw cause's `message` or `code` fields are never interpreted.
Response decoding and signal checks stay in the transport, including a check
after asynchronous error-body parsing so cancellation preserves its reason.

```ts
import { normalizeThreadSpoolError } from "@icouldbreathe/thread-spool";

throw normalizeThreadSpoolError(backendError, {
  code: classifyBackendFailure(backendError),
  status: response.status,
});
```

Backend-specific distinctions stay adapter-owned: a character-limit rejection
can map to `invalid-input` with precise text, and known temporary database
unavailability can map to `unavailable`. Preserve the original failure in `cause`;
do not parse it in UI or create a shared error code for every backend distinction. Unexpected
database/integration bugs remain unknown errors.

Pass query signals through to the underlying transport; TanStack owns requested
query cancellation. An independent `AbortError` is not automatically silent.

The internal query client retries only `unavailable` reads, at most
twice. Create/edit/delete explicitly disable automatic retry;
a failed write may already have reached the server. Request failures stay local
to lists, replies, forms or actions.
Viewer-query failures also stay local. Each provider's internal query cache logs
the original diagnostic once per terminal viewer-request failure, after retries;
mounting another observer does not report a cached failure again. They add no
banner. The comment form and Reply stay offered, and Edit and Delete stay hidden,
as while the viewer loads.
Authentication/session recovery remains host-owned.

## Provider and section props

```ts
export interface ThreadSpoolSession {
  sessionKey: string | null;
  user: ThreadSpoolUser | null;
  onSignIn?: () => void | Promise<void>;
  onSignOut?: () => void | Promise<void>;
}

export interface ThreadSpoolProviderProps {
  children?: ReactNode;
  adapter: ThreadSpoolAdapter;
  session?: ThreadSpoolSession;
  config?: ThreadSpoolConfig;
}

interface DiscussionPresentationProps {
  discussionId: string;
  discussionOwnerId?: string;
  locked?: boolean;
  classNames?: ThreadSpoolClassNames;
  components?: ThreadSpoolComponents;
}

export type ThreadSpoolProps = DiscussionPresentationProps &
  (
    | Omit<ThreadSpoolProviderProps, "children">
    | { adapter?: never; session?: never; config?: never }
  );
```

`classNames` and `components` are presentation props available in both integration
modes. Their types belong to the UI layer and are exported by the package; they
do not extend `ThreadSpoolConfig` or `ThreadSpoolProviderProps`. See the
[styling reference](styling.md#theme-and-customization) for their ownership
and forwarding requirements.

`locked` says that a discussion takes no new comments, and is open when omitted.
It is the host's to decide, per discussion, and works in both integration modes.
See [locked discussions](comment-model.md#locked-discussions).

Both integration modes accept the same optional session object. Omitting it supplies
`{ sessionKey: null, user: null }`, with no auth callbacks. A supplied object must
include both fields. Replace the object when its values change; session updates do
not remount the provider or discard local form input. Session context observes object
identity: reuse the object while its values are unchanged (for example, with host-side
`useMemo`) to avoid unnecessary session-consumer renders. A fresh inline object is
valid, but notifies consumers on every host render.

In self-contained mode, `adapter` is required and `session`/`config` are optional.
In surrounding-provider mode, session and configuration belong to that provider;
passing them directly to `ThreadSpool` is rejected by the public props type and
throws a diagnostic for untyped callers rather than silently ignoring them.

The host changes `session.sessionKey` on sign-in, sign-out, refresh or capability changes.
It selects the session's viewer query rather than invalidating every viewer entry;
a still-fresh cached key can be reused. Use a new key when a fresh viewer is required.
Comment query keys remain viewer-independent. See
[viewer caching](comment-model.md#viewer-permissions-and-affordances) for freshness behavior.

`onSignIn` is a generic UI callback. OAuth, OTP, redirects, session types, and
tokens remain host or adapter concerns.

`allowAnonymous` is an optional `ThreadSpoolConfig` UI setting that defaults to
`false`. Hosts explicitly enable guest submission. The backend remains
authoritative for every submission and may reject an otherwise visible guest form.

Root query identity includes discussion, sort, page, root limit and preview limit.
Reply identity includes discussion, parent and fetch size; reveal increment is
local visibility, not server-data identity. Sections sharing compatible
entries still own their input, navigation, expansion/revealed depth and local
submission/action feedback independently. Shared reads are released by observer
unsubscription; local teardown does not clear or broadly cancel provider data.

Changing discussionId replaces the section's local interaction/UI subtree while
retaining this provider's cache. Returning to a prior discussion starts fresh
local input/action/navigation state and can reuse correctly scoped cached data.
A started write retains its original operation scope through completion. It may
refresh that original discussion's shared data, but cannot apply UI effects to
a replacement section or invalidate a new backend provider. See
[discussion identity and pending operations](rendering.md#discussion-identity).

## Public context access

The package exports context helpers for host components rendered beneath a
`ThreadSpoolProvider`:

| Export                    | Contract                                                      |
| ------------------------- | ------------------------------------------------------------- |
| `useThreadSpoolConfig()`  | Returns `Required<ThreadSpoolConfig>` with defaults resolved. |
| `useThreadSpoolAdapter()` | Returns the provider's exact `ThreadSpoolAdapter` instance.   |
| `useThreadSpoolSession()` | Returns the current `ThreadSpoolSession`.                     |

`ThreadSpoolSession` is defined in [core/session.ts](../../../packages/thread-spool/src/core/session.ts) and contains `sessionKey: string | null`,
`user: ThreadSpoolUser | null`, and optional `onSignIn`/`onSignOut` callbacks
returning `void` or `Promise<void>`. These hooks throw when their required context
is absent. They expose configuration, adapter and session values, without
exposing the internal query client or viewer query.

`ThreadSpoolAdapterProvider` is also exported as a lower-level composition
primitive with required `adapter: ThreadSpoolAdapter` and `children: ReactNode`
props. It supplies only the adapter context and requires the same adapter
instance throughout its mounted lifetime; replace its React key to change it.
It does not establish configuration, session or query-cache context, so it is
not a substitute for `ThreadSpoolProvider` when rendering a discussion. Use the
[provider modes](#provider-modes) for complete integration.

## Authentication

The host owns
OAuth, OTP, redirects, and session handling. The package supports three generic
states:

| State                   | UI behavior                                                                                                                                                                                                 |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authenticated           | Show user identity, allow posting and editing according to the viewer's permissions, offer host-provided sign-out action.                                                                                                 |
| Anonymous allowed       | Show name input and allow posting without an auth action.                                                                                                                                                   |
| Authentication required | The writing line and name field are disabled and the writing line reads "Sign in to post"; guest validation rejects submission with a sign-in message; a supplied `onSignIn` adds a generic sign-in button. |

`session.user` controls displayed sign-in state, and is who the host's identity
provider says is signed in; the adapter's viewer controls what is offered: the comment
form, Reply, Edit and Delete. OAuth and OTP remain host implementation details.

See [viewer permissions](comment-model.md#viewer-permissions-and-affordances) for
backend authority and the affordances.

## Configuration

Provider configuration supplies package behavior independently of host config:

```ts
export interface IdentityProviderDetails {
  label: string;
  iconUrl?: string;
}

export interface ThreadSpoolConfig {
  allowAnonymous?: boolean;
  /** Comment header details; see "Comment headers" below. */
  showSignedInMark?: boolean;
  signedInMarkUrl?: string | null;
  profiles?: "all" | "first" | "none";
  identityProviders?: Readonly<Record<string, IdentityProviderDetails>>;
  showGeneratedTag?: boolean;
  showAuthorBadge?: boolean;
  /** Cut a tall comment short behind "Show more"; see below. Defaults to true. */
  collapseLongComments?: boolean;
  /** Lines of it kept in view. A whole number of at least 1. Defaults to 14. */
  collapsedCommentLines?: number;
  /** Stand-ins for a missing or failed picture; null, the default, uses neither. */
  defaultAuthenticatedAvatarUrl?: string | null;
  defaultGuestAvatarUrl?: string | null;
  /** Orders offered for root comments; the first is selected to begin with. */
  sortOptions?: readonly { value: CommentSortBy; label: string }[];
  /** MIME type submitted with drafts. Defaults to "text/markdown". */
  inputMimeType?: CommentMimeType;
  /** Help for writers in comment forms. Defaults to null: none. */
  formHelp?: {
    information?: { title: string; body: string };
    formatting?: {
      title: string;
      formats: readonly { label: string; syntax: string }[];
    };
  } | null;
  commentsPerPage?: number;
  replyPreviewSize?: number;
  replyFetchSize?: number;
  replyRevealIncrement?: number;
  maxReplyDepth?: number | null;
  maxIndentationDepth?: number;
  maxCommentLength?: number;
  maxDisplayNameLength?: number;
  /** Freshness of comment/reply data in ms; defaults to 30 seconds. Does not enable polling. */
  commentsStaleTimeMs?: number;
  /** How long (in ms) to cache what the viewer may do before refetching. Default is 5 minutes. */
  viewerCacheTimeMs?: number;
}
```

Use package defaults for visual and pagination choices. `allowAnonymous`
controls guest submission validation; forms remain visible, and the server
remains authoritative for whether any individual submission succeeds. `inputMimeType` controls what MIME
type the form sets on draft bodies; the default is `"text/markdown"`, but hosts
using plain-text backends should set it to `"text/plain"`.

`formHelp` adds a "?" button to the composer, reply and edit forms. It opens
help that the host writes: information such as discussion rules, the syntax
readers will see formatted, or both. The library ships no wording or syntax of
its own. It does not render comment source, so only the host knows what its
renderer supports, and `inputMimeType` adds no help by itself.

For a host that renders basic Markdown, keeping only the rows its renderer
supports:

```tsx
const config = {
  formHelp: {
    information: { title: "Discussion rules", body: "Be kind.\nStay on topic." },
    formatting: {
      title: "Formatting",
      formats: [
        { label: "Bold", syntax: "**text**" },
        { label: "Italic", syntax: "_text_" },
        { label: "Link", syntax: "[text](https://…)" },
        { label: "Code", syntax: "`code`" },
        { label: "Quote", syntax: "> text" },
        { label: "List", syntax: "- item" },
      ],
    },
  },
};
```

Each field lands in the help from top to bottom:

```text
Discussion rules        information.title
Be kind.                information.body
Stay on topic.
Formatting              formatting.title
Bold      **text**      formatting.formats: label, syntax
Italic    _text_
...
```

Give `information`, `formatting` or both. A section needs its title and what
goes under it. `body` keeps its line breaks, and a blank line in it starts a new
paragraph. Each format has a `label`, what a piece of syntax produces, and its
`syntax`, what the writer types, in a monospace font. The button and the help
take their accessible name from the section titles, here "Discussion rules,
Formatting".

Everything is plain text; there is no place for links or markup. Every title,
body, label and syntax given must be non-empty, as must a list of formats, or the
provider throws. The help is a
[native popover](rendering.md#form-feedback-and-submission): a browser without
popovers shows neither it nor the button.
`sortOptions` lists the orders a reader can pick. Each `value` reaches the
adapter's `getRoots` as `sortBy`, so the host adapter must implement
every value it offers; `label` is what the reader sees. The list must contain
`"newest"`, which is selected to begin with, whatever its place in the list; an
`"oldest"` option is optional. A posted root comment returns the reader to
`"newest"`, page one, so it shows at the top. The list must have distinct values
and non-empty labels, or the provider throws. Readers pick from a native select
behind a sort button, which shows the current label beside its icon, cutting a
long one short. One option draws no sort control.

The pager appears only when there is somewhere to go: a known total above one
page, a next page when the total is unknown, or a reader already past page one.
Where numbered pages do not fit, it reads "3 of 12"; with an unknown total it
reads "Page 3" at every width. An empty discussion draws no navigation.

### Comment headers

Every signed-in author's name is followed by a mark named "Signed in", whatever
they signed in with. Below the name are their profiles, or, where none shows, a
tag; then "Author" for the discussion owner. Guests have only a name.
[Authors and accounts](comment-model.md#authors-and-accounts) says what a backend
sends and what each part tells a reader.

- `showSignedInMark: false` hides the mark. `signedInMarkUrl` draws your image in
  its place.
- `profiles` shows every profile (`"all"`), only the first the backend sends
  (`"first"`), or none (`"none"`), so every account shows a tag instead. Another
  value makes the provider throw.
- `showGeneratedTag: false` stops the library making tags such as `#cozy-otter`
  from the account id. A `tag` the backend sends still shows. Without any tag,
  namesakes without a profile can only be told apart by their pictures.
- `showAuthorBadge: false` hides "Author".

Each profile is led by its provider's logo, or by a globe where you give none. It
links to its `url` when it has one, and its tooltip names the handle and the
provider. Providers without logos look alike, so give each one a logo when authors
can hold several: otherwise that tooltip and the link are all that separate the
same handle at two of them.

The generated tag takes two words from fixed English lists, the same for one
account everywhere. It is not unique, and it changes only in a breaking release.
For other words or another language, send `tag` or turn it off.

`identityProviders` describes providers, keyed by a profile's `provider`. The
library knows none. Each entry gives the `label` that is the provider's name to
readers, and may give a logo as an image URL, `iconUrl`. An unlisted provider,
`github` included, is named by its id as it stands.

```tsx
const config = {
  identityProviders: {
    github: { label: "GitHub", iconUrl: "/icons/github.svg" },
  },
};
```

Each label and logo URL given in `identityProviders` must be non-empty, or the
provider throws. A logo, and a `signedInMarkUrl` image, is a mask, which reports no
failure: a URL that cannot load, or a cross-origin one without CORS headers, leaves
its space empty, so check the URLs you set. Only the shape is drawn, in the grey of
the other marks, so use a single-colour image on a transparent ground. It is fitted
inside a square and set at the square's foot, which is the baseline of the text
beside it, as tall as a capital (about 8.5px beside a profile's 12px text, 10px
beside the name's 14px). A square image that fills its box suits best: a wider one
is as wide as the square and stays small. Crop the image to its drawing, since empty
space inside it counts as part of the image and lifts the mark. A content security
policy has to allow the image's source.

### Long comments

`collapseLongComments` and `collapsedCommentLines` cut a tall comment short. The
height decides, not the character count: a few characters can render tall, as a
list of short lines or a code block does. Once the browser has measured a body and
found it more than a quarter past `collapsedCommentLines` lines, it keeps that
many in view, fades the last few, and shows a "Show more" button below. A body
within that margin is shown whole, so the button never hides just a line or two.
The lines are those of the body's own text, so the limit follows the font size.
Pressing the button, or tabbing to a link or button inside the cut part, shows the
whole body, and there is no button to fold it again. A comment its writer has just
posted starts whole, and the body stays whole through an edit. Only the body is
cut: the footer and the replies are not. The server render and a visitor without
scripts have the whole text, because nothing is cut before measuring.
`collapsedCommentLines` must be a whole number of at least 1, or the provider
throws.

### Defaults

| Field                           | Default                                                     |
| ------------------------------- | ----------------------------------------------------------- |
| `allowAnonymous`                | `false` (guest submission requires explicit opt-in)         |
| `showSignedInMark`              | `true`                                                      |
| `signedInMarkUrl`               | `null` (a check in a disc)                                  |
| `profiles`                      | `"all"`                                                     |
| `identityProviders`             | `{}` (providers named by id, their profiles led by a globe) |
| `showGeneratedTag`              | `true`                                                      |
| `showAuthorBadge`               | `true`                                                      |
| `collapseLongComments`          | `true`                                                      |
| `collapsedCommentLines`         | `14`                                                        |
| `defaultAuthenticatedAvatarUrl` | `null` (the library's initial)                              |
| `defaultGuestAvatarUrl`         | `null` (the library's silhouette)                           |
| `sortOptions`                   | newest ("Newest"), oldest ("Oldest")                        |
| `commentsPerPage`               | `5`                                                         |
| `replyPreviewSize`              | `3`                                                         |
| `replyFetchSize`                | `15`                                                        |
| `replyRevealIncrement`          | `5`                                                         |
| `maxReplyDepth`                 | `null` (unlimited)                                          |
| `maxIndentationDepth`           | `3`                                                         |
| `maxCommentLength`              | `2000`                                                      |
| `maxDisplayNameLength`          | `30`                                                        |
| `inputMimeType`                 | `"text/markdown"`                                           |
| `formHelp`                      | `null` (no help button)                                     |
| `commentsStaleTimeMs`           | `30000` milliseconds                                        |
| `viewerCacheTimeMs`             | `300000` milliseconds                                       |

Root/fetch/reveal sizes are positive integers. Preview size and indentation
are nonnegative integers; structural depth is null or a nonnegative integer.
Omitted/undefined values use defaults. The provider throws an Error for invalid
size/depth configuration rather than clamping it. Roots have depth zero.

`commentsStaleTimeMs` controls how long fetched comments and replies remain fresh,
within the internal cache. Setting it to `0` makes data immediately stale;
this setting does not start polling or schedule an automatic refresh when time
expires. Existing mount, invalidation and manual-refetch behavior still applies.

`viewerCacheTimeMs` supplies the viewer query's stale time. Moderation and edit
windows come from the [viewer](comment-model.md#viewer-permissions-and-affordances),
not `adminUsernames` or `editWindowMinutes` configuration.
[Rendering](rendering.md#unfinished-input) describes in-memory unfinished input.

## Avatars

Pictures are data the host supplies:

- `author.avatarUrl` on a comment, for authenticated and guest authors. Supply it
  from the backend, or in the adapter on every method that returns comments:
  `getRoots` and `getReplies` (nested replies included).
- `session.user.avatarUrl` for the composer. The adapter does not feed it, so
  build it by the same rule as that person's comments.

An avatar shows the person's own picture, otherwise the configured default for
their kind (`defaultAuthenticatedAvatarUrl` also covers the signed-in user;
`defaultGuestAvatarUrl` covers guest authors), otherwise the library's own, which
the [styling reference](styling.md#avatars) describes. A picture that fails to
load counts as missing. Each default is one URL shared by everyone it covers. The
composer shows no avatar for a guest.

Guests cannot submit a picture, and the library does not tell them apart. A host
that wants different guest pictures sets them itself and chooses what seeds them:
a comment ID needs nothing extra. Never put a session identifier in a picture
URL; derive a one-way value on the server instead. A picture hosted elsewhere
makes each reader's browser contact that host.

## Provider modes

```tsx
<ThreadSpool adapter={adapter} session={session} discussionId={slug} />

<ThreadSpoolProvider adapter={adapter} session={session}>
  <ThreadSpool discussionId={slug} />
</ThreadSpoolProvider>
```

Passing an adapter to `ThreadSpool` selects self-contained provider mode; omitting
it uses the surrounding `ThreadSpoolProvider`. Presentation props remain local
to each section in either mode.

Each mounted provider owns one stable internal query client. Sections under one
provider share its cache; separate providers have separate caches even when
discussion IDs and session keys match. Hosts do not install React Query as a
peer, create clients, inject caches or transfer cache state. An unrelated host
query provider does not configure Thread Spool.

A provider lifetime owns one exact adapter instance and one query client.
Fixing the adapter keeps deferred writes and shared reads bound to the same
backend for that client's lifetime.
Keep the adapter stable, for example with a lazy `useState(() => createAdapter())`
factory or an externally stable instance. A different reference, including a
clone for the same backend, throws a diagnostic requiring a keyed remount.
Session and presentation updates with the same adapter preserve local work and
the provider cache. Configuration updates also keep those owners, but changing
`commentsPerPage` selects a different root-query entry; changing `replyPreviewSize` selects a different root entry; changing
`replyFetchSize` selects a different parent entry and resets local reveal intent.
Configuration changes that leave page sizes unchanged preserve that query
identity. To replace the adapter, remount the provider with a new
React `key` (or key the self-contained section). This starts with fresh UI and cache:

```tsx
<ThreadSpoolProvider key={backendScope} adapter={adapter} session={session}>
  <ThreadSpool discussionId={slug} />
</ThreadSpoolProvider>
```

Session changes keep the provider and viewer-independent comments, selecting
the viewer through `sessionKey` as described above. A backend scope is distinct from
a session key. Changing `discussionId` keys a fresh local presentation subtree
below the provider; forms, actions and reply reveal intent reset while the
provider's cache survives. Returning to a prior ID starts fresh local work.
See [discussion identity](rendering.md#discussion-identity).
Server rendering uses the [loading skeleton](rendering.md#server-rendering-and-hydration),
and comments load in the browser.

## Adapter boundary

Host adapters implement the current bounded root/reply contract. The controlled
[workbench fixture runtime](../../../apps/workbench/src/fixture/runtime.ts), built on the private
[mock adapter](../../../packages/mock-adapter/README.md), exercises numbered roots,
optional totals, direct previews, nested replies, tombstones, detached
snapshots, scoped offset continuations and explicit failures/cancellation.
Its mutable in-memory collection uses timestamp order with an ID tie-breaker;
concurrent insertions/deletions can shift offset positions. Tokens have no expiry
unless the fixture deliberately reports an unusable continuation. It makes no
snapshot-isolation guarantee.

The library ships no concrete backend adapter. The legacy REST implementation
has been retired. Hosts implement `ThreadSpoolAdapter`; the private Supabase
example demonstrates one complete host integration.

## Supabase example

The private [Supabase example](../../../examples/supabase/README.md) supplies
`createSupabaseThreadSpoolAdapter({ client })`, where client is the host's
Supabase SDK client configured with a publishable key.
The core UI package has no Supabase dependency.

The adapter reads and writes the database directly. Visitors are guests, so the
viewer has no `id` and may post and reply; nobody edits or deletes through the API,
and the owner moderates in the Supabase dashboard. Access rules let anyone read and
insert four columns, and the browser cannot set `id` or `created_at`. A write returns
the saved row, and an author is `{ kind: "guest", displayName }`.

It stays small. Comments are plain text with no `body.rendered`, roots are numbered
pages with an exact `totalRootCount` and no reply previews, and replies continue from
the number already read. It has no sign-in, moderators or spam protection;
the [user documentation](../../../apps/site/src/content/docs/guides/extending-the-supabase-example.md) lists what to add.

The example owns its backend, adapter and opt-in database checks; it is
not a published package. The controlled consumer remains independent of Supabase. See the
[example setup and verification](../../../examples/supabase/README.md).
