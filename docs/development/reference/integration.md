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
- [Errors](../../../packages/thread-spool/src/core/errors.ts), [HTTP error translation](../../../packages/thread-spool/src/adapters/fetch/httpErrors.ts) and [exports](../../../packages/thread-spool/src/index.ts): internal errors and public export surface.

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
omitted and for one parent's replies when it is supplied. `totalPages` applies
only to the ordered query context that produced the page.

`listFirstRepliesBatch` fetches page one for several root-comment parents. It
must return a `CommentPage` for every requested parent ID, including empty
pages. Adapters own their batch-size limits; the TypeScript interface exposes no
maximum-size field. Later reply pages use `list`.

Create and update return canonical server `CommentView` values. Mutations
invalidate and refetch affected query families; v2 does not use optimistic
rows or client-side mutation correlation. Delete may reject according to the
server's thread, validation, or authorization rules.

Adapters normalize expected authentication, validation and transport errors at
the boundary. The internal `AppError` hierarchy supports package error handling;
these error classes are not root exports. The legacy adapter can also throw
plain errors for malformed responses. Backend error shapes do not belong in UI.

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
  queryClient?: QueryClient;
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
  /** Persist in-progress form input to browser storage. Defaults to `true`. */
  draftsEnabled?: boolean;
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
| `policyCacheTimeMs` | `300000` milliseconds |
| `draftsEnabled` | `true` |

`policyCacheTimeMs` supplies the policy query's stale time. Moderation and edit
windows come from [viewer policy](comment-model.md#viewer-policy-and-affordances),
not `adminUsernames` or `editWindowMinutes` configuration.
[Rendering](rendering.md#draft-persistence) owns browser draft behavior.

## Provider modes

```tsx
<ThreadSpool adapter={adapter} sessionKey={sessionKey} discussionId={slug} />

<ThreadSpoolProvider adapter={adapter} sessionKey={sessionKey} queryClient={queryClient}>
  <ThreadSpool discussionId={slug} />
</ThreadSpoolProvider>
```

Passing an adapter to `ThreadSpool` selects self-contained provider mode; omitting
it uses the surrounding provider. `queryClient` is optional: the provider creates
a client when none is supplied. Use consistent discussion/session/config values
for [content SSR](rendering.md#content-ssr). Presentation props remain local to
each `ThreadSpool` in either mode.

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
