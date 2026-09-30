---
title: Phase 4 - V2 Model and Policy Migration
type: phase-brief
initiative: package-extraction
phase: 4
status: completed
depends_on:
  - "phase-03-host-integration-extraction"
---

# Phase 4 Execution Brief: V2 Model and Policy Migration

## Status

Completed execution. Strategic refactors 1 through 4 are complete.

## Authority

This is the execution brief for phase 4. It implements
the approved [Comment Model v2](../../decisions/0001-comment-model-v2.md) within
the boundaries in the architecture documents; it does not redefine them.

## Depends on

- [Target Library Architecture](../../architecture/target-library.md)
- [Integration Contract](../../architecture/integration-contract.md)
- [Package Extraction Plan](plan.md)

## Non-goals

- Optimistic comment rows or client-ID reconciliation.
- Nested replies, cursor pagination, provider icon registries, or separate
  published packages.
- SSR and styling-contract migration, which have their own strategic
  refactors.

## Purpose and scope

This document translates the approved [Comment Model v2](../../decisions/0001-comment-model-v2.md)
into implementation work for the current
repository. It describes the existing architecture, the required changes, and
the dependencies that must be resolved before v2 can be implemented safely.

This is an analysis document, not an API specification. The v2 decision
remains the authoritative model contract.

## Implementation decisions

- `ThreadSpool` is breaking before publication: rename `postId` to
  `discussionId` and do not retain a compatibility prop.
- The host supplies a small `ThreadSpoolAdapter`, a `sessionKey` that changes whenever
  its session changes, and an optional `onSignIn` callback. The API adapter
  owns tokens and backend-specific auth; the React package does not require a
  general `AuthAdapter`.
- The refactor separates `src/react/client/` from `src/react/ui/` internally.
  The client layer owns `ThreadSpoolAdapter` access, React Query, pagination,
  mutations, and policy refresh; the UI layer renders client state through
  focused contexts and hooks. V2 remains one published package.
- `allowAnonymous` remains a required host UI configuration value. The server
  remains authoritative and may reject a submission despite the displayed
  form.
- Unknown authenticated providers use a generic indicator. A provider icon
  registry is deferred.
- V2 uses invalidation/refetch after mutations. Optimistic rows, client-ID
  correlation, and optimistic reconciliation are deferred until a demonstrated
  UX need justifies them.
- The first-page reply batcher is retained in the client layer. It is a narrow
  bulk-read capability that prevents N+1 reply requests when multiple threads
  load together.
- Exact REST routes and DTO field names remain private to an adapter. The
  initial implementation may use a mock `ThreadSpoolAdapter` until a server contract
  is available.
- Test infrastructure is refactor 1 in the strategic roadmap. The v2 read and
  action migrations do not begin until mock-backed regression coverage exists.

## Current implementation

The current package is a partially extracted React comment section that still
uses a legacy `/api/comments` API and host-owned Supabase/Nano Stores modules.
The latest code has a flat camelCase `Comment` model:

```ts
interface Comment {
  id: string;
  parentId: string | null;
  markdown: string;
  html: string;
  createdAt: string;
  updatedAt?: string;
  displayName: string;
  avatarUrl?: string;
  isPostAuthor: boolean;
  username?: string;
  replyCount: number;
  authProvider?: string;
}
```

`src/react/utils/api.ts` translates the legacy snake_case response into this
flat model. As a result, the current `Comment` combines persisted data,
public discussion state (`isPostAuthor`, `replyCount`), and display-specific
identity data.

The current component hierarchy is:

```text
ThreadSpool
  ThreadSpoolProvider
  QueryProvider
  ReplyBatcherProvider
  CommentActionProvider
    CommentForm
    CommentList
      CommentThread
        CommentCard
        CommentReplies
```

Top-level comments use page-number pagination and `CommentNav`. Replies use
TanStack Query infinite pagination but still advance with numeric page
parameters and infer continuation from `total_pages` and `totalReplies`.
There is no optimistic comment list implementation: submission and edit
mutations invalidate or refetch cached queries after succeeding.

Current edit visibility is computed in `CommentCard` from the host Nano Stores
user, `adminUsernames`, and `editWindowMinutes` in `ThreadSpoolConfig`.
Authentication is directly coupled to `@/lib/supabaseClient` and
`@/stores/authStore`, neither of which exists in this package.

## Target-to-current gap

