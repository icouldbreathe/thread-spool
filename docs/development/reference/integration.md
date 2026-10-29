---
title: Host integration
type: reference
---

# Host integration

This reference describes the adapter, host session signals, provider modes and configuration.
See [comment behavior](comment-model.md), [rendering](rendering.md) and
[customization](styling.md). [ADR-0005](../decisions/0005-host-integration-and-layering.md)
records the host boundary.

## Key source modules

- [Adapter types](../../../packages/thread-spool/src/core/types/adapter.ts): `ThreadSpoolAdapter` and input types.
- [Provider](../../../packages/thread-spool/src/react/client/context/ThreadSpoolContext.tsx), [query provider](../../../packages/thread-spool/src/react/client/context/QueryProvider.tsx) and [ThreadSpool](../../../packages/thread-spool/src/react/ThreadSpool.tsx): props and provider selection.
- [Config](../../../packages/thread-spool/src/core/types/config.ts), [defaults](../../../packages/thread-spool/src/core/defaults.ts) and [viewer](../../../packages/thread-spool/src/core/types/session.ts): config and session UI.
- [Session context](../../../packages/thread-spool/src/react/client/context/SessionContext.tsx) and [policy query](../../../packages/thread-spool/src/react/client/hooks/useViewerCommentPolicy.ts): session-key scoping.
- [Form](../../../packages/thread-spool/src/react/ui/forms/CommentForm.tsx), [form input](../../../packages/thread-spool/src/react/ui/forms/CommentFormInput.tsx) and [input hook](../../../packages/thread-spool/src/react/client/hooks/useCommentInput.ts): authentication UI and validation.
- [Legacy adapter](../../../packages/thread-spool/src/adapters/fetch/createLegacyThreadSpoolAdapter.ts): REST translation and fixed policy.
- [Errors](../../../packages/thread-spool/src/core/errors.ts), [HTTP error translation](../../../packages/thread-spool/src/adapters/fetch/httpErrors.ts) and [exports](../../../packages/thread-spool/src/index.ts): public failure contract and export surface.

## Thread Spool Adapter

```ts
export interface ThreadSpoolAdapter {
  list(input: {
    discussionId: string;
    parentId?: string;
    /** Extensible sort mode; interpretation belongs to the adapter. */
    sortBy: "newest" | "oldest" | (string & {});
    page: number;
    limit: number;
    signal?: AbortSignal;
  }): Promise<CommentPage>;

  listFirstRepliesBatch(input: {
    discussionId: string;
    parentIds: readonly string[];
    limit: number;
    signal?: AbortSignal;
  }): Promise<Readonly<Record<string, CommentPage>>>;

  create(input: {
    discussionId: string;
    draft: CommentCreateDraft;
    signal?: AbortSignal;
  }): Promise<CommentView>;

  update(input: {
    commentId: string;
    draft: CommentUpdateDraft;
    signal?: AbortSignal;
  }): Promise<CommentView>;

  delete(input: {
    commentId: string;
    signal?: AbortSignal;
  }): Promise<void>;

  getViewerCommentPolicy(signal?: AbortSignal): Promise<ViewerCommentPolicy>;
}
```

`list` returns a one-based `CommentPage` for root comments when `parentId` is
omitted and for one parent's replies when it is supplied. `page` must equal the
requested one-based page number, including an empty result; each first-reply
batch result reports page one. Reply reveal checks use this numbered coverage.
`totalPages` applies only to the ordered query context that produced the page.

`listFirstRepliesBatch` fetches page one for several root-comment parents. It
must return a `CommentPage` for every requested parent ID, including empty
pages. Adapters own their batch-size limits; the TypeScript interface exposes no
maximum-size field. Later reply pages use `list`.

Create and update return canonical server `CommentView` values. Mutations
invalidate and refetch affected query families; v2 does not use optimistic
rows or client-side mutation correlation. Delete may reject according to the
server's thread, validation, or authorization rules.

## Operation failures

Core exports `OperationError`, `OperationErrorKind` and `OperationErrorOptions`.
Adapters map recognized backend failures to these framework-neutral meanings:

| Kind | Meaning |
| --- | --- |
| `unauthenticated` | Sign-in is required. |
| `forbidden` | The current viewer lacks permission. |
| `invalid-input` | The submitted input was rejected. |
| `not-found` | The requested comment/discussion could not be found. |
| `rate-limited` | Too many requests were made. |
| `unavailable` | A connection/service failure prevents confirming completion. |

```ts
import { OperationError } from "@icouldbreathe/thread-spool";

throw new OperationError("invalid-input", {
  userMessage: "Comments cannot exceed 500 characters.",
  cause: backendError,
});
```