| v2 concern | Current behavior | Required direction |
|---|---|---|
| Persisted entity | Flat `Comment` mixes entity, view, and provider fields. | Replace it with nested `Comment`, `CommentAuthor`, `CommentAuthorIdentity`, `CommentBody`, and timestamps. |
| Discussion view | `replyCount` and `isPostAuthor` are fields on `Comment`. | Cache and render `CommentView`; move only the direct-child count to `directReplyCount`. |
| Author identity | Username and provider are optional display fields; GitHub URL is reconstructed in React. | Use a discriminated guest/authenticated author and a stable `(provider, id)` identity with optional `profileUrl`. |
| Discussion-author badge | Server emits legacy `is_author`. | Host passes optional `DiscussionAuthorIdentity`; client compares stable identities. |
| Viewer permissions | Client compares a Supabase username and config allowlist for every card. | Fetch one `ViewerCommentPolicy` per session, then derive affordances from policy and each `Comment`. |
| Pagination | Numeric `page`, `total_pages`, and numbered navigation. | Retain page-number pagination with camelCase `CommentPage` metadata. |
| Sort field | `ThreadSpoolAdapter.list` uses `sortOrder: "asc" \| "desc"`. | Rename to `sortBy: "newest" \| "oldest" \| (string & {})` to accommodate future server-computed modes without a further breaking change. |
| Mutation updates | Submission and edit mutations invalidate or refetch queries after succeeding. | Retain invalidation/refetch until optimistic updates solve a demonstrated UX need. |
| Transport | Legacy snake_case response and request fields are used throughout hooks. | Isolate legacy transport in an adapter, then consume v2 request/response types at every React boundary. |

## Required external contracts

### v2 comments API

The server must return `CommentView` objects and page-number pagination. Exact
route names and JSON field names remain an API-design decision, but the client
needs all of the following:

- A root-comment request scoped by `discussionId`, sort order, page, and
  limit, returning `CommentPage`.
- A reply request scoped by `discussionId`, parent ID, page, and limit,
  returning `CommentPage`.
- A first-page bulk reply request scoped by `discussionId`, parent IDs, and
  limit, returning a `CommentPage` for every requested parent ID.
- Create and edit responses containing the resulting `CommentView`.
- A delete operation that succeeds only when the server's thread rules permit
  it and otherwise returns an expected validation or authorization error.
- A stable, public `(provider, id)` for every authenticated author, even when
  that author has no public profile URL.
- Source and rendered body representations with MIME types.

The existing legacy response cannot safely fabricate these values. In
particular, `user_name` is not a contractually stable identity ID,
`authenticated` is insufficient to identify an author, and `is_author` is not
a substitute for host-provided discussion-author identity.

### Viewer policy endpoint

The package needs a session-scoped API operation that supplies:

```ts
interface ViewerCommentPolicy {
  identity: { provider: IdentityProvider; id: string } | null;
  canModerate: boolean;
  editWindowSeconds: number;
}
```

The endpoint must derive identity and moderation capability from the verified
session. It must not accept these values from browser configuration. The
current `adminUsernames` allowlist is therefore incompatible with v2 and must
not be retained as an authorization or affordance source.

The policy must be invalidated when the host `sessionKey` changes. Existing
`AuthHandler` updates a Nano Stores atom, but it is not rendered by
`ThreadSpool`; the host must instead pass a session key that changes on
sign-in, sign-out, or session refresh.

### Host integration

Implement the `ThreadSpoolAdapter`, provider props, session behavior, and first-page
reply bulk-read operation from the [Integration Contract](../../architecture/integration-contract.md).

`ThreadSpool` must accept `discussionId` and optional
`discussionAuthorIdentity`. The API adapter owns authentication tokens and
backend-specific session types; the React package uses `sessionKey` solely to
refresh viewer policy. `discussionAuthorIdentity` must use the same stable
provider and ID scheme returned for authenticated comment authors.

The public library renders a generic authenticated indicator for providers
other than any explicitly bundled treatment. A host icon registry is deferred.

## File-by-file implementation impact