`userMessage` is optional, safe display text. Hosts may translate it in their
adapter using the active language; it is a string snapshot, not a reactive
translation callback. Without an override, UI owns standard wording for each
kind. Unknown errors receive the display site's generic fallback; raw messages
and causes are never displayed. Original failures are logged to the console by
client handlers and the render boundary. Internal code can use the same meanings;
unexpected failures remain ordinary errors.

Backend-specific distinctions stay adapter-owned: a character-limit rejection
can map to `invalid-input` with precise text, and known temporary database
unavailability can map to `unavailable`. Preserve the original failure in `cause`;
do not parse it in UI or create a shared kind for every backend code. Unexpected
database/integration bugs remain unknown errors.

The legacy adapter maps 401/403/404, 400/422, 429 and 500/502/503/504 to the
corresponding kinds. Only nonblank string `error` fields on validation responses
become display overrides. Status and response data remain diagnostic cause;
malformed error JSON does not erase a recognized HTTP status. Fetch connectivity
failures map to `unavailable`; native `Request` construction validates URLs,
headers and credentials before connectivity classification. Relative endpoints
work in browsers; server runtimes require an absolute endpoint. The adapter
accepts only HTTP/HTTPS requests. When the supplied signal is aborted, the adapter
preserves the rejection instead of mapping it to a service or response failure.
Other statuses and malformed successful responses remain ordinary diagnostic errors.
Successful list/batch responses must contain a `comments` array, including `[]`
for an empty result. Comment fields consumed by conversion are type-checked;
optional counts must be nonnegative integers. Malformed data is rejected before
entering the query cache.
Pass query signals through to the underlying transport; TanStack owns requested
query cancellation. An independent `AbortError` is not automatically silent.

The internal query client retries only `unavailable` reads, at most
twice. Create/edit/delete explicitly disable automatic retry;
a failed write may already have reached the server. Request failures stay local
to lists, replies, forms or actions.
Policy-query failures also stay local and log their original diagnostics; they add
no banner and retain the existing missing/cached-policy affordance behavior.
Authentication/session recovery remains host-owned.

## Provider and section props

```ts
export interface ThreadSpoolProviderProps {
  children?: ReactNode;
  adapter: ThreadSpoolAdapter;
  sessionKey: string | null;
  viewer?: ThreadSpoolViewer | null;
  onSignIn?: () => void | Promise<void>;
  onSignOut?: () => void | Promise<void>;
  config?: ThreadSpoolConfig;
}

export interface ThreadSpoolProps
  extends Partial<Omit<ThreadSpoolProviderProps, "children">> {
  discussionId: string;
  discussionAuthorIdentity?: DiscussionAuthorIdentity;
  classNames?: ThreadSpoolClassNames;
  components?: ThreadSpoolComponents;
}
```