| File or area | Required change |
|---|---|
| `src/core/types/comment.ts` | Replace the flat interface with the complete v2 entity, author union, identity, body, MIME, timestamps, `CommentView`, page-number `CommentPage`, `CommentCreateDraft`, `CommentUpdateDraft`, `ViewerCommentPolicy`, `CommentAffordances`, and `DiscussionAuthorIdentity` types. Splitting these into focused files is preferable if it keeps entity, view, policy, and draft concerns separate. |
| `src/core/types/api.ts` | Replace legacy-shaped `CommentsApiResponse`/`ThreadSpoolAdapterResponse` with v2 page and mutation transport contracts, or move transport types beside the API adapter. Translate legacy `total_pages` to camelCase `totalPages` at the boundary. |
| `src/core/types/index.ts`, `src/index.ts` | Export the public v2 types deliberately. The current root entry exports only `ThreadSpool` and `ThreadSpoolConfig`; host users need at least `DiscussionAuthorIdentity` to pass the new prop and may need adapter/policy integration types. |
| `src/react/client/` | Introduce the client-layer boundary. It owns the `ThreadSpoolAdapter` context, query-key helpers, React Query hooks, mutations, session-key policy refresh, and query invalidation. It must not import UI components or host-specific transport/auth modules. |
| `src/react/ui/` | Move `ThreadSpool`, cards, lists, navigation, forms, layout utilities, and CSS here. It consumes client-layer hooks and contexts; it must not call `ThreadSpoolAdapter` or TanStack Query directly. |
| `src/adapters/fetch/` | Move the legacy `/api/comments` client here as a temporary adapter. Separate legacy payload guards, legacy-to-v2 conversion, and v2 payload guards. The adapter cannot create a conforming authenticated identity without a server-supplied stable ID. |
| `src/core/errors.ts` → `src/adapters/fetch/` | Move `handleFetchError` out of `src/core/` into the fetch adapter. It uses `navigator.onLine` (a DOM API), which violates the core-layer boundary. `handleHttpError` is pure logic and stays in `src/core/errors.ts`. |
| `src/react/client/useCommentsQuery.ts` | Return `CommentPage` containing `CommentView[]` rather than bare `Comment[]`. Retain numeric page parameters and use `page`/`totalPages` to determine reply continuation. |
| `src/react/client/ReplyBatcherContext.tsx` | Move the existing 50 ms first-page reply batcher into the client layer. It calls `ThreadSpoolAdapter.listFirstRepliesBatch` and preserves one `CommentPage` per requested parent. |
| `src/react/client/useSubmitComment.ts` | Accept a `CommentCreateDraft`; keep guest email/authentication inputs outside the draft. On success, invalidate the relevant root or reply query family and the roots when a parent reply count changes. |
| `src/react/client/useEditComment.ts` | Accept a `CommentUpdateDraft` (body only); the server derives ownership and parent placement from the session and comment ID. Invalidate the correct page-query families after edit or delete; refetch roots when a reply count changes. |
| New `src/react/client/useViewerCommentPolicy` hook/provider | Fetch and cache policy once per session. Its query key must include the host-provided `sessionKey`, while comment query keys remain viewer-independent. |
| New affordance utility/hook | Implement `getCommentAffordances` as a pure utility and a hook that causes cards to rerender when their owner edit window expires. Invalid timestamps must fail closed for owner-window actions. |
| `src/react/ThreadSpool.tsx` | Rename and propagate `postId` to `discussionId`, accept `discussionAuthorIdentity`, and add policy/session integration through the provider. Retain page state and update action callbacks to receive `CommentView` where needed. |
| `src/react/context/CommentActionContext.tsx` | Rename `postId`; revise success callbacks to accept `CommentView` where needed. Preserve page-navigation state where action completion needs to select a page. Remove unused `replyTo` state if the reply form continues to be local to each card. |
| `src/react/context/ThreadSpoolContext.tsx`, `src/core/types/config.ts`, `src/core/defaults.ts` | Remove `adminUsernames` and `editWindowMinutes`; authority and edit-window duration now arrive in `ViewerCommentPolicy`. Add `inputMimeType?: CommentMimeType` (default `"text/markdown"`) so plain-text backends can configure the draft MIME type without adapter workarounds. Retain `allowAnonymous` as a host UI decision plus UI-only limits and page-size settings. |
| `src/react/components/CommentList.tsx`, `CommentNav.tsx` | Retain numbered pagination and page-jump navigation, using `CommentPage.page` and `CommentPage.totalPages`. Update list items to consume `CommentView`. |
| `src/react/components/CommentThread.tsx`, `CommentReplies.tsx` | Change props from `Comment` to `CommentView`; use `view.directReplyCount` and `view.comment.id`. Replies retain numeric page continuation. Remove unsafe casts in the virtualized reply renderer. |
| `src/react/components/CommentCard.tsx` | Render nested body, timestamps, and author fields. Replace host Nano Stores ownership/admin logic with derived affordances from `ViewerCommentPolicy`. Compute the discussion-author badge from the passed identity. Render provider links only from `identity.profileUrl`; render a generic authenticated indicator for unregistered providers. |
| `src/react/components/form/CommentEditForm.tsx` | Read and compare `view.comment.body.source.value`; receive edit/delete affordances separately so Delete is not implicitly tied to Edit. Submit a `CommentUpdateDraft` (body only). |
| `src/react/components/form/CommentForm.tsx`, `CommentInlineReplyForm.tsx`, `useCommentInput.ts`, `CommentFormContext.tsx` | Build `CommentCreateDraft` at submit time. Keep email and OTP state outside that draft. Use the optional host `onSignIn` callback when authentication is required. |
| `src/react/hooks/useAuth.ts`, `AuthHandler.tsx`, `useApiClient.ts`, host alias imports | These are existing extraction dependencies, not v2 domain models. Remove them from published UI source. The host-owned `ThreadSpoolAdapter` handles backend authentication, while `sessionKey` drives policy refresh. |
| `src/react/components/icons/` | Add a generic authenticated treatment for providers other than any explicitly bundled icon. |

`CommentLoading`, `ErrorMessage`, layout utilities, thread-line components,
and styles have no direct model requirement, though their props may follow
renamed parent values.

## Query and pagination consequences

### Page-number pagination preserves the current UI

The v2 API retains the existing page-number interaction. `CommentNav` may
continue to display an arbitrary page range and let readers jump directly to
any page. Root and reply requests use a one-based `page` plus `limit` and
return the matching `page` and `totalPages` in `CommentPage`.

This preserves current behavior while moving legacy snake_case metadata to the
transport adapter boundary. A future cursor-based endpoint would require its
own explicit UX and performance decision; it is not a prerequisite for the
model refactor.

### Reply batching avoids N+1 initial loads

The first page of replies remains batched. `ReplyBatcherProvider` coalesces
same-window requests into `ThreadSpoolAdapter.listFirstRepliesBatch`; the adapter
performs one bulk read and returns grouped `CommentPage` results. Subsequent
pages use the normal single-parent reply query.

### Mutations invalidate affected query families

V2 retains the current conservative mutation strategy. A successful root
create, edit, or delete invalidates `["comments", discussionId]`. A reply
mutation invalidates both `["replies", discussionId, parentId]` and
`["comments", discussionId]` because the parent view's `directReplyCount`
changes. No optimistic row, client correlation value, or cache reconciliation
layer is required.

## Strategic placement

This analysis governs phase 4 of the
[Package Extraction Plan](plan.md).
It begins only after the verification foundation, client/UI seam, and host
integration extraction are complete.

1. **Read-model migration.** Add strict v2 types and transport
   guards; export `ThreadSpoolAdapter`; convert query hooks, reply batching, list
   rendering, navigation, cards, and author rendering to
   `CommentView`/`CommentPage`. Keep the mock implementation until a
   conforming server adapter exists.
2. **Policy and action migration.** Add policy refresh,
   affordance expiry handling, discussion-author matching, and
   `CommentCreateDraft`/`CommentUpdateDraft`-based actions. Preserve invalidation/refetch mutations and
   one-level replies.
3. **Legacy removal.** Delete legacy request fields, flat types, client-side
   username admin logic, and `is_author` translation only after supported
   adapters emit the v2 contract.

## Blocks and risks

| Severity | Block or risk | Consequence | Required resolution |
|---|---|---|---|
| Blocking | The repository contains no v2 server implementation or endpoint contract. | The client cannot receive stable author IDs, MIME-tagged bodies, page metadata, or policy. | Implement a mock `ThreadSpoolAdapter` first, then define a server adapter contract. |
| Resolved | Host Supabase client and Nano Stores auth modules were extracted in refactor 3. | Production build passes and UI source is backend-agnostic. | Completed: `ThreadSpoolAdapter` and session key are injected via `ThreadSpoolProvider`. |
| High | Legacy payload lacks a stable identity ID. | Client-side ownership and discussion-author checks would be unreliable or impossible. | Have the server emit an authenticated identity pair; do not use display name or `user_name` as a substitute. |
| High | Current API guards only verify key presence and contain a `total` versus `total_pages` validation mistake. | Invalid data may enter cache; the v2 nested model increases the impact of weak validation. | Implement strict field-level guards at the v2 boundary and correct legacy validation while it remains active. |
| Medium | Edit windows are time-sensitive. | A control can remain visible after expiry without a scheduled rerender. | Add an expiry-aware affordance hook; server rejection remains the final authority. |
| Medium | Provider support is extensible but only GitHub artwork exists. | Unknown authenticated providers would have no deliberate UI treatment. | Render the chosen generic authenticated indicator. |
| Resolved | Strategic refactor 1 verification foundation and refactor 3 host integration extraction are complete. | Deterministic Vitest regression suite and `pnpm build` pass. | Completed: deterministic mock-backed suite covers current behavior and production build passes. |

## Validation plan

With the package buildable and covered by deterministic tests, validation covers:

- Legacy adapter rejection of malformed payloads and correct mapping of valid
  payloads during migration.
- V2 payload guards, including authenticated authors without `profileUrl`.
- `getCommentAffordances` for guests, owners inside/outside the window,
  moderators, invalid timestamps, and provider/ID mismatches.
- Discussion-author badge matching exclusively by stable provider and ID.
- Root and reply page navigation, including first, intermediate, and final
  pages.
- Batched first reply pages, including empty results and a page result for
  every requested parent ID.
- Root and reply create, edit, and delete invalidation, including parent reply
  count refresh.
- Login/logout policy refresh without refetching a viewer-independent comment
  page.
- The public `ThreadSpool` props and exported host integration types.

Strategic refactor 1 must automate these scenarios with the mock API before
the v2 migrations begin.