`classNames` and `components` are presentation props available in both integration
modes. Their types belong to the UI layer and are exported by the package; they
do not extend `ThreadSpoolConfig` or `ThreadSpoolProviderProps`. See the
[styling reference](styling.md#theme-and-customization) for their ownership
and forwarding requirements.

The host changes `sessionKey` on sign-in, sign-out, refresh or capability changes.
It selects the session's policy query rather than invalidating every policy entry;
a still-fresh cached key can be reused. Use a new key when fresh policy is required.
Comment query keys remain viewer-independent. See
[policy caching](comment-model.md#viewer-policy-and-affordances) for freshness behavior.

`onSignIn` is a generic UI callback. OAuth, OTP, redirects, session types, and
tokens remain host or adapter concerns.

`allowAnonymous` remains a required `ThreadSpoolConfig` UI decision. The
backend remains authoritative for every submission and may reject an otherwise
visible guest form.

Root query identity includes discussion, sort, page and page size. Reply query
identity includes discussion, parent and page size. Sections sharing compatible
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

## Authentication

The host owns
OAuth, OTP, redirects, and session handling. The package supports three generic
states:

| State | UI behavior |
|---|---|
| Authenticated | Show user identity, allow posting/editing according to backend policy, offer host-provided sign-out action. |
| Anonymous allowed | Show name input and allow posting without an auth action. |
| Authentication required | Guest validation rejects submission with a sign-in message; a supplied `onSignIn` adds a generic sign-in button. |

The viewer prop controls displayed sign-in state; session policy controls edit/delete
affordances. OAuth and OTP remain host implementation details.

See [viewer policy](comment-model.md#viewer-policy-and-affordances) for backend
authority and edit/delete affordances.

## Configuration

Provider configuration supplies package behavior independently of host config:

```ts
export interface ThreadSpoolConfig {
  allowAnonymous: boolean;
  /** MIME type submitted with drafts. Defaults to "text/markdown". */
  inputMimeType?: CommentMimeType;
  commentsPerPage?: number;
  repliesPerPage?: number;
  maxCommentLength?: number;
  maxDisplayNameLength?: number;
  /** Freshness of comment/reply data in ms; defaults to 30 seconds. Does not enable polling. */
  commentsStaleTimeMs?: number;
  /** How long (in ms) to cache the viewer policy before refetching. Default is 5 minutes. */
  policyCacheTimeMs?: number;
}
```

Use package defaults for visual and pagination choices. `allowAnonymous`
controls guest submission validation; forms remain visible, and the server
remains authoritative for whether any individual submission succeeds. `inputMimeType` controls what MIME
type the form sets on draft bodies; the default is `"text/markdown"`, but hosts
using plain-text backends should set it to `"text/plain"`.

| Field | Default |
| --- | --- |
| `allowAnonymous` | `true` when config is omitted; required when supplying `ThreadSpoolConfig` |
| `commentsPerPage` | `10` |
| `repliesPerPage` | `3` |
| `maxCommentLength` | `5000` |
| `maxDisplayNameLength` | `80` |
| `inputMimeType` | `"text/markdown"` |
| `commentsStaleTimeMs` | `30000` milliseconds |
| `policyCacheTimeMs` | `300000` milliseconds |

`commentsStaleTimeMs` controls how long fetched comments and replies remain fresh,
within the internal cache. Setting it to `0` makes data immediately stale;
this setting does not start polling or schedule an automatic refresh when time
expires. Existing mount, invalidation and manual-refetch behavior still applies.

`policyCacheTimeMs` supplies the policy query's stale time. Moderation and edit
windows come from [viewer policy](comment-model.md#viewer-policy-and-affordances),
not `adminUsernames` or `editWindowMinutes` configuration.
[Rendering](rendering.md#unfinished-input) describes in-memory unfinished input.

## Provider modes

```tsx
<ThreadSpool adapter={adapter} sessionKey={sessionKey} discussionId={slug} />

<ThreadSpoolProvider adapter={adapter} sessionKey={sessionKey}>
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
`commentsPerPage` selects a different root-query entry; changing `repliesPerPage`
selects a different reply-query entry and resets local reveal depth to one page.
Configuration changes that leave page sizes unchanged preserve that query
identity. To replace the adapter, remount the provider with a new
React `key` (or key the self-contained section). This starts with fresh UI and cache:

```tsx
<ThreadSpoolProvider key={backendScope} adapter={adapter} sessionKey={sessionKey}>
  <ThreadSpool discussionId={slug} />
</ThreadSpoolProvider>
```

Session changes keep the provider and viewer-independent comments, selecting
policy through `sessionKey` as described above. A backend scope is distinct from
a session key. Changing `discussionId` keys a fresh local presentation subtree
below the provider; forms, actions and reply reveal intent reset while the
provider's cache survives. Returning to a prior ID starts fresh local work.
See [discussion identity](rendering.md#discussion-identity).
Server rendering uses the [loading skeleton](rendering.md#server-rendering-and-hydration),
and comments load in the browser.

## Adapter boundary

The optional fetch adapter may translate these operations to the legacy REST
profile:

| Contract operation | Legacy transport detail |
|---|---|
| `list` roots | `GET /api/comments?post_slug&order&page&limit` |
| `list` replies | `GET /api/comments?post_slug&parent_id&order&page&limit` |
| `listFirstRepliesBatch` | `GET /api/comments?post_slug&parent_ids=...&order=asc&limit` |
| `create`, `update`, `delete` | `POST`, `PUT`, and `DELETE /api/comments` |

Legacy snake_case payloads and fields remain inside the adapter. They are
converted to camelCase v2 values before data enters React Query or UI code.

`createLegacyThreadSpoolAdapter({ endpoint?, getAuthHeaders? })` is a root export.
Its endpoint defaults to `/api/comments`; auth headers are host-supplied.
It maps newest to descending order and every other sort string to ascending;
unknown sort modes therefore do not fall back to newest in this adapter.
The package reply hook supplies `oldest`, producing ascending reply reads; the
bulk first-reply operation fixes ascending order itself.
List results use the requested page. Bulk reply results have page/totalPages
set to one, and include an empty page for each requested parent without replies.

Legacy `total_replies` maps to `directReplyCount`; `is_author` does not determine
discussion authorship. Authenticated identities use `authenticated` as provider
and `user_name` (or `"unknown"`) as id, with a GitHub profile URL when available.
Markdown/source and HTML/rendered MIME types are assigned during translation;
the backend still owns [sanitization](comment-model.md#core-model).
The adapter's policy method returns a fixed anonymous policy (null identity,
no moderation, 300-second window); a host needing session policy supplies its
own integration. This compatibility adapter does not make the legacy payload
the domain model.
